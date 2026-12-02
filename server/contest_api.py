"""HTTP layer for contests (contests.py holds the rules).

People read the contests open to them, start and resume tries, and answer one
step per request, as in the platform's own loop. A try is graded by the
platform's graders and recorded in the contest's own tables, so nothing here
moves the twin. Administrators make, change, publish and close contests and
read how they are going.

As everywhere else, the answer key of a step never leaves the server, and a
step is accepted only in its order, only once and only while the contest is
open.
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Literal

import psycopg
from fastapi import APIRouter, Depends, HTTPException, Response
from psycopg.rows import dict_row
from psycopg.types.json import Json
from pydantic import BaseModel, Field

import awards
import case_images
import case_loader as cl
import contests as C
import scoring
import storage
from api import (CASE_ROOT, PATTERN_TEXT_MAX, Principal, StartIn, _node_after, board_names,
                 case_language, case_locales_of, current_user, db, say)
from admin_api import Admin, WRITE_ROLES, _titles, current_admin, log, require_write
from grading import GRADERS, normalise_submission

router = APIRouter(tags=["contests"])
admin_router = APIRouter(prefix="/admin/contests", tags=["admin"])


def _iso(value: datetime | None) -> str | None:
    return value.isoformat() if value else None


def _text(contest: dict, field: str, locale: str) -> str:
    english = contest.get(f"{field}_en")
    return english if locale == "en" and english else contest[f"{field}_tr"]


def _refuse(exc: C.Refused, locale: str):
    raise HTTPException(exc.status, exc.detail(locale))


def _award_brief(conn: psycopg.Connection, award_id: int | None, locale: str,
                 person_id: int | None = None) -> dict | None:
    """The contest's badge as people are shown it, and whether this person
    holds it."""
    if not award_id:
        return None
    row = conn.execute(
        f"SELECT {awards.AWARD_COLUMNS} FROM app.award a WHERE a.id = %s", (award_id,)).fetchone()
    if row is None:
        return None
    out = awards._shown(row, locale)
    if person_id is not None:
        out["held"] = conn.execute(
            "SELECT EXISTS (SELECT 1 FROM app.person_award WHERE person_id = %s"
            " AND award_id = %s)", (person_id, award_id)).fetchone()[0]
    return out


# ---------------------------------------------------------------------------
# What a person is shown
# ---------------------------------------------------------------------------

def _case_language(conn, user: Principal, case_row: dict) -> str:
    available = case_row["locales"] or [cl.DEFAULT_LOCALE]
    return case_language(available, case_locales_of(user.case_locales, user.locale), user.locale)


def _seed(user: Principal, contest_id: int, try_no: int) -> str:
    """What a try's variant and the order of its options follow from, so a
    later try may meet other names and numbers, and a resumed one the same."""
    return f"{user.pseudonym}:contest:{contest_id}:{try_no}"


def _standing(conn: psycopg.Connection, contest: dict, user: Principal, now: datetime,
              with_board: bool) -> dict:
    """Where this person and their team stand, and the scene they move."""
    out: dict = {}
    people = C._people(conn, contest)
    mine = next((p for p in people if p["person_id"] == user.person_id), None)
    cases = len(contest["cases"])
    out["mine"] = {"points": mine["points"] if mine else 0.0,
                   "solved": mine["solved"] if mine else 0,
                   "rank": mine["rank"] if mine else None,
                   "players": len(people)}
    if contest["mode"] == "team":
        team = C.my_team(conn, contest, user.person_id, user.unit_id)
        standing = C.teams(conn, contest, user.locale)
        row = next((t for t in standing if t["unit_id"] == team), None)
        if row is None and team is not None:
            size = C.team_sizes(conn, contest).get(team, 0)
            name = conn.execute("SELECT name_tr, name_en FROM app.unit WHERE id = %s",
                                (team,)).fetchone()
            row = {"unit_id": team, "name": (name[1] if user.locale == "en" and name[1]
                                             else name[0]) if name else "?",
                   "size": size, "players": 0, "solves": 0,
                   "needed": C.needed_for(contest, size), "progress": 0.0,
                   "completed_at": None, "last_at": None, "rank": None}
        out["team"] = None if row is None else {
            "unit_id": row["unit_id"], "name": row["name"], "size": row["size"],
            "players": row["players"], "solves": row["solves"], "needed": row["needed"],
            "progress": round(row["progress"], 4), "rank": row["rank"],
            "teams": len(standing), "completed_at": _iso(row["completed_at"])}
        out["stage"] = {"progress": round(row["progress"], 4) if row else 0.0,
                        "pulse": C.pulse(row["last_at"] if row else None, now),
                        "solves": row["solves"] if row else 0,
                        "needed": row["needed"] if row else None}
        if with_board:
            top = [t for t in standing if t["solves"] > 0 and (
                t["players"] >= C.BOARD_MIN_PLAYERS or t["unit_id"] == team)][:C.BOARD_ROWS]
            if row and row["solves"] > 0 and all(t["unit_id"] != row["unit_id"] for t in top):
                top.append(row)
            out["board"] = [{"unit_id": t["unit_id"], "name": t["name"], "rank": t["rank"],
                             "progress": round(t["progress"], 4), "solves": t["solves"],
                             "players": t["players"], "mine": t["unit_id"] == team}
                            for t in top]
    else:
        done = (mine["solved"] if mine else 0)
        last = conn.execute(
            "SELECT max(finished_at) FROM app.contest_attempt WHERE contest_id = %s"
            " AND person_id = %s AND score >= %s", (contest["id"], user.person_id,
                                                    C.SUCCESS)).fetchone()[0]
        out["stage"] = {"progress": round(done / cases, 4) if cases else 0.0,
                        "pulse": C.pulse(last, now), "solves": done, "needed": cases}
    if with_board:
        out["people"] = _people_board(conn, people, user.person_id, user.locale)
    return out


def _people_board(conn: psycopg.Connection, people: list[dict], me: int,
                  locale: str = "tr") -> list[dict]:
    """The first people by points, and this person's own row when it is lower.
    Someone who has not chosen to appear on the ranking is shown without a
    username or a picture, and a name shows only for those who chose to show
    theirs on the ranking as well."""
    top = [p for p in people if p["points"] > 0][:C.BOARD_ROWS]
    own = next((p for p in people if p["person_id"] == me), None)
    if own and all(p["person_id"] != me for p in top):
        top.append(own)
    if not top:
        return []
    shown = {r[0]: (r[1], r[2]) for r in conn.execute(
        "SELECT p.id, pp.username::text, p.avatar FROM app.person p"
        " JOIN identity.person_profile pp ON pp.person_id = p.id"
        " WHERE p.id = ANY(%s) AND p.board_opt_in AND pp.approved_at IS NOT NULL"
        "   AND pp.username IS NOT NULL AND NOT app.board_excluded(p.id)",
        ([p["person_id"] for p in top],)).fetchall()}
    named = board_names(conn, list(shown), locale)
    return [{"rank": p["rank"], "points": p["points"], "solved": p["solved"],
             "username": shown.get(p["person_id"], (None, None))[0],
             "name": named.get(p["person_id"]),
             "avatar": shown.get(p["person_id"], (None, None))[1],
             "mine": p["person_id"] == me} for p in top]


def _own_words(contest: dict, locale: str) -> dict:
    """The closing messages and the message an administrator wrote for this
    contest, in the reader's language when there is one; None where the
    scene's own words are to be shown."""
    out = {}
    for field in ("win", "lose", "lesson"):
        english, turkish = contest.get(f"{field}_en"), contest.get(f"{field}_tr")
        out[field] = english if locale == "en" and english else turkish
    return out


def _result(conn: psycopg.Connection, contest: dict, user: Principal, phase: str,
            progress: float) -> str | None:
    """How the contest went for someone who took part in it: 'win' once their
    team's scene, or their own, is complete, which no later try can undo;
    'lose' when it ended short of that; None for anyone who did not take
    part, and while it is still being played."""
    took_part = conn.execute(
        "SELECT EXISTS (SELECT 1 FROM app.contest_member WHERE contest_id = %s"
        " AND person_id = %s)", (contest["id"], user.person_id)).fetchone()[0]
    if not took_part:
        return None
    if progress >= 1:
        return "win"
    return "lose" if phase == "ended" else None


def _summary(conn: psycopg.Connection, contest: dict, user: Principal, now: datetime,
             with_board: bool = False) -> dict:
    phase = C.phase(contest, now)
    out = {
        "id": contest["id"], "title": _text(contest, "title", user.locale),
        "story": _text(contest, "story", user.locale), "scene": contest["scene"],
        "mode": contest["mode"], "phase": phase, "popup": contest["popup"],
        "starts_at": _iso(contest["starts_at"]), "ends_at": _iso(contest["ends_at"]),
        "cases": len(contest["cases"]), "tries": contest["tries"],
        "points": contest["points"], "retry_cut": float(contest["retry_cut"]),
        "award_to": contest["award_to"], "award_top": contest["award_top"],
        "award": _award_brief(conn, contest["award_id"], user.locale, user.person_id),
        "words": _own_words(contest, user.locale),
    }
    out.update(_standing(conn, contest, user, now, with_board))
    out["result"] = _result(conn, contest, user, phase, out["stage"]["progress"])
    return out


def _contest_for(conn: psycopg.Connection, contest_id: int, user: Principal) -> dict:
    """A contest this person may see, or 404: one that does not exist, is not
    published or is not open to them answers the same."""
    contest = C.load(conn, contest_id)
    if contest is None or contest["state"] != "published" \
            or not C.eligible(conn, contest, user.person_id):
        raise HTTPException(404, "no such contest")
    return contest


@router.get("/contests")
def my_contests(user: Principal = Depends(current_user),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """The contests open to this person: those to come, those running and
    those that ended in the last thirty days. The server's clock comes along,
    so a countdown on screen runs on it rather than on the device's."""
    if C.settle_due(conn):
        conn.commit()
    now = C.db_now(conn)
    out = [_summary(conn, c, user, now) for c in C.visible_to(conn, user.person_id)]
    return {"now": now.isoformat(), "contests": out}


@router.get("/contests/{contest_id}")
def contest_detail(contest_id: int, user: Principal = Depends(current_user),
                   conn: psycopg.Connection = Depends(db)) -> dict:
    """One contest: its cases with this person's tries, the scene, and the
    rankings of teams and people."""
    contest = _contest_for(conn, contest_id, user)
    if contest["settled_at"] is None and C.settle_due(conn):
        conn.commit()
        contest = _contest_for(conn, contest_id, user)
    now = C.db_now(conn)
    out = _summary(conn, contest, user, now, with_board=True)
    mine = C.per_case(conn, contest_id, user.person_id)
    pictures = case_images.versions(conn, CASE_ROOT, [c["case_key"] for c in contest["cases"]])
    listed = []
    for row in contest["cases"]:
        locale = _case_language(conn, user, row)
        try:
            case = cl.load_case(CASE_ROOT, row["case_key"], locale, conn)
        except cl.CaseNotFound:
            continue
        values = case.variant_values(case.variant_keys[0]) if case.variant_keys else {}
        m = mine.get(row["id"], {})
        listed.append({
            "key": row["case_key"],
            "title": cl.substitute_all(case.body.get("title", row["title_tr"]), values),
            "context": cl.substitute_all(case.body.get("context"), values),
            "minutes": case.body.get("estimated_minutes"),
            "steps": len(case.body.get("steps", [])),
            "dimensions": list(dict.fromkeys(st["dimension"]
                                             for st in case.body.get("steps", []))),
            "locale": case.locale, "locales": row["locales"] or [cl.DEFAULT_LOCALE],
            "image": pictures.get(row["case_key"]),
            "tries_used": m.get("tries", 0), "open": m.get("open_attempt") is not None,
            "best": m.get("best", 0.0), "best_score": m.get("best_score"),
            "solved": m.get("solved", False),
        })
    out["case_list"] = listed
    out["now"] = now.isoformat()
    return out


def _open_or_refuse(contest: dict, now: datetime, locale: str) -> None:
    phase = C.phase(contest, now)
    if phase == "upcoming":
        raise HTTPException(409, {"code": "contest_not_started", "message": say(
            locale, "Yarışma henüz başlamadı.", "The contest has not started yet.")})
    if phase != "open":
        raise HTTPException(409, {"code": "contest_closed", "message": say(
            locale, "Yarışmanın süresi doldu.", "The contest is over.")})


def _client_step(case: cl.Case, step_key: str, variant: str, seed: str,
                 node_id: str | None = None) -> dict:
    """A step as the contest shows it: without confidence, without the
    platform's points and without the twin's sealed prediction."""
    step = cl.client_step(case, step_key, variant, seed, node_id=node_id)
    step["confidence"] = False
    step.pop("points", None)
    return step


def _contest_case(contest: dict, case_key: str) -> dict:
    row = next((c for c in contest["cases"] if c["case_key"] == case_key), None)
    if row is None:
        raise HTTPException(404, "case not in this contest")
    return row


@router.post("/contests/{contest_id}/cases/{case_key}/start")
def start_try(contest_id: int, case_key: str, body: StartIn | None = None,
              user: Principal = Depends(current_user),
              conn: psycopg.Connection = Depends(db)) -> dict:
    """Resume the try that is open, or start the next one while tries are
    left and the case is not solved yet."""
    contest = _contest_for(conn, contest_id, user)
    _open_or_refuse(contest, C.db_now(conn), user.locale)
    row = _contest_case(contest, case_key)
    conn.execute("SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))",
                 (f"contest:{contest_id}:{user.person_id}",))
    team = C.member(conn, contest, user.person_id, user.unit_id)
    if contest["mode"] == "team" and team is None:
        conn.rollback()
        raise HTTPException(409, {"code": "no_team", "message": say(
            user.locale, "Takım yarışmasına katılmak için profilinde birimin olmalı.",
            "To take part in a team contest your profile needs a unit.")})
    mine = C.per_case(conn, contest_id, user.person_id).get(row["id"], {})
    attempt = None
    if mine.get("open_attempt"):
        attempt = conn.execute(
            "SELECT id, try_no, variant_key, locale::text FROM app.contest_attempt"
            " WHERE id = %s", (mine["open_attempt"],)).fetchone()
    else:
        if mine.get("solved"):
            conn.rollback()
            raise HTTPException(409, {"code": "already_solved", "message": say(
                user.locale, "Bu vakayı çözdün.", "You have solved this case.")})
        if mine.get("tries", 0) >= contest["tries"]:
            conn.rollback()
            raise HTTPException(409, {"code": "no_tries_left", "message": say(
                user.locale, "Bu vaka için deneme hakkın kalmadı.",
                "You have no tries left for this case.")})
        available = row["locales"] or [cl.DEFAULT_LOCALE]
        chosen = body.locale if body is not None else None
        locale = chosen if chosen in available else _case_language(conn, user, row)
        try:
            case = cl.load_case(CASE_ROOT, case_key, locale, conn, exact=True)
        except cl.CaseNotFound:
            case = cl.load_case(CASE_ROOT, case_key, locale, conn)
        try_no = mine.get("tries", 0) + 1
        variant = scoring.assign_variant(_seed(user, contest_id, try_no), case_key,
                                         case.variant_keys)
        attempt = conn.execute(
            "INSERT INTO app.contest_attempt (contest_id, person_id, case_id, try_no,"
            "  variant_key, locale, team_unit_id)"
            " VALUES (%s, %s, %s, %s, %s, %s::app.locale, %s)"
            " RETURNING id, try_no, variant_key, locale::text",
            (contest_id, user.person_id, row["id"], try_no, variant, case.locale,
             team)).fetchone()
    conn.commit()
    attempt_id, try_no, variant, locale = attempt
    case = cl.load_case(CASE_ROOT, case_key, locale, conn, exact=True)
    answered = {r[0] for r in conn.execute(
        "SELECT step_key FROM app.contest_step WHERE attempt_id = %s", (attempt_id,)).fetchall()}
    steps = [s["id"] for s in case.body["steps"]]
    current = next((s for s in steps if s not in answered), steps[-1])
    return {"attempt_id": attempt_id, "try_no": try_no, "tries": contest["tries"],
            "locale": locale, "step_index": steps.index(current) + 1,
            "step_count": len(steps), "finished": False,
            "step": _client_step(case, current, variant, _seed(user, contest_id, try_no))}


class ContestStep(BaseModel):
    step_key: str
    submission: dict
    # Accepted and ignored: a contest asks for no confidence.
    confidence: float | None = None
    node_id: str | None = None


@router.post("/contests/{contest_id}/attempts/{attempt_id}/submit")
def submit_step(contest_id: int, attempt_id: int, body: ContestStep,
                user: Principal = Depends(current_user),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """Grade one step of a try and hand back the next. The last step closes
    the try with its score and its points."""
    contest = _contest_for(conn, contest_id, user)
    now = C.db_now(conn)
    _open_or_refuse(contest, now, user.locale)
    row = conn.execute(
        "SELECT a.try_no, a.variant_key, a.locale::text, a.finished_at, cr.case_key,"
        "       a.team_unit_id, a.case_id"
        " FROM app.contest_attempt a JOIN app.case_registry cr ON cr.id = a.case_id"
        " WHERE a.id = %s AND a.contest_id = %s AND a.person_id = %s FOR UPDATE OF a",
        (attempt_id, contest_id, user.person_id)).fetchone()
    if row is None:
        raise HTTPException(404, "attempt not found")
    try_no, variant, locale, finished_at, case_key, team, case_id = row
    if finished_at is not None:
        raise HTTPException(409, "attempt_finished")
    case = cl.load_case(CASE_ROOT, case_key, locale, conn, exact=True)
    steps = [s["id"] for s in case.body["steps"]]
    if body.step_key not in steps:
        raise HTTPException(404, "attempt or step not found")
    answered = {r[0]: float(r[1]) for r in conn.execute(
        "SELECT step_key, outcome FROM app.contest_step WHERE attempt_id = %s",
        (attempt_id,)).fetchall()}
    if body.step_key in answered:
        raise HTTPException(409, "step already submitted")
    current = next((s for s in steps if s not in answered), None)
    if body.step_key != current:
        raise HTTPException(409, "step_out_of_order")
    step = case.step(body.step_key)
    seed = _seed(user, contest_id, try_no)

    submission = dict(body.submission)
    written = submission.get("text") if step["kind"] == "pattern_check" else None
    if isinstance(written, str) and len(written) > PATTERN_TEXT_MAX:
        raise HTTPException(400, "text_too_long")
    ending = None
    if step["kind"] == "branching":
        unknown = set(submission) - {"option_ids"}
        if unknown or "option_ids" not in submission:
            raise HTTPException(400, f"branching takes ['option_ids']; got {sorted(submission)}")
        option_ids = submission.get("option_ids", [])
        try:
            submission = {"path_outcomes": cl.branching_outcome(case, body.step_key,
                                                                option_ids)}
            ending = cl.branching_ending(case, body.step_key, option_ids, variant)
        except cl.UnfinishedPath:
            node = _client_step(case, body.step_key, variant, seed,
                                node_id=_node_after(case, body.step_key, option_ids))
            return {"step_index": steps.index(body.step_key) + 1, "step_count": len(steps),
                    "step": node, "path_complete": False}
        except KeyError:
            raise HTTPException(400, cl.INVALID_PATH)

    key = cl.answer_key(case, body.step_key, variant)
    grader = GRADERS.get(step["kind"])
    try:
        grade = grader(**normalise_submission(step["kind"], submission), **key)
    except (KeyError, ValueError) as exc:
        raise HTTPException(400, str(exc))
    except TypeError:
        raise HTTPException(400, "invalid_submission")
    outcome = max(0.0, min(1.0, float(grade.outcome)))
    added = conn.execute(
        "INSERT INTO app.contest_step (attempt_id, step_key, outcome) VALUES (%s, %s, %s)"
        " ON CONFLICT DO NOTHING RETURNING 1", (attempt_id, body.step_key, outcome)).fetchone()
    if added is None:
        raise HTTPException(409, "step already submitted")

    index = steps.index(body.step_key)
    has_next = index + 1 < len(steps)
    verdict = ("correct" if outcome >= scoring.SUCCESS_THRESHOLD
               else "incorrect" if outcome == 0 else "partial")
    out = {
        "outcome": outcome, "verdict": verdict,
        "feedback": cl.substitute(
            step["feedback"]["correct" if verdict == "correct" else "incorrect"],
            case.variant_values(variant)),
        "ending": ending,
        "step_index": index + 2 if has_next else index + 1,
        "step_count": len(steps),
        "step": _client_step(case, steps[index + 1], variant, seed) if has_next else None,
    }
    if has_next:
        conn.commit()
        return out

    outcomes = list(answered.values()) + [outcome]
    score = sum(outcomes) / len(outcomes)
    points = C.try_points(contest, score, try_no)
    conn.execute(
        "UPDATE app.contest_attempt SET finished_at = now(), score = %s, points = %s"
        " WHERE id = %s", (round(score, 4), points, attempt_id))
    given = C.after_finish(conn, contest, user.person_id, team)
    conn.commit()
    mine = C.per_case(conn, contest_id, user.person_id).get(case_id, {})
    solved = score >= scoring.SUCCESS_THRESHOLD
    out["finish"] = {
        "score": round(score, 4), "points": points, "solved": solved, "try_no": try_no,
        "tries": contest["tries"],
        "tries_left": 0 if solved else max(0, contest["tries"] - mine.get("tries", try_no)),
        "best": mine.get("best", points),
        "award": _award_brief(conn, contest["award_id"], user.locale)
                 if user.person_id in given else None,
        "standing": _standing(conn, contest, user, C.db_now(conn), with_board=False),
    }
    return out


@router.get("/contests/{contest_id}/cases/{case_key}/image")
def contest_case_image(contest_id: int, case_key: str, v: str | None = None,
                       user: Principal = Depends(current_user),
                       conn: psycopg.Connection = Depends(db)):
    """A contest case's picture, for the people the contest is open to, from
    its start on."""
    contest = _contest_for(conn, contest_id, user)
    if C.phase(contest, C.db_now(conn)) == "upcoming":
        raise HTTPException(404, "image_not_available")
    _contest_case(contest, case_key)
    found = case_images.picture(conn, CASE_ROOT, case_key)
    if found is None:
        raise HTTPException(404, "image_not_available")
    data, media_type, version = found
    return Response(content=data, media_type=media_type, headers={
        "Cache-Control": ("private, max-age=31536000, immutable" if v == version
                          else "private, no-cache"),
        "ETag": f'"{version}"', "Content-Disposition": "inline"})


def _files_of_try(conn: psycopg.Connection, contest_id: int, attempt_id: int,
                  user: Principal) -> list[dict]:
    """The files of a try's case this person may see now, by the release rule
    every file carries, read against this try."""
    row = conn.execute(
        "SELECT cr.case_key, a.finished_at IS NOT NULL FROM app.contest_attempt a"
        " JOIN app.case_registry cr ON cr.id = a.case_id"
        " WHERE a.id = %s AND a.contest_id = %s AND a.person_id = %s",
        (attempt_id, contest_id, user.person_id)).fetchone()
    if row is None:
        raise HTTPException(404, "attempt not found")
    case_key, finished = row
    answered = {r[0] for r in conn.execute(
        "SELECT step_key FROM app.contest_step WHERE attempt_id = %s", (attempt_id,)).fetchall()}
    out = []
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(
            "SELECT ca.id, ca.step_key, ca.title_tr AS title, ca.caption_tr AS caption,"
            "       ca.media_type AS type, ca.byte_size AS bytes, ca.release_at::text AS release,"
            "       ca.storage_key"
            " FROM app.case_attachment ca"
            " JOIN app.case_draft d ON d.id = ca.draft_id AND d.state = 'published'"
            " WHERE d.case_key = %s AND ca.scan_state = 'clean' ORDER BY ca.ordinal, ca.id",
            (case_key,))
        for f in cur.fetchall():
            seen = {"with_case": True, "with_step": True,
                    "after_step": f["step_key"] in answered or finished,
                    "debrief_only": finished}.get(f["release"], False)
            if seen:
                out.append(f)
    return out


@router.get("/contests/{contest_id}/attempts/{attempt_id}/files")
def contest_files(contest_id: int, attempt_id: int, user: Principal = Depends(current_user),
                  conn: psycopg.Connection = Depends(db)) -> dict:
    _contest_for(conn, contest_id, user)
    return {"files": [{"id": f["id"], "step": f["step_key"], "title": f["title"],
                       "caption": f["caption"], "type": f["type"], "bytes": f["bytes"],
                       "release": f["release"]}
                      for f in _files_of_try(conn, contest_id, attempt_id, user)]}


@router.get("/contests/{contest_id}/attempts/{attempt_id}/files/{file_id}")
def contest_file(contest_id: int, attempt_id: int, file_id: int,
                 user: Principal = Depends(current_user),
                 conn: psycopg.Connection = Depends(db)):
    _contest_for(conn, contest_id, user)
    found = next((f for f in _files_of_try(conn, contest_id, attempt_id, user)
                  if f["id"] == file_id), None)
    if found is None:
        raise HTTPException(404, "file_not_available")
    conn.execute("INSERT INTO audit.attachment_access (attachment_id, person_id)"
                 " VALUES (%s, %s)", (file_id, user.person_id))
    conn.commit()
    return Response(content=storage.fetch(found["storage_key"]), media_type=found["type"],
                    headers={"Content-Disposition": f'inline; filename="{file_id}"',
                             "Cache-Control": "private, max-age=300",
                             "X-Content-Type-Options": "nosniff"})


# ---------------------------------------------------------------------------
# Administration
# ---------------------------------------------------------------------------

class BadgeIn(BaseModel):
    name_tr: str = Field(min_length=2, max_length=60)
    name_en: str | None = Field(default=None, max_length=60)
    what_tr: str = Field(min_length=5, max_length=300)
    what_en: str | None = Field(default=None, max_length=300)
    category: Literal["marks", "super", "mega", "ultra"] = "super"


class ContestIn(BaseModel):
    title_tr: str = Field(min_length=3, max_length=80)
    title_en: str | None = Field(default=None, max_length=80)
    story_tr: str = Field(min_length=10, max_length=600)
    story_en: str | None = Field(default=None, max_length=600)
    scene: Literal["rose", "sky", "lake", "summit", "lavender", "forest", "plain"]
    mode: Literal["team", "solo"]
    starts_at: datetime
    ends_at: datetime
    roles: list[Literal["student", "academic", "admin_staff"]] = Field(min_length=1)
    unit_ids: list[int] = Field(default_factory=list, max_length=200)
    team_depth: Literal[2, 3] = 2
    tries: int = Field(default=3, ge=1, le=10)
    points: int = Field(default=100, ge=10, le=1000)
    retry_cut: float = Field(default=0.25, ge=0, le=0.9)
    goal: float = Field(default=0.5, gt=0, le=1)
    min_team: int = Field(default=5, ge=1, le=1000)
    popup: bool = True
    case_ids: list[int] = Field(min_length=1, max_length=C.MAX_CASES)
    award_to: Literal["complete", "top", "team_goal", "top_team"] = "complete"
    award_top: int = Field(default=10, ge=1, le=500)
    badge: BadgeIn | None = None
    # The contest's own closing messages and message; empty shows the scene's.
    win_tr: str | None = Field(default=None, max_length=400)
    win_en: str | None = Field(default=None, max_length=400)
    lose_tr: str | None = Field(default=None, max_length=400)
    lose_en: str | None = Field(default=None, max_length=400)
    lesson_tr: str | None = Field(default=None, max_length=600)
    lesson_en: str | None = Field(default=None, max_length=600)


# The shortest a contest's own message may be, as the table checks it.
WORDS_MIN = {"win": 5, "lose": 5, "lesson": 10}


def _tidy(text: str | None) -> str | None:
    text = " ".join((text or "").split())
    return text or None


def _story(text: str | None) -> str | None:
    """A story keeps its paragraphs; spaces inside a line are tidied."""
    lines = [" ".join(line.split()) for line in (text or "").strip().splitlines()]
    out = "\n".join(lines).strip()
    return out or None


# What cannot change once anyone has tried a case of the contest: the rules
# its tries were made under.
LOCKED = ("mode", "roles", "unit_ids", "team_depth", "points", "retry_cut", "goal",
          "min_team", "case_ids", "award_to", "starts_at")


def _fields(conn: psycopg.Connection, admin: Admin, body: ContestIn) -> dict:
    loc = admin.locale
    if body.ends_at <= body.starts_at:
        raise HTTPException(400, say(loc, "Bitiş, başlangıçtan sonra olmalı.",
                                     "The end must come after the start."))
    if body.ends_at - body.starts_at > timedelta(days=C.MAX_DAYS):
        raise HTTPException(400, say(loc, f"Bir yarışma en çok {C.MAX_DAYS} gün sürebilir.",
                                     f"A contest can run for at most {C.MAX_DAYS} days."))
    if body.mode == "solo" and body.award_to in ("team_goal", "top_team"):
        raise HTTPException(400, say(
            loc, "Bireysel yarışmada rozet takıma göre verilemez.",
            "In a contest for individuals the badge cannot follow a team."))
    case_ids = list(dict.fromkeys(body.case_ids))
    known = {r[0] for r in conn.execute(
        "SELECT id FROM app.case_registry WHERE id = ANY(%s)", (case_ids,)).fetchall()}
    if len(known) != len(case_ids):
        raise HTTPException(400, say(loc, "Seçilen vakalardan biri bulunamadı.",
                                     "One of the chosen cases does not exist."))
    words = {}
    for field, shortest in WORDS_MIN.items():
        for lang in ("tr", "en"):
            text = _story(getattr(body, f"{field}_{lang}"))
            if text is not None and len(text) < shortest:
                raise HTTPException(400, say(
                    loc, f"Yarışmanın mesajları en az {shortest} karakter olmalı ya da boş"
                         " bırakılmalı.",
                    f"A contest's messages must be at least {shortest} characters long, or"
                    " left empty."))
            words[f"{field}_{lang}"] = text
    unit_ids = sorted(set(body.unit_ids))
    if unit_ids:
        found = {r[0] for r in conn.execute(
            "SELECT id FROM app.unit WHERE id = ANY(%s)", (unit_ids,)).fetchall()}
        if len(found) != len(unit_ids):
            raise HTTPException(400, say(loc, "Seçilen birimlerden biri bulunamadı.",
                                         "One of the chosen units does not exist."))
    return {
        "title_tr": _tidy(body.title_tr), "title_en": _tidy(body.title_en),
        "story_tr": _story(body.story_tr), "story_en": _story(body.story_en),
        "scene": body.scene, "mode": body.mode, "starts_at": body.starts_at,
        "ends_at": body.ends_at, "roles": sorted(set(body.roles)), "unit_ids": unit_ids,
        "team_depth": body.team_depth, "tries": body.tries, "points": body.points,
        "retry_cut": round(body.retry_cut, 2), "goal": round(body.goal, 3),
        "min_team": body.min_team, "popup": body.popup, "case_ids": case_ids,
        "award_to": body.award_to, "award_top": body.award_top, **words,
    }


def _tried(conn: psycopg.Connection, contest_id: int) -> bool:
    # Test runs by administrators and editors do not hold a contest's cases.
    return conn.execute("SELECT EXISTS (SELECT 1 FROM app.contest_attempt a"
                        " JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
                        " WHERE a.contest_id = %s)", (contest_id,)).fetchone()[0]


def _badge(conn: psycopg.Connection, admin: Admin, contest_id: int, badge: BadgeIn | None,
           active: bool) -> int | None:
    """Make, change or retire the contest's own badge. Returns its award id."""
    loc = admin.locale
    code = C.award_code(contest_id)
    existing = conn.execute("SELECT id FROM app.award WHERE code = %s", (code,)).fetchone()
    if badge is None:
        if existing:
            held = conn.execute("SELECT EXISTS (SELECT 1 FROM app.person_award"
                                " WHERE award_id = %s)", (existing[0],)).fetchone()[0]
            if held:
                conn.execute("UPDATE app.award SET active = false WHERE id = %s", (existing[0],))
            else:
                conn.execute("UPDATE app.contest SET award_id = NULL WHERE id = %s",
                             (contest_id,))
                conn.execute("DELETE FROM app.award WHERE id = %s", (existing[0],))
        return None
    name_tr, name_en = _tidy(badge.name_tr), _tidy(badge.name_en)
    what_tr, what_en = _tidy(badge.what_tr), _tidy(badge.what_en)
    if not name_tr or len(name_tr) < 2 or (name_en is not None and len(name_en) < 2):
        raise HTTPException(400, say(loc, "Rozetin adı 2 ile 60 karakter arasında olmalı.",
                                     "The badge's name must be 2 to 60 characters long."))
    if not what_tr or len(what_tr) < 5 or (what_en is not None and len(what_en) < 5):
        raise HTTPException(400, say(loc, "Rozetin açıklaması 5 ile 300 karakter arasında olmalı.",
                                     "The badge's description must be 5 to 300 characters long."))
    taken = conn.execute(
        "SELECT 1 FROM app.award WHERE lower(name_tr) = lower(%s) AND code <> %s",
        (name_tr, code)).fetchone()
    if taken:
        raise HTTPException(409, say(loc, "Bu adla başka bir işaret ya da madalya var.",
                                     "Another mark or medal already has this name."))
    values = {"code": code, "category": badge.category, "name_tr": name_tr,
              "name_en": name_en, "what_tr": what_tr, "what_en": what_en,
              "rule": Json({"kind": "manual", "contest": contest_id}), "active": active,
              "by": admin.person_id}
    if existing:
        conn.execute(
            "UPDATE app.award SET category = %(category)s, name_tr = %(name_tr)s,"
            "       name_en = %(name_en)s, what_tr = %(what_tr)s, what_en = %(what_en)s,"
            "       active = %(active)s, updated_at = now() WHERE code = %(code)s", values)
        return existing[0]
    return conn.execute(
        "INSERT INTO app.award (code, category, name_tr, name_en, what_tr, what_en, rule,"
        "                       active, position, created_by)"
        " VALUES (%(code)s, %(category)s, %(name_tr)s, %(name_en)s, %(what_tr)s, %(what_en)s,"
        "         %(rule)s, %(active)s, 900, %(by)s) RETURNING id", values).fetchone()[0]


def _reach(conn: psycopg.Connection, roles: list[str], unit_ids: list[int], mode: str) -> int:
    """How many people a contest with these settings is open to now."""
    return conn.execute(
        "SELECT count(*) FROM app.person p LEFT JOIN app.unit u ON u.id = p.unit_id"
        " WHERE p.status = 'active' AND NOT p.staff AND p.role::text = ANY(%(roles)s)"
        "   AND (%(mode)s = 'solo' OR p.unit_id IS NOT NULL)"
        "   AND (cardinality(%(units)s::bigint[]) = 0 OR EXISTS ("
        "        SELECT 1 FROM app.unit s WHERE s.id = ANY(%(units)s::bigint[])"
        "           AND u.path <@ s.path))",
        {"roles": roles, "units": unit_ids, "mode": mode}).fetchone()[0]


def _admin_view(conn: psycopg.Connection, admin: Admin, contest: dict) -> dict:
    now = C.db_now(conn)
    case_titles = _titles(conn, [c["case_key"] for c in contest["cases"]], admin.locale)
    counts = conn.execute(
        "SELECT (SELECT count(*) FROM app.contest_member m"
        "         JOIN app.person mp ON mp.id = m.person_id AND NOT mp.staff"
        "        WHERE m.contest_id = %(id)s),"
        "       count(*), count(*) FILTER (WHERE a.finished_at IS NOT NULL),"
        "       count(DISTINCT (a.person_id, a.case_id)) FILTER (WHERE a.score >= %(ok)s)"
        " FROM app.contest_attempt a JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
        " WHERE a.contest_id = %(id)s",
        {"id": contest["id"], "ok": C.SUCCESS}).fetchone()
    per_case = {r[0]: {"tries": r[1], "solved": r[2], "mean": r[3]} for r in conn.execute(
        "SELECT a.case_id, count(*) FILTER (WHERE a.finished_at IS NOT NULL),"
        "       count(DISTINCT a.person_id) FILTER (WHERE a.score >= %s),"
        "       avg(a.score) FILTER (WHERE a.finished_at IS NOT NULL)::float8"
        " FROM app.contest_attempt a JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
        " WHERE a.contest_id = %s GROUP BY a.case_id",
        (C.SUCCESS, contest["id"])).fetchall()}
    people = C._people(conn, contest)[:20]
    names = {r[0]: r[1] for r in conn.execute(
        "SELECT person_id, username::text FROM identity.person_profile"
        " WHERE person_id = ANY(%s)", ([p["person_id"] for p in people],)).fetchall()}
    return {
        "id": contest["id"], "title_tr": contest["title_tr"], "title_en": contest["title_en"],
        "story_tr": contest["story_tr"], "story_en": contest["story_en"],
        "scene": contest["scene"], "mode": contest["mode"],
        "starts_at": _iso(contest["starts_at"]), "ends_at": _iso(contest["ends_at"]),
        "roles": contest["roles"], "unit_ids": list(contest["unit_ids"]),
        "team_depth": contest["team_depth"], "tries": contest["tries"],
        "points": contest["points"], "retry_cut": float(contest["retry_cut"]),
        "goal": float(contest["goal"]), "min_team": contest["min_team"],
        "popup": contest["popup"], "award_to": contest["award_to"],
        "award_top": contest["award_top"], "state": contest["state"],
        **{f"{field}_{lang}": contest[f"{field}_{lang}"]
           for field in WORDS_MIN for lang in ("tr", "en")},
        "phase": C.phase(contest, now), "settled_at": _iso(contest["settled_at"]),
        "award": _admin_award(conn, contest["award_id"]),
        "cases": [{"id": c["id"], "key": c["case_key"],
                   "title": case_titles.get(c["case_key"], c["title_tr"]),
                   "status": c["status"], **per_case.get(c["id"], {"tries": 0, "solved": 0,
                                                                   "mean": None})}
                  for c in contest["cases"]],
        "reach": _reach(conn, contest["roles"], list(contest["unit_ids"]), contest["mode"]),
        "players": counts[0], "tries_started": counts[1], "tries_finished": counts[2],
        "solves": counts[3], "locked": counts[1] > 0,
        "teams": [{**{k: t[k] for k in ("unit_id", "name", "size", "players", "solves",
                                        "needed", "rank")},
                   "progress": round(t["progress"], 4),
                   "completed_at": _iso(t["completed_at"])}
                  for t in (C.teams(conn, contest, admin.locale)
                            if contest["mode"] == "team" else [])],
        "people": [{"rank": p["rank"], "points": p["points"], "solved": p["solved"],
                    "username": names.get(p["person_id"])} for p in people],
        "now": now.isoformat(),
    }


def _admin_award(conn: psycopg.Connection, award_id: int | None) -> dict | None:
    if not award_id:
        return None
    row = conn.execute(
        "SELECT a.id, a.code, a.category, a.name_tr, a.name_en, a.what_tr, a.what_en,"
        "       a.active, a.image_sha256,"
        "       (SELECT count(*) FROM app.person_award pa WHERE pa.award_id = a.id)"
        " FROM app.award a WHERE a.id = %s", (award_id,)).fetchone()
    if row is None:
        return None
    return {"id": row[0], "code": row[1], "category": row[2], "name_tr": row[3],
            "name_en": row[4], "what_tr": row[5], "what_en": row[6], "active": row[7],
            "image": case_images.version_of(bytes(row[8])) if row[8] else None,
            "holders": row[9], "built_in": False}


def _owned(conn: psycopg.Connection, contest_id: int) -> dict:
    contest = C.load(conn, contest_id)
    if contest is None:
        raise HTTPException(404, "no such contest")
    return contest


@admin_router.get("")
def admin_list(admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """Every contest, newest first, with how far it has come."""
    if C.settle_due(conn):
        conn.commit()
    now = C.db_now(conn)
    out = []
    for (contest_id,) in conn.execute(
            "SELECT id FROM app.contest ORDER BY starts_at DESC, id DESC").fetchall():
        contest = C.load(conn, contest_id)
        stats = conn.execute(
            "SELECT (SELECT count(*) FROM app.contest_member m"
            "         JOIN app.person mp ON mp.id = m.person_id AND NOT mp.staff"
            "        WHERE m.contest_id = %(id)s),"
            "       count(DISTINCT (a.person_id, a.case_id)) FILTER (WHERE a.score >= %(ok)s)"
            " FROM app.contest_attempt a JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
            " WHERE a.contest_id = %(id)s",
            {"id": contest_id, "ok": C.SUCCESS}).fetchone()
        title = (contest["title_en"] if admin.locale == "en" and contest["title_en"]
                 else contest["title_tr"])
        out.append({"id": contest_id, "title": title, "scene": contest["scene"],
                    "mode": contest["mode"], "state": contest["state"],
                    "phase": C.phase(contest, now), "starts_at": _iso(contest["starts_at"]),
                    "ends_at": _iso(contest["ends_at"]), "cases": len(contest["cases"]),
                    "players": stats[0], "solves": stats[1]})
    return {"contests": out, "now": now.isoformat(),
            "can_write": admin.admin_role in WRITE_ROLES}


@admin_router.get("/{contest_id}")
def admin_detail(contest_id: int, admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> dict:
    return _admin_view(conn, admin, _owned(conn, contest_id))


@admin_router.post("", status_code=201)
def admin_create(body: ContestIn, admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> dict:
    """A new contest, as a draft: nobody sees it until it is published."""
    require_write(admin)
    f = _fields(conn, admin, body)
    contest_id = conn.execute(
        "INSERT INTO app.contest (title_tr, title_en, story_tr, story_en, scene, mode,"
        "  starts_at, ends_at, roles, unit_ids, team_depth, tries, points, retry_cut, goal,"
        "  min_team, popup, award_to, award_top, win_tr, win_en, lose_tr, lose_en,"
        "  lesson_tr, lesson_en, created_by)"
        " VALUES (%(title_tr)s, %(title_en)s, %(story_tr)s, %(story_en)s, %(scene)s, %(mode)s,"
        "  %(starts_at)s, %(ends_at)s, %(roles)s::app.person_role[], %(unit_ids)s,"
        "  %(team_depth)s, %(tries)s, %(points)s, %(retry_cut)s, %(goal)s, %(min_team)s,"
        "  %(popup)s, %(award_to)s, %(award_top)s, %(win_tr)s, %(win_en)s, %(lose_tr)s,"
        "  %(lose_en)s, %(lesson_tr)s, %(lesson_en)s, %(by)s) RETURNING id",
        {**f, "by": admin.person_id}).fetchone()[0]
    _set_cases(conn, contest_id, f["case_ids"])
    award_id = _badge(conn, admin, contest_id, body.badge, active=False)
    conn.execute("UPDATE app.contest SET award_id = %s WHERE id = %s", (award_id, contest_id))
    log(conn, admin, "contest_add", "app.contest", str(contest_id), None, _logged(f, body))
    conn.commit()
    return _admin_view(conn, admin, _owned(conn, contest_id))


def _set_cases(conn: psycopg.Connection, contest_id: int, case_ids: list[int]) -> None:
    conn.execute("DELETE FROM app.contest_case WHERE contest_id = %s", (contest_id,))
    for position, case_id in enumerate(case_ids, 1):
        conn.execute("INSERT INTO app.contest_case (contest_id, case_id, position)"
                     " VALUES (%s, %s, %s)", (contest_id, case_id, position))


def _logged(f: dict, body: ContestIn) -> dict:
    out = {k: (v.isoformat() if isinstance(v, datetime) else v) for k, v in f.items()}
    out["badge"] = body.badge.model_dump() if body.badge else None
    return out


@admin_router.put("/{contest_id}")
def admin_edit(contest_id: int, body: ContestIn, admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """Change a contest. Once anyone has tried one of its cases, the rules
    those tries were made under stay as they are; the texts and messages, the
    scene, the badge, the window's end, the number of tries upwards and the
    greeting window can still change."""
    require_write(admin)
    before = _owned(conn, contest_id)
    if before["state"] == "cancelled":
        raise HTTPException(409, say(admin.locale, "İptal edilmiş bir yarışma değiştirilemez.",
                                     "A canceled contest cannot be changed."))
    f = _fields(conn, admin, body)
    if _tried(conn, contest_id):
        was = {**before, "case_ids": [c["id"] for c in before["cases"]],
               "roles": sorted(before["roles"]), "unit_ids": sorted(before["unit_ids"]),
               "retry_cut": round(float(before["retry_cut"]), 2),
               "goal": round(float(before["goal"]), 3)}
        changed = [k for k in LOCKED if was[k] != f[k]]
        if f["tries"] < before["tries"]:
            changed.append("tries")
        if changed:
            raise HTTPException(409, {"code": "contest_locked", "fields": changed,
                                      "message": say(
                admin.locale,
                "Bu yarışmada denemeler başladı. Kurallarını değil, yalnızca metinlerini,"
                " rozetini, bitişini, deneme hakkını (artırarak) ve açılış penceresini"
                " değiştirebilirsin.",
                "Tries have begun in this contest. Its rules stay as they are; its texts,"
                " its badge, its end, its tries (upwards) and its greeting window can"
                " still change.")})
        if f["ends_at"] < C.db_now(conn) and f["ends_at"] != before["ends_at"]:
            raise HTTPException(400, say(admin.locale, "Bitiş geçmişte olamaz.",
                                         "The end cannot be in the past."))
    conn.execute(
        "UPDATE app.contest SET title_tr = %(title_tr)s, title_en = %(title_en)s,"
        "  story_tr = %(story_tr)s, story_en = %(story_en)s, scene = %(scene)s,"
        "  mode = %(mode)s, starts_at = %(starts_at)s, ends_at = %(ends_at)s,"
        "  roles = %(roles)s::app.person_role[], unit_ids = %(unit_ids)s,"
        "  team_depth = %(team_depth)s, tries = %(tries)s, points = %(points)s,"
        "  retry_cut = %(retry_cut)s, goal = %(goal)s, min_team = %(min_team)s,"
        "  popup = %(popup)s, award_to = %(award_to)s, award_top = %(award_top)s,"
        "  win_tr = %(win_tr)s, win_en = %(win_en)s, lose_tr = %(lose_tr)s,"
        "  lose_en = %(lose_en)s, lesson_tr = %(lesson_tr)s, lesson_en = %(lesson_en)s,"
        "  settled_at = CASE WHEN %(ends_at)s > now() THEN NULL ELSE settled_at END,"
        "  updated_at = now() WHERE id = %(id)s", {**f, "id": contest_id})
    if [c["id"] for c in before["cases"]] != f["case_ids"]:
        _set_cases(conn, contest_id, f["case_ids"])
    award_id = _badge(conn, admin, contest_id, body.badge,
                      active=before["state"] == "published")
    conn.execute("UPDATE app.contest SET award_id = %s WHERE id = %s", (award_id, contest_id))
    log(conn, admin, "contest_edit", "app.contest", str(contest_id), None, _logged(f, body))
    conn.commit()
    return _admin_view(conn, admin, _owned(conn, contest_id))


class StateIn(BaseModel):
    state: Literal["draft", "published", "cancelled"]


@admin_router.post("/{contest_id}/state")
def admin_state(contest_id: int, body: StateIn, admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """Publish a contest, take it back to a draft before anyone has tried it,
    or cancel it. A cancelled contest disappears for everyone and gives no
    badge; what was already given stays."""
    require_write(admin)
    contest = _owned(conn, contest_id)
    loc = admin.locale
    if contest["state"] == "cancelled":
        raise HTTPException(409, say(loc, "İptal edilmiş bir yarışma yeniden açılamaz.",
                                     "A canceled contest cannot be opened again."))
    if body.state == "published":
        if not contest["cases"]:
            raise HTTPException(400, say(loc, "Yayımlamadan önce en az bir vaka seç.",
                                         "Choose at least one case before publishing."))
        if contest["ends_at"] <= C.db_now(conn):
            raise HTTPException(400, say(loc, "Bitişi geçmiş bir yarışma yayımlanamaz.",
                                         "A contest whose end has passed cannot be published."))
    if body.state == "draft" and _tried(conn, contest_id):
        raise HTTPException(409, say(
            loc, "Denemeler başladığı için taslağa alınamaz. Gerekirse iptal edebilirsin.",
            "Tries have begun, so it cannot go back to a draft. You can cancel it."))
    conn.execute("UPDATE app.contest SET state = %s, updated_at = now() WHERE id = %s",
                 (body.state, contest_id))
    if contest["award_id"]:
        conn.execute("UPDATE app.award SET active = %s, updated_at = now()"
                     " WHERE id = %s AND code = %s",
                     (body.state == "published" and contest["settled_at"] is None,
                      contest["award_id"], C.award_code(contest_id)))
    log(conn, admin, f"contest_{body.state}", "app.contest", str(contest_id),
        {"state": contest["state"]}, {"state": body.state})
    conn.commit()
    return _admin_view(conn, admin, _owned(conn, contest_id))


@admin_router.post("/{contest_id}/settle")
def admin_settle(contest_id: int, admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> dict:
    """Give the badges that wait for the end now, rather than at the next
    visit. Only once the contest has ended."""
    require_write(admin)
    contest = _owned(conn, contest_id)
    if C.phase(contest, C.db_now(conn)) != "ended":
        raise HTTPException(409, say(admin.locale, "Yarışma henüz bitmedi.",
                                     "The contest has not ended yet."))
    done = C.settle(conn, contest_id)
    log(conn, admin, "contest_settle", "app.contest", str(contest_id), None, done or {})
    conn.commit()
    return _admin_view(conn, admin, _owned(conn, contest_id))


@admin_router.delete("/{contest_id}", status_code=204)
def admin_remove(contest_id: int, admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> None:
    """Remove a draft nobody has tried."""
    require_write(admin)
    contest = _owned(conn, contest_id)
    if contest["state"] != "draft" or _tried(conn, contest_id):
        raise HTTPException(409, say(admin.locale, "Yalnızca denenmemiş taslaklar silinebilir.",
                                     "Only drafts nobody has tried can be removed."))
    _badge(conn, admin, contest_id, None, active=False)
    conn.execute("DELETE FROM app.contest WHERE id = %s", (contest_id,))
    log(conn, admin, "contest_remove", "app.contest", str(contest_id),
        {"title_tr": contest["title_tr"]}, None)
    conn.commit()


@admin_router.post("/reach")
def admin_reach(body: dict, admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """How many people the settings being written would reach, before saving."""
    roles = [r for r in body.get("roles") or [] if r in C.ROLES]
    units = [int(u) for u in body.get("unit_ids") or [] if str(u).isdigit()][:200]
    mode = "team" if body.get("mode") == "team" else "solo"
    return {"reach": _reach(conn, roles, units, mode) if roles else 0}
