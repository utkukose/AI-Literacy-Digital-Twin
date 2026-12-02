"""Contests: a time-boxed game played beside the platform.

Administrators pick the cases, the window, the units and the kinds of people a
contest is open to, how many tries a case allows, what a case is worth and a
badge. People solve the cases as they solve any case, step by step and graded
by the platform's own graders, and each solve moves a scene: a rose garden
kept alive, the campus sky cleared of carbon, Eğirdir Lake brought back to
life, the climb to the top of Davraz, the bees of a lavender field fed or a
forest planted on a slope above Gölcük. A plain contest has no scene, only a
still ring that fills towards the goal. In a team contest the people of a
unit share one scene, in a contest for individuals each person has their own.

Each scene has its words for a try that solves a case and one that does not,
a closing message for those who reach the goal and for those who do not, and
a message of its own about what it stands for. Those words live in the
interface; a contest may carry its own closing messages and message
(migration 025), which are shown instead.

A contest keeps its tries to itself (app.contest_attempt, migration 024). Its
answers do not reach the twin, the step difficulties, the calibration, the
campus twin, the points of the platform or its ranking. What it gives that
shows elsewhere is its badge, recorded as any mark or medal is.

Points. A case solved at the first try with every step right is worth the
contest's points; a try earns points × score, and each later try loses
retry_cut of it, so trying again is worth less than getting it right. A case
counts with its best try. A try is a solve when its score, the mean of its step
outcomes, reaches the platform's success threshold, and a case once solved is
not tried again.

Teams. A person's team is the unit they belong to, read at the level of the
unit tree the contest names, and fixed when they first enter it. A team's
scene is complete when its solves reach goal × cases × size, its size being
the number of people the contest is open to in that unit, and at least
min_team, so that a small unit cannot finish a scene meant for a large one by
itself.
"""

from __future__ import annotations

import math
from datetime import datetime, timezone

import psycopg
from psycopg.rows import dict_row

import scoring

SCENES = ("rose", "sky", "lake", "summit", "lavender", "forest", "plain")
MODES = ("team", "solo")
AWARD_TO = ("complete", "top", "team_goal", "top_team")
ROLES = ("student", "academic", "admin_staff")
SUCCESS = scoring.SUCCESS_THRESHOLD

# How many cases a contest may hold, and how long it may run.
MAX_CASES = 30
MAX_DAYS = 120
# Rows of a ranking shown to a person; their own row is added when it is lower.
BOARD_ROWS = 10
# Another unit appears on a person's board once this many of its people have
# taken part, so the board does not show what one or two people solved. A
# person always sees their own unit.
BOARD_MIN_PLAYERS = 3
# A scene wilts when its team or person has not solved anything for a while:
# its liveliness halves every this many hours.
PULSE_HALF_LIFE_HOURS = 36.0

CONTEST_COLUMNS = (
    "c.id, c.title_tr, c.title_en, c.story_tr, c.story_en, c.scene, c.mode, c.starts_at,"
    " c.ends_at, c.roles::text[], c.unit_ids, c.team_depth, c.tries, c.points,"
    " c.retry_cut, c.goal, c.min_team, c.popup, c.award_id, c.award_to, c.award_top,"
    " c.state, c.settled_at, c.created_at, c.updated_at, c.win_tr, c.win_en, c.lose_tr,"
    " c.lose_en, c.lesson_tr, c.lesson_en")


class Refused(Exception):
    """A change or an action that cannot be made, in Turkish and in English."""

    def __init__(self, code: str, tr: str, en: str, status: int = 400):
        super().__init__(code)
        self.code, self.tr, self.en, self.status = code, tr, en, status

    def detail(self, locale: str) -> dict:
        return {"code": self.code, "message": self.en if locale == "en" else self.tr}


# ---------------------------------------------------------------------------
# Reading a contest
# ---------------------------------------------------------------------------

def load(conn: psycopg.Connection, contest_id: int) -> dict | None:
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(f"SELECT {CONTEST_COLUMNS} FROM app.contest c WHERE c.id = %s",
                    (contest_id,))
        row = cur.fetchone()
        if row is None:
            return None
        cur.execute(
            "SELECT cr.id, cr.case_key, cr.title_tr, cr.status::text AS status,"
            "       cr.locales::text[] AS locales, cc.position"
            " FROM app.contest_case cc JOIN app.case_registry cr ON cr.id = cc.case_id"
            " WHERE cc.contest_id = %s ORDER BY cc.position, cr.id", (contest_id,))
        row["cases"] = cur.fetchall()
    return row


def phase(contest: dict, now: datetime) -> str:
    """draft, cancelled, upcoming, open or ended."""
    if contest["state"] != "published":
        return contest["state"]
    if now < contest["starts_at"]:
        return "upcoming"
    if now < contest["ends_at"]:
        return "open"
    return "ended"


def db_now(conn: psycopg.Connection) -> datetime:
    return conn.execute("SELECT now()").fetchone()[0]


def eligible(conn: psycopg.Connection, contest: dict, person_id: int) -> bool:
    """Whether the contest is open to this person: their role, their unit and,
    for a team contest, that they have a unit at all."""
    return bool(conn.execute(
        "SELECT EXISTS (SELECT 1 FROM app.person p"
        "  LEFT JOIN app.unit u ON u.id = p.unit_id"
        "  WHERE p.id = %(person)s AND p.status = 'active'"
        "    AND p.role::text = ANY(%(roles)s)"
        "    AND (%(mode)s = 'solo' OR p.unit_id IS NOT NULL)"
        "    AND (cardinality(%(units)s::bigint[]) = 0 OR EXISTS ("
        "         SELECT 1 FROM app.unit s WHERE s.id = ANY(%(units)s::bigint[])"
        "            AND u.path <@ s.path)))",
        {"person": person_id, "roles": contest["roles"], "mode": contest["mode"],
         "units": contest["unit_ids"]}).fetchone()[0])


def visible_to(conn: psycopg.Connection, person_id: int) -> list[dict]:
    """The published contests this person may take part in, newest first:
    those to come, those open, and those that ended in the last thirty days."""
    ids = [r[0] for r in conn.execute(
        "SELECT id FROM app.contest WHERE state = 'published'"
        "   AND ends_at > now() - interval '30 days'"
        "   AND starts_at < now() + interval '30 days'"
        " ORDER BY starts_at DESC, id DESC").fetchall()]
    out = []
    for contest_id in ids:
        contest = load(conn, contest_id)
        if contest and eligible(conn, contest, person_id):
            out.append(contest)
    return out


def team_of(conn: psycopg.Connection, depth: int, unit_id: int | None) -> int | None:
    """The unit a person's team is drawn at: their unit's ancestor at the given
    level of the tree, or the unit itself when it sits higher."""
    if unit_id is None:
        return None
    row = conn.execute(
        "SELECT t.id FROM app.unit u"
        " JOIN app.unit t ON u.path <@ t.path AND nlevel(t.path) = least(%s, nlevel(u.path))"
        " WHERE u.id = %s", (depth, unit_id)).fetchone()
    return row[0] if row else None


def member(conn: psycopg.Connection, contest: dict, person_id: int,
           unit_id: int | None) -> int | None:
    """Enter the person in the contest, fixing their team the first time.
    Returns their team's unit id (None in a contest for individuals)."""
    team = team_of(conn, contest["team_depth"], unit_id) if contest["mode"] == "team" else None
    conn.execute(
        "INSERT INTO app.contest_member (contest_id, person_id, team_unit_id)"
        " VALUES (%s, %s, %s) ON CONFLICT (contest_id, person_id) DO NOTHING",
        (contest["id"], person_id, team))
    row = conn.execute(
        "SELECT team_unit_id FROM app.contest_member WHERE contest_id = %s AND person_id = %s",
        (contest["id"], person_id)).fetchone()
    return row[0] if row else team


def my_team(conn: psycopg.Connection, contest: dict, person_id: int,
            unit_id: int | None) -> int | None:
    """The team this person plays for: the one fixed when they entered, or the
    one they would join now."""
    if contest["mode"] != "team":
        return None
    row = conn.execute(
        "SELECT team_unit_id FROM app.contest_member WHERE contest_id = %s AND person_id = %s",
        (contest["id"], person_id)).fetchone()
    return row[0] if row else team_of(conn, contest["team_depth"], unit_id)


# ---------------------------------------------------------------------------
# Points and standings
# ---------------------------------------------------------------------------

def try_points(contest: dict, score: float, try_no: int) -> float:
    """What a finished try earns."""
    worth = float(contest["points"]) * (1.0 - float(contest["retry_cut"])) ** (try_no - 1)
    return round(worth * max(0.0, min(1.0, score)), 1)


def per_case(conn: psycopg.Connection, contest_id: int, person_id: int) -> dict[int, dict]:
    """This person's tries in the contest, by case: how many, whether one is
    open, the best points and whether the case is solved."""
    out: dict[int, dict] = {}
    for case_id, try_no, finished_at, score, points, attempt_id in conn.execute(
            "SELECT case_id, try_no, finished_at, score, points, id FROM app.contest_attempt"
            " WHERE contest_id = %s AND person_id = %s ORDER BY case_id, try_no",
            (contest_id, person_id)).fetchall():
        c = out.setdefault(case_id, {"tries": 0, "open_attempt": None, "best": 0.0,
                                     "best_score": None, "solved": False, "solved_at": None})
        c["tries"] = max(c["tries"], try_no)
        if finished_at is None:
            c["open_attempt"] = attempt_id
            continue
        c["best"] = max(c["best"], float(points or 0))
        c["best_score"] = max(c["best_score"] or 0.0, float(score))
        if float(score) >= SUCCESS and not c["solved"]:
            c["solved"], c["solved_at"] = True, finished_at
    return out


def _people(conn: psycopg.Connection, contest: dict) -> list[dict]:
    """Everyone who finished a try in time: their points, solves and when they
    got there, best first."""
    rows = conn.execute(
        "WITH best AS ("
        "  SELECT a.person_id, a.case_id, max(a.points) AS points,"
        "         bool_or(a.score >= %(ok)s) AS solved, max(a.finished_at) AS last_at"
        "  FROM app.contest_attempt a"
        "  JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
        "  WHERE a.contest_id = %(id)s AND a.finished_at IS NOT NULL"
        "    AND a.finished_at <= %(ends)s"
        "  GROUP BY a.person_id, a.case_id)"
        " SELECT b.person_id, sum(b.points)::float8, count(*) FILTER (WHERE b.solved),"
        "        max(b.last_at), m.team_unit_id"
        " FROM best b LEFT JOIN app.contest_member m"
        "   ON m.contest_id = %(id)s AND m.person_id = b.person_id"
        " GROUP BY b.person_id, m.team_unit_id"
        " ORDER BY 2 DESC, 3 DESC, 4, 1",
        {"ok": SUCCESS, "id": contest["id"], "ends": contest["ends_at"]}).fetchall()
    out, rank, last = [], 0, None
    for i, (person_id, points, solved, last_at, team) in enumerate(rows, 1):
        key = (round(points or 0, 1), solved)
        if key != last:
            rank, last = i, key
        out.append({"person_id": person_id, "points": round(points or 0, 1),
                    "solved": solved, "last_at": last_at, "team": team, "rank": rank})
    return out


def team_sizes(conn: psycopg.Connection, contest: dict) -> dict[int, int]:
    """How many people the contest is open to in each team."""
    return dict(conn.execute(
        "SELECT t.id, count(*) FROM app.person p"
        " JOIN app.unit u ON u.id = p.unit_id"
        " JOIN app.unit t ON u.path <@ t.path"
        "  AND nlevel(t.path) = least(%(depth)s, nlevel(u.path))"
        " WHERE p.status = 'active' AND NOT p.staff AND p.role::text = ANY(%(roles)s)"
        "   AND (cardinality(%(units)s::bigint[]) = 0 OR EXISTS ("
        "        SELECT 1 FROM app.unit s WHERE s.id = ANY(%(units)s::bigint[])"
        "           AND u.path <@ s.path))"
        " GROUP BY t.id",
        {"depth": contest["team_depth"], "roles": contest["roles"],
         "units": contest["unit_ids"]}).fetchall())


def needed_for(contest: dict, size: int) -> int:
    """The solves a team of this size needs for its scene to be complete."""
    cases = max(1, len(contest["cases"]))
    return max(1, math.ceil(float(contest["goal"]) * cases
                            * max(int(size), int(contest["min_team"])) - 1e-9))


def teams(conn: psycopg.Connection, contest: dict, locale: str = "tr") -> list[dict]:
    """Every team with someone in it or someone it is open to: its solves, how
    far its scene has come, when it was completed and when it last moved,
    furthest first."""
    sizes = team_sizes(conn, contest)
    solves: dict[int, list[datetime]] = {}
    for team, at in conn.execute(
            "SELECT a.team_unit_id, min(a.finished_at)"
            " FROM app.contest_attempt a"
            " JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
            " WHERE a.contest_id = %s AND a.finished_at IS NOT NULL"
            "   AND a.finished_at <= %s AND a.score >= %s AND a.team_unit_id IS NOT NULL"
            " GROUP BY a.team_unit_id, a.person_id, a.case_id",
            (contest["id"], contest["ends_at"], SUCCESS)).fetchall():
        solves.setdefault(team, []).append(at)
    people = dict(conn.execute(
        "SELECT m.team_unit_id, count(*) FROM app.contest_member m"
        " JOIN app.person p ON p.id = m.person_id AND NOT p.staff"
        " WHERE m.contest_id = %s AND m.team_unit_id IS NOT NULL GROUP BY 1",
        (contest["id"],)).fetchall())
    ids = set(sizes) | set(solves) | set(people)
    if not ids:
        return []
    names = {r[0]: (r[2] if locale == "en" and r[2] else r[1]) for r in conn.execute(
        "SELECT id, name_tr, name_en FROM app.unit WHERE id = ANY(%s)", (list(ids),)).fetchall()}
    out = []
    for team in ids:
        times = sorted(solves.get(team, []))
        size = max(int(sizes.get(team, 0)), int(people.get(team, 0)))
        need = needed_for(contest, size)
        out.append({
            "unit_id": team, "name": names.get(team, "?"), "size": size,
            "players": int(people.get(team, 0)), "solves": len(times), "needed": need,
            "progress": min(1.0, len(times) / need),
            "completed_at": times[need - 1] if len(times) >= need else None,
            "last_at": times[-1] if times else None,
        })
    far = datetime.max.replace(tzinfo=timezone.utc)
    out.sort(key=lambda r: (-r["progress"], r["completed_at"] or far, -r["solves"],
                            r["name"]))
    rank, last = 0, None
    for i, r in enumerate(out, 1):
        key = (round(r["progress"], 6), r["completed_at"])
        if key != last:
            rank, last = i, key
        r["rank"] = rank
    return out


def pulse(last_at: datetime | None, now: datetime) -> float:
    """How lively a scene is, from 1 just after a solve down towards 0."""
    if last_at is None:
        return 0.0
    hours = max(0.0, (now - last_at).total_seconds() / 3600.0)
    return round(0.5 ** (hours / PULSE_HALF_LIFE_HOURS), 3)


# ---------------------------------------------------------------------------
# The badge
# ---------------------------------------------------------------------------

def award_code(contest_id: int) -> str:
    """The code of the badge a contest makes for itself."""
    return f"contest-{contest_id}"


def _grant(conn: psycopg.Connection, contest: dict, person_ids) -> list[int]:
    """Record the contest's badge for these people. Returns who received it now.
    Administrators and editors, whose tries are test runs, receive nothing."""
    people = sorted({int(p) for p in person_ids})
    if not contest.get("award_id") or not people:
        return []
    return [r[0] for r in conn.execute(
        "INSERT INTO app.person_award (person_id, award_id)"
        " SELECT p, %s FROM unnest(%s::bigint[]) AS p"
        " WHERE NOT EXISTS (SELECT 1 FROM app.person s WHERE s.id = p AND s.staff)"
        " ON CONFLICT DO NOTHING RETURNING person_id",
        (contest["award_id"], people)).fetchall()]


def after_finish(conn: psycopg.Connection, contest: dict, person_id: int,
                 team: int | None) -> list[int]:
    """The badges a finished try can give at once: to a person who has now
    solved every case, or to the people of a team whose scene is now complete.
    Returns who received the badge."""
    if not contest.get("award_id"):
        return []
    if contest["award_to"] == "complete":
        mine = per_case(conn, contest["id"], person_id)
        if len(contest["cases"]) and all(mine.get(c["id"], {}).get("solved")
                                          for c in contest["cases"]):
            return _grant(conn, contest, [person_id])
        return []
    if contest["award_to"] == "team_goal" and team is not None:
        row = next((t for t in teams(conn, contest) if t["unit_id"] == team), None)
        if row and row["progress"] >= 1.0:
            return _grant(conn, contest, _team_solvers(conn, contest, team))
    return []


def _team_solvers(conn: psycopg.Connection, contest: dict, team: int) -> list[int]:
    return [r[0] for r in conn.execute(
        "SELECT DISTINCT a.person_id FROM app.contest_attempt a"
        " JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
        " WHERE a.contest_id = %s AND a.team_unit_id = %s AND a.finished_at IS NOT NULL"
        "   AND a.finished_at <= %s AND a.score >= %s",
        (contest["id"], team, contest["ends_at"], SUCCESS)).fetchall()]


def settle(conn: psycopg.Connection, contest_id: int) -> dict | None:
    """Once a contest has ended, give the badges that wait for the end and
    close its badge to anyone who has not earned it. Done once; a second call
    finds it done. The caller commits."""
    if not conn.execute("SELECT pg_try_advisory_xact_lock(hashtextextended(%s, 0))",
                        (f"contest-settle:{contest_id}",)).fetchone()[0]:
        return None
    contest = load(conn, contest_id)
    if contest is None or contest["state"] != "published" or contest["settled_at"]:
        return None
    if db_now(conn) < contest["ends_at"]:
        return None
    given: list[int] = []
    if contest.get("award_id"):
        rule = contest["award_to"]
        if rule == "complete":
            n = len(contest["cases"])
            given = _grant(conn, contest, [p["person_id"] for p in _people(conn, contest)
                                           if n and p["solved"] >= n])
        elif rule == "top":
            given = _grant(conn, contest, [p["person_id"] for p in _people(conn, contest)
                                           if p["rank"] <= contest["award_top"]
                                           and p["points"] > 0])
        elif rule == "team_goal":
            for t in teams(conn, contest):
                if t["progress"] >= 1.0:
                    given += _grant(conn, contest, _team_solvers(conn, contest, t["unit_id"]))
        elif rule == "top_team":
            standing = teams(conn, contest)
            if standing and standing[0]["solves"] > 0:
                for t in standing:
                    if t["rank"] == 1:
                        given += _grant(conn, contest,
                                        _team_solvers(conn, contest, t["unit_id"]))
        # The contest's own badge can no longer be earned; those who hold it
        # keep it.
        conn.execute(
            "UPDATE app.award SET active = false, updated_at = now()"
            " WHERE id = %s AND code = %s",
            (contest["award_id"], award_code(contest_id)))
    conn.execute("UPDATE app.contest SET settled_at = now() WHERE id = %s", (contest_id,))
    return {"given": len(given)}


def settle_due(conn: psycopg.Connection) -> int:
    """Settle every contest that has ended and is not settled yet."""
    done = 0
    for (contest_id,) in conn.execute(
            "SELECT id FROM app.contest WHERE state = 'published' AND settled_at IS NULL"
            "   AND ends_at <= now()").fetchall():
        try:
            with conn.transaction():
                if settle(conn, contest_id) is not None:
                    done += 1
        except psycopg.Error:
            continue
    return done
