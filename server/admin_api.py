"""Admin endpoints for YAZEM.

Every capability here belongs to YAZEM, which keeps the permission surface to
three roles.

Two rules are enforced server-side:

  * A case cannot go live without a reach preview having been computable. The
    same function the runtime uses decides who a rule set reaches, so the number
    an admin sees before publishing is the number that will receive it.
  * A unit is never deleted. It is closed with valid_to, because attempts carry
    a snapshot of the unit id that past reporting relies on.
"""

from __future__ import annotations

import hashlib
import json
import re
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Annotated, Literal

import psycopg
from psycopg.types.json import Json
from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Response, UploadFile
from psycopg.rows import dict_row
from pydantic import BaseModel, Field

import announcements
import awards
import bulk_mail
import campus
import case_images
import case_loader as cl
import demo
import integrity
import limits
import mailer
import openings
import profile_check
import profiles
import public_campus
import scoring
import service
import sign_ins
import social
import visits
import staff
import storage
import suspensions
from api import (CASE_ROOT, CODE_MAX_ATTEMPTS, CODE_TTL, LOCAL_TZ, Principal, _HourlyCount,
                 _deliver_code, _hash_code, _within_rate_limit, current_dsn, current_user, db,
                 email_hash, english_names, renamed_choices, say, set_session_cookie)
import api as _api

router = APIRouter(prefix="/admin", tags=["admin"])

WRITE_ROLES = {"yazem_admin", "yazem_editor"}
# Who may use the platform at all is decided by full administrators only:
# suspending or closing an account, and the addresses that may sign in. They
# alone see a person's address and correct a person's profile.
FULL_ROLES = {"yazem_admin"}


# The panel reaches people's details, publishing and suspensions, so it asks
# for a new code once the code that opened the session is older than this.
# The rest of the platform keeps the week-long session.
ADMIN_SESSION_TTL = timedelta(hours=12)


class Admin(BaseModel):
    person_id: int
    admin_role: str
    locale: str


def fresh_enough(user: Principal) -> bool:
    """Whether the session is young enough for the panel. The demo's sessions
    end within the day on their own."""
    return demo.active() or datetime.now(timezone.utc) - user.signed_in <= ADMIN_SESSION_TTL


def _admin_role(conn: psycopg.Connection, user: Principal) -> str:
    row = conn.execute(
        "SELECT admin_role::text FROM app.admin_user"
        " WHERE person_id = %s AND revoked_at IS NULL",
        (user.person_id,),
    ).fetchone()
    if (row is None or row[0] != "yazem_admin") and staff.is_super(conn, user.person_id):
        # The super administrator is a full administrator even when a command
        # took the role away, or when they signed in before there was one.
        staff.ensure_super(conn, user.person_id)
        conn.commit()
        return "yazem_admin"
    if row is None:
        raise HTTPException(403, "not an administrator")
    return row[0]


def current_admin(user: Principal = Depends(current_user),
                  conn: psycopg.Connection = Depends(db)) -> Admin:
    role = _admin_role(conn, user)
    if not fresh_enough(user):
        # The panel reads the code and asks for a new code; the person stays
        # signed in everywhere else.
        raise HTTPException(403, {"code": "admin_reauth", "message": say(
            user.locale,
            "Güvenlik için yönetim paneli, kodla sisteme girişin üzerinden 12 saat geçince"
            " yeni bir kod ister.",
            "For security, the admin panel asks for a new code 12 hours after the last"
            " sign-in with a code.")})
    return Admin(person_id=user.person_id, admin_role=role, locale=user.locale)


@router.post("/reauth/code", status_code=202)
def reauth_code(background: BackgroundTasks, user: Principal = Depends(current_user),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """Send an administrator whose session is too old for the panel a new
    code. The server reads the address itself, so nothing has to be typed and
    no other address can be named."""
    if demo.active():
        raise HTTPException(403, "demo")
    _admin_role(conn, user)
    row = conn.execute("SELECT email_enc FROM identity.person_email WHERE person_id = %s",
                       (user.person_id,)).fetchone()
    if row is None:
        raise HTTPException(404, "no address")
    address = mailer.decrypt_email(bytes(row[0]))
    digest = email_hash(address)
    if not _within_rate_limit(conn, address):
        sign_ins.record(conn, "reverify", address, digest, "address_limit")
        conn.commit()
        raise HTTPException(429, say(
            user.locale,
            "Son bir saatte çok fazla kod istendi. Bir süre sonra yeniden denenebilir.",
            "Too many codes were asked for in the last hour. Try again a little later."))
    code = f"{secrets.randbelow(10**6):06d}"
    # As at sign-in: a request number, and only the newest code counts.
    number, row_id = sign_ins.issue(conn, "reverify", address, digest, _hash_code(code),
                                    datetime.now(timezone.utc) + CODE_TTL)
    conn.commit()
    background.add_task(_deliver_code, address, code, row_id, user.locale, request=number)
    return {"status": "accepted", "request": number}


class ReauthCode(BaseModel):
    code: str = Field(min_length=6, max_length=6)


@router.post("/reauth/verify")
def reauth_verify(body: ReauthCode, response: Response,
                  user: Principal = Depends(current_user),
                  conn: psycopg.Connection = Depends(db)) -> dict:
    """Take the code and open a new session, which the panel accepts for
    another twelve hours."""
    if demo.active():
        raise HTTPException(403, "demo")
    role = _admin_role(conn, user)
    digest = conn.execute("SELECT email_hash FROM identity.person_email WHERE person_id = %s",
                          (user.person_id,)).fetchone()
    if digest is None:
        raise HTTPException(404, "no address")
    row = conn.execute(
        "SELECT id, attempts, request_id FROM identity.verification_code"
        " WHERE email_hash = %s AND consumed_at IS NULL AND superseded_at IS NULL"
        "   AND expires_at > now() AND code_hash = %s"
        " ORDER BY created_at DESC LIMIT 1 FOR UPDATE",
        (digest[0], _hash_code(body.code)),
    ).fetchone()
    if row is None or row[1] >= CODE_MAX_ATTEMPTS:
        why = "code_invalid" if row else sign_ins.why_not(conn, digest[0],
                                                           _hash_code(body.code))
        conn.execute("UPDATE identity.verification_code SET attempts = attempts + 1"
                     " WHERE email_hash = %s AND consumed_at IS NULL", (digest[0],))
        sign_ins.wrong_code(conn, digest[0])
        conn.commit()
        if why == "code_superseded":
            raise HTTPException(400, say(
                user.locale, "Bu kod önceki bir talebe ait. Yalnızca en son istenen kod geçerli.",
                "This code belongs to an earlier request. Only the latest code works."))
        raise HTTPException(400, say(user.locale, "Kod geçersiz ya da süresi dolmuş.",
                                     "The code is wrong or has expired."))
    conn.execute("UPDATE identity.verification_code SET consumed_at = now() WHERE id = %s",
                 (row[0],))
    sign_ins.used(conn, row[2])
    conn.execute("UPDATE app.person SET reverified_at = now(), last_seen_at = now()"
                 " WHERE id = %s", (user.person_id,))
    log(conn, Admin(person_id=user.person_id, admin_role=role, locale=user.locale),
        "reauth", "app.person", str(user.person_id))
    conn.commit()
    set_session_cookie(response, user.person_id)
    return {"ok": True}


def require_write(admin: Admin) -> None:
    if admin.admin_role not in WRITE_ROLES:
        raise HTTPException(403, "read-only role")


def admin_user_id(conn: psycopg.Connection, admin: Admin) -> int:
    return conn.execute(
        "SELECT id FROM app.admin_user WHERE person_id = %s AND revoked_at IS NULL",
        (admin.person_id,)).fetchone()[0]


def log(conn: psycopg.Connection, admin: Admin, action: str,
        table: str, target: str | None, before=None, after=None) -> None:
    conn.execute(
        "INSERT INTO audit.admin_action"
        " (admin_user_id, action, target_table, target_id, before_state, after_state)"
        " SELECT au.id, %s, %s, %s, %s, %s FROM app.admin_user au"
        " WHERE au.person_id = %s AND au.revoked_at IS NULL",
        # before/after are jsonb columns; psycopg will not adapt a bare dict.
        (action, table, target,
         None if before is None else Json(before),
         None if after is None else Json(after),
         admin.person_id),
    )


# ---------------------------------------------------------------------------
# Cases: what exists, who it reaches, when it goes out
# ---------------------------------------------------------------------------

@router.get("/cases")
def list_cases(admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """Registered cases plus any body in the repository not yet registered.

    The two are shown together so an author can see that a file they committed
    has not been picked up.
    """
    # A case whose opening or closing time has passed shows as it is now.
    conn.execute("SELECT app.refresh_case_status()")
    rows = conn.execute(
        "SELECT cr.id, cr.case_key, cr.title_tr, cr.type::text, cr.status::text,"
        "       cr.audience::text[], cr.publish_at, cr.close_at,"
        "       (SELECT count(*) FROM app.case_target ct WHERE ct.case_id = cr.id) AS rules,"
        "       (SELECT count(*) FROM app.attempt a JOIN app.person p ON p.id = a.person_id"
        "         WHERE a.case_id = cr.id AND NOT p.staff) AS attempts,"
        "       cr.locales::text[]"
        " FROM app.case_registry cr ORDER BY cr.publish_at DESC NULLS LAST, cr.case_key"
    ).fetchall()
    known = {r[1] for r in rows}
    on_disk = sorted({p.stem.rsplit(".", 1)[0] for p in Path(CASE_ROOT).rglob("*.yaml")})
    waiting = [k for k in on_disk if k not in known]
    if waiting:
        # A file added since the bank was last read is described too.
        cl.forget_files()
    # The unit rules of each case, so the targeting form opens with them and
    # saving a new audience keeps them.
    targets: dict[int, list[dict]] = {}
    for case_id, unit_id, mode, subtree in conn.execute(
            "SELECT case_id, unit_id, mode::text, subtree FROM app.case_target"
            " ORDER BY case_id, unit_id, mode").fetchall():
        targets.setdefault(case_id, []).append(
            {"unit_id": unit_id, "mode": mode, "subtree": subtree})
    titles = _titles(conn, [r[1] for r in rows], admin.locale)

    return {
        "registered": [
            {"id": r[0], "key": r[1], "title": titles.get(r[1], r[2]), "type": r[3],
             "status": r[4],
             "audience": r[5], "publish_at": r[6], "close_at": r[7],
             "rules": r[8], "attempts": r[9], "locales": r[10],
             "target_rules": targets.get(r[0], [])}
            for r in rows
        ],
        "unregistered": waiting,
        # The same files described, so the ones to publish can be chosen by
        # their titles and audiences.
        "unregistered_cases": [_file_summary(k, admin.locale) for k in waiting],
        # The picture each case is shown with, by key.
        "images": case_images.described(conn, CASE_ROOT),
    }


def _titles(conn: psycopg.Connection, keys: list[str], locale: str) -> dict[str, str]:
    """The titles of cases in the panel's language, for the cases that have a
    version in it. The registry keeps the Turkish title, so a Turkish panel
    needs nothing more."""
    if locale == cl.DEFAULT_LOCALE or not keys:
        return {}
    # Only a language the case is published in: a version held back for
    # departing from the case does not name it.
    having = [k for k, locales in conn.execute(
        "SELECT case_key, locales::text[] FROM app.case_registry WHERE case_key = ANY(%s)",
        (list(dict.fromkeys(keys)),)).fetchall() if locale in (locales or [])]
    return cl.titles_in(Path(CASE_ROOT), having, locale, conn)


def _file_summary(key: str, locale: str = cl.DEFAULT_LOCALE) -> dict:
    """A case file as the list of files waiting to be published shows it, in
    the panel's language when the case has a version in it."""
    try:
        body = cl.load_case(Path(CASE_ROOT), key, locale).body
    except (cl.CaseNotFound, ValueError):
        return {"key": key, "title": key, "type": None, "audience": None,
                "minutes": None, "dimensions": [], "preview": ""}
    values = _first_values(body)
    return {"key": key, "title": _filled(body.get("title"), values) or key,
            "type": body.get("type"),
            # None: the file names no audience, and the case reaches everyone.
            "audience": body.get("audience") or None,
            "minutes": body.get("estimated_minutes"),
            "dimensions": list(dict.fromkeys(
                s.get("dimension") for s in body.get("steps") or [] if s.get("dimension"))),
            "preview": _shortened(_filled(body.get("context"), values))}


# How much of a case's opening text its card shows.
PREVIEW_CHARS = 180


def _first_values(body: dict) -> dict:
    """The values of the case's first variant, which fill its placeholders."""
    for variant in body.get("variants") or []:
        return variant.get("values") or {}
    return {}


def _filled(text, values: dict) -> str:
    """A text of the case as its first variant reads, with no span markers."""
    if not isinstance(text, str):
        return ""
    try:
        text = cl.substitute(text, values)
    except KeyError:
        text = cl.PLACEHOLDER.sub("…", text)
    return " ".join(cl.SPAN_MARKER.sub(r"\1", text).split())


def _shortened(text: str) -> str:
    if len(text) <= PREVIEW_CHARS:
        return text
    cut = text[:PREVIEW_CHARS].rsplit(" ", 1)[0].rstrip(" ,;:.")
    return f"{cut}…"


# ---------------------------------------------------------------------------
# The picture a case is shown with
# ---------------------------------------------------------------------------

def _case_exists(conn: psycopg.Connection, case_key: str) -> bool:
    if not case_images.KEY_SHAPE.match(case_key):
        return False
    try:
        cl.load_case(Path(CASE_ROOT), case_key, "tr", conn)
    except (cl.CaseNotFound, ValueError):
        return False
    return True


def _picture_state(conn: psycopg.Connection, case_key: str) -> dict:
    return {"key": case_key,
            "image": case_images.described(conn, CASE_ROOT, [case_key]).get(case_key)}


@router.post("/cases/{case_key}/image")
async def put_case_image(case_key: str, image: UploadFile = File(...),
                         admin: Admin = Depends(current_admin),
                         conn: psycopg.Connection = Depends(db)) -> dict:
    """Show a case with this picture, in place of any it had.

    The bytes decide what the file is; its name and declared type are ignored.
    """
    require_write(admin)
    if not _case_exists(conn, case_key):
        raise HTTPException(404, say(admin.locale, "Bu kimlikle kayıtlı bir vaka yok.",
                                     "There is no case with this key."))
    data = await image.read(case_images.MAX_BYTES + 1)
    try:
        stored = case_images.store(conn, case_key, data, admin_user_id(conn, admin))
    except case_images.Refused as exc:
        raise HTTPException(400, exc.text(admin.locale))
    log(conn, admin, "case_image_set", "app.case_image", case_key, None,
        {"sha256": stored["sha256"], "bytes": stored["bytes"],
         "width": stored["width"], "height": stored["height"]})
    conn.commit()
    if stored["replaced"]:
        storage.drop(stored["replaced"])
    return _picture_state(conn, case_key)


@router.delete("/cases/{case_key}/image")
def remove_case_image(case_key: str, admin: Admin = Depends(current_admin),
                      conn: psycopg.Connection = Depends(db)) -> dict:
    """Remove the uploaded picture of a case. A case whose bank carries a
    picture is shown with that one again."""
    require_write(admin)
    none_here = say(admin.locale, "Bu vakaya yüklenmiş bir görsel yok.",
                    "No picture has been uploaded for this case.")
    if not case_images.KEY_SHAPE.match(case_key):
        raise HTTPException(404, none_here)
    dropped = case_images.remove(conn, case_key)
    if dropped is None:
        raise HTTPException(404, none_here)
    log(conn, admin, "case_image_remove", "app.case_image", case_key, None, None)
    conn.commit()
    storage.drop(dropped)
    return _picture_state(conn, case_key)


class TargetRule(BaseModel):
    unit_id: int
    mode: str = Field(pattern="^(include|exclude)$")
    subtree: bool = True


class Targeting(BaseModel):
    audience: list[str]
    rules: list[TargetRule] = []


@router.post("/cases/{case_key}/reach")
def preview_reach(case_key: str, body: Targeting,
                  admin: Admin = Depends(current_admin),
                  conn: psycopg.Connection = Depends(db)) -> dict:
    """How many people a rule set would reach, without saving it.

    Evaluated in a transaction that is rolled back, so the preview uses the
    real targeting function.
    """
    case = conn.execute(
        "SELECT id FROM app.case_registry WHERE case_key = %s", (case_key,)
    ).fetchone()
    if case is None:
        raise HTTPException(404, "unknown case")
    case_id = case[0]

    with conn.transaction(force_rollback=True):
        conn.execute("UPDATE app.case_registry SET audience = %s::app.person_role[]"
                     " WHERE id = %s", (body.audience, case_id))
        conn.execute("DELETE FROM app.case_target WHERE case_id = %s", (case_id,))
        for r in body.rules:
            conn.execute(
                "INSERT INTO app.case_target (case_id, unit_id, mode, subtree)"
                " VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING",
                (case_id, r.unit_id, r.mode, r.subtree),
            )
        rows = conn.execute(
            "SELECT p.role::text, count(*) FROM app.person p"
            " WHERE p.status = 'active' AND NOT p.staff AND app.case_targets_person(%s, p.id)"
            " GROUP BY p.role", (case_id,)
        ).fetchall()
        by_unit = conn.execute(
            "SELECT u.name_tr, count(*) FROM app.person p"
            " JOIN app.unit u ON u.id = p.unit_id"
            " WHERE p.status = 'active' AND NOT p.staff AND app.case_targets_person(%s, p.id)"
            " GROUP BY u.name_tr ORDER BY count(*) DESC LIMIT 12", (case_id,)
        ).fetchall()

    names = english_names(conn, admin.locale)
    return {"by_role": {r[0]: r[1] for r in rows},
            "total": sum(r[1] for r in rows),
            "top_units": [{"name": names.get(u[0], u[0]), "people": u[1]} for u in by_unit]}


@router.put("/cases/{case_key}/targeting")
def save_targeting(case_key: str, body: Targeting,
                   admin: Admin = Depends(current_admin),
                   conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    case = conn.execute(
        "SELECT id, status::text FROM app.case_registry WHERE case_key = %s", (case_key,)
    ).fetchone()
    if case is None:
        raise HTTPException(404, "unknown case")
    if case[1] == "archived":
        raise HTTPException(409, "an archived case no longer takes targeting")

    conn.execute("UPDATE app.case_registry SET audience = %s::app.person_role[]"
                 " WHERE id = %s", (body.audience, case[0]))
    conn.execute("DELETE FROM app.case_target WHERE case_id = %s", (case[0],))
    for r in body.rules:
        conn.execute(
            "INSERT INTO app.case_target (case_id, unit_id, mode, subtree)"
            " VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING",
            (case[0], r.unit_id, r.mode, r.subtree),
        )
    log(conn, admin, "targeting", "app.case_target", case_key, None,
        {"audience": body.audience, "rules": [r.model_dump() for r in body.rules]})
    conn.commit()
    return {"saved": True}


class Schedule(BaseModel):
    publish_at: datetime
    close_at: datetime | None = None


@router.post("/cases/{case_key}/publish")
def publish(case_key: str, body: Schedule,
            admin: Admin = Depends(current_admin),
            conn: psycopg.Connection = Depends(db)) -> dict:
    """Import a case that lives as a file in the repository and schedule it.

    Cases written in the editor are published through /authoring, which reads the
    body from the database. This path handles case files in the repository,
    including anything a maintainer commits by hand.

    The hash is stored so that an edit to a case that is already live can be
    detected, since everyone answering a case shares one difficulty estimate.
    """
    require_write(admin)
    if body.close_at and body.close_at <= body.publish_at:
        raise HTTPException(400, "close_at must follow publish_at")
    out = _register(conn, case_key, body.publish_at, body.close_at)
    log(conn, admin, "publish", "app.case_registry", case_key, None,
        {"publish_at": body.publish_at.isoformat(), "steps": out["steps"]})
    conn.commit()
    return out


@router.put("/cases/{case_key}/schedule")
def reschedule(case_key: str, body: Schedule, admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """Change when a published case opens and when it closes.

    The status follows the dates: a case whose opening lies ahead waits, one
    whose closing has passed goes to the archive, and any other is open. A
    closing time moved later opens an archived case again; answers already
    shown stay shown. The opening of a case somebody has started cannot be
    moved ahead, since their work would wait behind it.
    """
    require_write(admin)
    row = conn.execute(
        "SELECT cr.id, cr.status::text, cr.publish_at, cr.close_at,"
        "       (SELECT count(*) FROM app.attempt a JOIN app.person p ON p.id = a.person_id"
        "         WHERE a.case_id = cr.id AND NOT p.staff)"
        " FROM app.case_registry cr WHERE cr.case_key = %s", (case_key,)).fetchone()
    if row is None:
        raise HTTPException(404, "unknown case")
    case_id, was, old_open, old_close, attempts = row
    if body.close_at is not None and body.close_at <= body.publish_at:
        raise HTTPException(400, {"code": "close_before_open",
                                  "message": say(admin.locale,
                                                 "Kapanış, açılıştan sonra olmalı.",
                                                 "The closing time must come after the opening.")})
    now = conn.execute("SELECT now()").fetchone()[0]
    if attempts and body.publish_at > now:
        raise HTTPException(409, {"code": "started",
                                  "message": say(admin.locale,
                                                 "Bu vakayı çözmeye başlayanlar var. Açılışı ileri bir tarihe alınamaz.",
                                                 "People have started this case, so its opening cannot be moved ahead.")})
    status = ("scheduled" if body.publish_at > now
              else "archived" if body.close_at is not None and body.close_at <= now
              else "live")
    conn.execute(
        "UPDATE app.case_registry SET publish_at = %s, close_at = %s,"
        "       status = %s::app.case_status WHERE id = %s",
        (body.publish_at, body.close_at, status, case_id))
    log(conn, admin, "schedule", "app.case_registry", case_key,
        {"publish_at": old_open.isoformat() if old_open else None,
         "close_at": old_close.isoformat() if old_close else None, "status": was},
        {"publish_at": body.publish_at.isoformat(),
         "close_at": body.close_at.isoformat() if body.close_at else None, "status": status})
    conn.commit()
    return {"status": status, "publish_at": body.publish_at, "close_at": body.close_at}


# The groups a case can be opened to, in the order they are shown.
ROLES = ("student", "academic", "admin_staff")
Role = Literal["student", "academic", "admin_staff"]
# Who each case opens to, by key, where the person publishing chose otherwise
# than its file. A case left out opens to the groups its file names.
Audiences = dict[str, Annotated[list[Role], Field(min_length=1, max_length=3)]]


def _audiences(given: dict[str, list[str]], keys: list[str]) -> dict[str, list[str]]:
    """The chosen groups of the cases being published, each group once and in
    the usual order."""
    wanted = set(keys)
    return {key.strip(): [r for r in ROLES if r in set(roles)]
            for key, roles in given.items() if key.strip() in wanted}


class Everything(BaseModel):
    audiences: Audiences = Field(default_factory=dict, max_length=1000)


@router.post("/cases/publish-all")
def publish_all(body: Everything | None = None, admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """Publish every case file in the repository that is not registered yet.

    Each one goes live now with no closing date, for the audience its file names
    (everyone when it names none) unless another one is chosen for it.
    Targeting and dates can be changed per case afterwards.
    """
    require_write(admin)
    cl.forget_files()
    known = {r[0] for r in conn.execute("SELECT case_key FROM app.case_registry").fetchall()}
    on_disk = sorted({p.stem.rsplit(".", 1)[0] for p in Path(CASE_ROOT).rglob("*.yaml")})
    now = conn.execute("SELECT now()").fetchone()[0]
    waiting = [k for k in on_disk if k not in known]
    chosen = _audiences(body.audiences if body else {}, waiting)
    published, failed = _register_files(conn, waiting, now, None, chosen)
    conn.execute("SELECT app.refresh_case_status()")
    # A case already published may have gained a version in another language.
    languages = sync_case_languages(conn)
    log(conn, admin, "publish_all", "app.case_registry", None, None,
        {"published": len(published), "failed": len(failed),
         "languages": len(languages["changed"]),
         "audiences": {k: v for k, v in chosen.items() if k in published}})
    conn.commit()
    return {"published": published, "failed": failed, "languages": languages}


class Selection(BaseModel):
    keys: list[str] = Field(min_length=1, max_length=1000)
    # When the cases open, now when left out, and when they close, never when
    # left out.
    publish_at: datetime | None = None
    close_at: datetime | None = None
    audiences: Audiences = Field(default_factory=dict, max_length=1000)
    # Unit rules every chosen case is published with, as the targeting form
    # sets them for a single case. None: the case reaches its whole audience.
    rules: list[TargetRule] = Field(default_factory=list, max_length=100)


@router.post("/cases/publish-selected")
def publish_selected(body: Selection, admin: Admin = Depends(current_admin),
                     conn: psycopg.Connection = Depends(db)) -> dict:
    """Publish the chosen case files that are not registered yet.

    They open at publish_at and close at close_at, so a wave or a case of the
    week can be set up days ahead and opens by itself. Each goes to the groups
    chosen for it in audiences, or to the audience its file names. A key that
    is already published, or that names no file, is reported and left alone.
    """
    require_write(admin)
    now = conn.execute("SELECT now()").fetchone()[0]
    opens = body.publish_at or now
    if body.close_at is not None and body.close_at <= opens:
        raise HTTPException(400, {"code": "close_before_open",
                                  "message": say(admin.locale,
                                                 "Kapanış, açılıştan sonra olmalı.",
                                                 "The closing time must come after the opening.")})
    if body.close_at is not None and body.close_at <= now:
        raise HTTPException(400, {"code": "close_past",
                                  "message": say(admin.locale,
                                                 "Kapanış zamanı geçmiş olamaz.",
                                                 "The closing time cannot be in the past.")})
    cl.forget_files()
    known = {r[0] for r in conn.execute("SELECT case_key FROM app.case_registry").fetchall()}
    on_disk = {p.stem.rsplit(".", 1)[0] for p in Path(CASE_ROOT).rglob("*.yaml")}
    # One rule per unit and mode, as the table keeps them: the first one given.
    first: dict[tuple, TargetRule] = {}
    for r in body.rules:
        first.setdefault((r.unit_id, r.mode), r)
    rules = list(first.values())
    named = {r.unit_id for r in rules}
    if named and len(conn.execute("SELECT id FROM app.unit WHERE id = ANY(%s)",
                                  (list(named),)).fetchall()) != len(named):
        raise HTTPException(400, say(admin.locale, "Seçilen birimlerden biri bulunamadı.",
                                     "One of the chosen units was not found."))
    wanted = list(dict.fromkeys(k.strip() for k in body.keys if k.strip()))
    unknown = [k for k in wanted if k not in on_disk]
    already = [k for k in wanted if k in known]
    fresh = [k for k in wanted if k in on_disk and k not in known]
    chosen = _audiences(body.audiences, fresh)
    published, failed = _register_files(conn, fresh, opens, body.close_at, chosen, rules)
    conn.execute("SELECT app.refresh_case_status()")
    languages = sync_case_languages(conn)
    log(conn, admin, "publish_selected", "app.case_registry", None, None,
        {"published": published, "failed": len(failed), "unknown": unknown,
         "already": already, "publish_at": opens.isoformat(),
         "close_at": body.close_at.isoformat() if body.close_at else None,
         "audiences": {k: v for k, v in chosen.items() if k in published},
         "rules": [r.model_dump() for r in rules]})
    conn.commit()
    return {"published": published, "failed": failed, "unknown": unknown,
            "already": already, "languages": languages,
            "publish_at": opens, "close_at": body.close_at}


# Core cases are registered first, then open cases, then the cases of the week.
# Among cases that fit a person equally well the one registered first is
# offered first, so this order is what a newcomer meets.
TYPE_ORDER = {"core": 0, "open": 1, "weekly": 2}


def publish_order(keys: list[str]) -> list[str]:
    def rank(key: str) -> tuple:
        try:
            kind = cl.load_case(Path(CASE_ROOT), key, cl.DEFAULT_LOCALE).body.get("type")
        except (cl.CaseNotFound, ValueError):
            kind = None
        return (TYPE_ORDER.get(kind, len(TYPE_ORDER)), key)
    return sorted(keys, key=rank)


def _register_files(conn: psycopg.Connection, keys: list[str], publish_at,
                    close_at, audiences: dict[str, list[str]] | None = None,
                    rules: list[TargetRule] | None = None,
                    ) -> tuple[list[str], list[dict]]:
    """Register case files one by one, each in its own transaction, so one file
    that does not load leaves the others published."""
    published, failed = [], []
    for key in publish_order(keys):
        try:
            with conn.transaction():
                _register(conn, key, publish_at, close_at, (audiences or {}).get(key), rules)
            published.append(key)
        except (HTTPException, cl.CaseNotFound, cl.LocaleMismatch, KeyError, ValueError,
                psycopg.Error) as exc:
            detail = getattr(exc, "detail", None) or str(exc)
            failed.append({"key": key, "error": str(detail).splitlines()[0][:160]})
    return published, failed


def sync_case_languages(conn: psycopg.Connection) -> dict:
    """Offer each registered case in every language it has a matching version in.

    A version in another language is the same case: it is added to the case
    rather than registered as a new one, so solving either version solves the
    case. A version whose structure departs from the case's is held back and
    named, to be corrected. Nothing is committed here.
    """
    changed, held = [], []
    cl.forget_files()
    rows = conn.execute("SELECT id, case_key, locales::text[] FROM app.case_registry"
                        " ORDER BY case_key").fetchall()
    for case_id, key, have in rows:
        offered, departing = cl.matching_locales(Path(CASE_ROOT), key, conn)
        held += [{"key": key, "locale": loc} for loc in departing]
        if not offered or offered == sorted(have or []):
            continue
        # The registry keeps the Turkish title, which the panel's lists show.
        title = None
        if "tr" in offered and "tr" not in (have or []):
            title = cl.load_case(Path(CASE_ROOT), key, "tr", conn, exact=True).body.get("title")
        conn.execute(
            "UPDATE app.case_registry SET locales = %s::app.locale[],"
            "       title_tr = coalesce(%s, title_tr) WHERE id = %s",
            (offered, title, case_id))
        changed.append({"key": key, "locales": offered, "was": sorted(have or [])})
    return {"changed": changed, "held": held}


def _register(conn: psycopg.Connection, case_key: str, publish_at, close_at,
              audience: list[str] | None = None,
              rules: list[TargetRule] | None = None) -> dict:
    try:
        case = cl.load_case(Path(CASE_ROOT), case_key, "tr")
    except cl.CaseNotFound:
        raise HTTPException(404, "no case body with that key")
    cl.assert_locale_parity(Path(CASE_ROOT), case_key)

    body_bytes = b"".join(
        sorted(p.read_bytes() for p in Path(CASE_ROOT).rglob(f"{case_key}.*.yaml"))
    )
    digest = hashlib.sha256(body_bytes).digest()

    steps = case.body["steps"]
    row = conn.execute(
        "INSERT INTO app.case_registry"
        " (case_key, title_tr, type, status, audience, locales, publish_at, close_at, file_hash)"
        " VALUES (%s, %s, %s::app.case_type, 'scheduled', %s::app.person_role[],"
        "         %s::app.locale[], %s, %s, %s)"
        " ON CONFLICT (case_key) DO UPDATE"
        "   SET title_tr = EXCLUDED.title_tr, publish_at = EXCLUDED.publish_at,"
        "       close_at = EXCLUDED.close_at, file_hash = EXCLUDED.file_hash,"
        "       locales = EXCLUDED.locales"
        " RETURNING id",
        (case_key, case.body["title"], case.body["type"],
         audience or case.body.get("audience") or list(ROLES),
         cl.available_locales(Path(CASE_ROOT), case_key, conn),
         publish_at, close_at, digest),
    ).fetchone()
    case_id = row[0]

    for s in steps:
        conn.execute(
            "INSERT INTO app.case_step (case_id, step_key, dimension, points)"
            " VALUES (%s, %s, %s::app.dimension, %s)"
            " ON CONFLICT (case_id, step_key) DO UPDATE"
            "   SET dimension = EXCLUDED.dimension, points = EXCLUDED.points",
            (case_id, s["id"], s["dimension"], s["points"]),
        )
    for r in rules or []:
        conn.execute(
            "INSERT INTO app.case_target (case_id, unit_id, mode, subtree)"
            " VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING",
            (case_id, r.unit_id, r.mode, r.subtree),
        )
    return {"case_id": case_id, "steps": len(steps),
            "locales": cl.available_locales(Path(CASE_ROOT), case_key, conn)}


# ---------------------------------------------------------------------------
# When the correct answers are shown
# ---------------------------------------------------------------------------

class RevealRule(BaseModel):
    min_answers: int = Field(ge=1, le=100000)
    min_share: float = Field(gt=0, le=1)


# ---------------------------------------------------------------------------
# Platform settings
# ---------------------------------------------------------------------------

# Every setting the panel may switch, with the type its value must have.
SETTINGS = {
    "twin_accuracy_public": bool,
    # What the campus shows to someone who has not signed in (public_campus.py).
    **{key: bool for key in public_campus.SWITCHES},
    "limits_enabled": bool,
    "session_case_limit": int,
    "session_minutes": int,
    "cooldown_hours": int,
    "weekly_case_limit": int,
    "hint_experiment": bool,
    "code_requests_per_ip": int,
    "fast_finish_percent": int,
}

# The range each number may take in the panel.
BOUNDS = {**limits.BOUNDS, "code_requests_per_ip": (1, 1000), "fast_finish_percent": (0, 90)}


@router.get("/settings")
def get_settings(admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> dict:
    stored = dict(conn.execute("SELECT key, value FROM app.platform_setting").fetchall())
    stored.setdefault(integrity.FAST_SETTING, integrity.FAST_DEFAULT)
    for key, default in public_campus.SWITCHES.items():
        stored.setdefault(key, default)
    return {key: stored.get(key) for key in SETTINGS}


class SettingValue(BaseModel):
    value: bool | int | float | str


@router.put("/settings/{key}")
def put_setting(key: str, body: SettingValue, admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    kind = SETTINGS.get(key)
    if kind is None:
        raise HTTPException(404, "unknown setting")
    if type(body.value) is not kind:
        raise HTTPException(400, f"{key} takes a {kind.__name__}")
    low, high = BOUNDS.get(key, (None, None))
    if low is not None and not low <= body.value <= high:
        raise HTTPException(400, f"{key} must be between {low} and {high}")
    conn.execute(
        "INSERT INTO app.platform_setting (key, value, updated_at) VALUES (%s, %s, now())"
        " ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
        (key, Json(body.value)))
    log(conn, admin, "setting", "app.platform_setting", key, None, {"value": body.value})
    conn.commit()
    if key in public_campus.SWITCHES:
        # Visitors see the change with their next request.
        public_campus.forget()
    return {key: body.value}


@router.get("/visitors")
def visitor_view(admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> dict:
    """What the campus shows to someone who has not signed in, and how many
    people on the ranking agreed to be seen there."""
    state = public_campus.read_switches(conn)
    on_board, seen_outside = conn.execute(
        "SELECT count(*) FILTER (WHERE board_opt_in), count(*) FILTER (WHERE board_public)"
        " FROM app.person WHERE status = 'active' AND NOT staff").fetchone()
    return {"switches": state, "shown": public_campus.shown(state),
            "board_people": on_board, "board_public_people": seen_outside}

@router.get("/reveal")
def reveal_state(admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> dict:
    """The opening rule, and where each registered case stands against it."""
    rule = conn.execute(
        "SELECT min_answers, min_share FROM app.reveal_rule WHERE id = 1").fetchone()
    rows = conn.execute(
        "SELECT cr.case_key, cr.title_tr, cv.reason, cv.opened_at,"
        "       app.reveal_progress(cr.id)"
        " FROM app.case_registry cr LEFT JOIN app.case_reveal cv ON cv.case_id = cr.id"
        " ORDER BY cr.case_key").fetchall()
    titles = _titles(conn, [r[0] for r in rows], admin.locale)
    return {
        "rule": {"min_answers": rule[0], "min_share": float(rule[1])},
        "cases": [
            {"key": r[0], "title": titles.get(r[0], r[1]),
             "open": r[2] is not None and r[2] != "held",
             "reason": r[2],
             "opened_at": r[3], "finished": r[4]["finished"], "reach": r[4]["reach"],
             "share": float(r[4]["share"]) if r[4]["share"] is not None else None}
            for r in rows
        ],
    }


@router.put("/reveal/rule")
def set_reveal_rule(body: RevealRule, admin: Admin = Depends(current_admin),
                    conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    before = conn.execute(
        "SELECT min_answers, min_share FROM app.reveal_rule WHERE id = 1").fetchone()
    conn.execute(
        "UPDATE app.reveal_rule SET min_answers = %s, min_share = %s, updated_at = now()"
        " WHERE id = 1", (body.min_answers, body.min_share))
    log(conn, admin, "reveal_rule", "app.reveal_rule", "1",
        {"min_answers": before[0], "min_share": float(before[1])}, body.model_dump())
    conn.commit()
    return body.model_dump()


class RevealSwitch(BaseModel):
    # True opens the answers, False keeps them closed, None hands the case back
    # to the opening rule.
    open: bool | None


@router.post("/cases/{case_key}/reveal")
def switch_reveal(case_key: str, body: RevealSwitch,
                  admin: Admin = Depends(current_admin),
                  conn: psycopg.Connection = Depends(db)) -> dict:
    """Open a case's correct answers by hand, keep them closed, or let the rule decide.

    A case kept closed stays closed whatever the automatic conditions say,
    until it is opened here or handed back to the rule.
    """
    require_write(admin)
    case = conn.execute("SELECT id FROM app.case_registry WHERE case_key = %s",
                        (case_key,)).fetchone()
    if case is None:
        raise HTTPException(404, "unknown case")
    if body.open is None:
        conn.execute("DELETE FROM app.case_reveal WHERE case_id = %s", (case[0],))
        opened = conn.execute("SELECT app.reveal_open(%s)", (case[0],)).fetchone()[0]
    else:
        conn.execute(
            "INSERT INTO app.case_reveal (case_id, reason, opened_by, opened_at)"
            " SELECT %s, %s, au.id, now() FROM app.admin_user au"
            " WHERE au.person_id = %s AND au.revoked_at IS NULL"
            " ON CONFLICT (case_id) DO UPDATE SET reason = EXCLUDED.reason,"
            "   opened_by = EXCLUDED.opened_by, opened_at = EXCLUDED.opened_at",
            (case[0], "manual" if body.open else "held", admin.person_id))
        opened = body.open
    reason = conn.execute("SELECT reason FROM app.case_reveal WHERE case_id = %s",
                          (case[0],)).fetchone()
    log(conn, admin, "reveal", "app.case_reveal", case_key, None, {"open": body.open})
    conn.commit()
    return {"key": case_key, "open": bool(opened), "reason": reason[0] if reason else None}


# ---------------------------------------------------------------------------
# Review queue: non-blocking
# ---------------------------------------------------------------------------

@router.get("/review")
def review_queue(state: str = "open",
                 admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> list[dict]:
    rows = conn.execute(
        "SELECT ri.id, ri.reason::text, ri.detail, ri.opened_at,"
        "       pp.full_name, u.name_tr AS unit, p.role::text, p.status::text,"
        "       ri.attempt_id, p.id"
        " FROM app.review_item ri"
        " JOIN app.person p ON p.id = ri.person_id"
        " LEFT JOIN identity.person_profile pp ON pp.person_id = p.id"
        " LEFT JOIN app.unit u ON u.id = p.unit_id"
        " WHERE ri.state = %s::app.review_state"
        " ORDER BY ri.opened_at",
        (state,),
    ).fetchall()
    names = english_names(conn, admin.locale)
    titles = dict(conn.execute("SELECT case_key, title_tr FROM app.case_registry").fetchall())
    titles.update(_titles(conn, list(titles), admin.locale))
    return [
        {"id": r[0], "reason": r[1], "detail": None if r[1] == "fast_finish" else r[2],
         "opened_at": r[3], "name": r[4], "unit": names.get(r[5], r[5]), "role": r[6],
         "person_status": r[7], "attempt_id": r[8], "person_id": r[9],
         "fast": _fast_detail(r[2], titles) if r[1] == "fast_finish" else None}
        for r in rows
    ]


def _fast_detail(detail: str | None, titles: dict) -> dict | None:
    """A quick finish as the review list shows it: which case, how fast, how
    many steps were right."""
    try:
        found = json.loads(detail or "")
    except ValueError:
        return None
    return {**found, "title": titles.get(found.get("case"), found.get("case"))}


class Resolution(BaseModel):
    action: str = Field(pattern="^(resolve|dismiss|close_account|void)$")
    note: str | None = Field(default=None, max_length=500)
    unit_id: int | None = None


@router.post("/review/{item_id}")
def resolve_review(item_id: int, body: Resolution,
                   admin: Admin = Depends(current_admin),
                   conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    # Setting the attempt aside holds the attempt before the items about it, as
    # it does from a person's record, so the item is not held here first.
    row = conn.execute(
        "SELECT person_id, reason::text, attempt_id FROM app.review_item"
        " WHERE id = %s AND state = 'open'" + ("" if body.action == "void" else " FOR UPDATE"),
        (item_id,)
    ).fetchone()
    if row is None:
        raise HTTPException(404, "no open item with that id")
    person_id, reason, attempt_id = row
    if person_id == admin.person_id:
        raise HTTPException(403, say(admin.locale,
                                     "Seninle ilgili bir kaydı başka bir yönetici sonuçlandırmalı.",
                                     "An item about you must be settled by another administrator."))
    if body.action == "void":
        # Setting the attempt aside settles the item with the same reason.
        if attempt_id is None:
            raise HTTPException(400, say(admin.locale, "Bu kayıt bir vaka denemesiyle ilgili değil.",
                                         "This item is not about an attempt at a case."))
        out = _void(conn, admin, attempt_id, body.note)
        conn.commit()
        return {"resolved": True, **out}

    if body.unit_id is not None:
        conn.execute(
            "UPDATE app.person SET unit_id = %s, unit_changed_at = now()"
            " WHERE id = %s AND EXISTS (SELECT 1 FROM app.unit u"
            "   WHERE u.id = %s AND u.is_selectable AND u.valid_to IS NULL)",
            (body.unit_id, person_id, body.unit_id),
        )
    if body.action == "close_account":
        # The only destructive outcome, and it keeps the pseudonymous record so
        # past reporting does not change under anyone. Like a suspension, it is
        # for a full administrator and never applies to an administrator.
        if admin.admin_role not in FULL_ROLES:
            raise HTTPException(403, say(admin.locale,
                                         "Hesap kapatmak tam yetkili yöneticilere açık.",
                                         "Only full administrators can close an account."))
        if conn.execute("SELECT 1 FROM app.admin_user WHERE person_id = %s"
                        " AND revoked_at IS NULL", (person_id,)).fetchone() is not None:
            raise HTTPException(403, say(admin.locale, "Yöneticilerin hesabı kapatılamaz.",
                                         "An administrator's account cannot be closed."))
        conn.execute("UPDATE app.person SET status = 'closed' WHERE id = %s", (person_id,))

    conn.execute(
        "UPDATE app.review_item SET state = %s::app.review_state, resolved_at = now(),"
        "  note = %s, resolved_by = (SELECT id FROM app.admin_user"
        "     WHERE person_id = %s AND revoked_at IS NULL)"
        " WHERE id = %s",
        ("dismissed" if body.action == "dismiss" else "resolved",
         body.note, admin.person_id, item_id),
    )
    log(conn, admin, body.action, "app.review_item", str(item_id), {"reason": reason}, None)
    conn.commit()
    return {"resolved": True}


# ---------------------------------------------------------------------------
# People: profile approvals and suspensions
# ---------------------------------------------------------------------------

# Turkish letters to their plain counterparts, so a search for "sule" finds
# "Şule" and "ISIK" finds "Işık" whatever the database collation.
_FOLD_SQL = "lower(translate({}, 'ÇĞİIÖŞÜçğıöşü', 'cgiiosucgiosu'))"


@router.get("/me")
def admin_me(admin: Admin = Depends(current_admin),
             conn: psycopg.Connection = Depends(db)) -> dict:
    """What this administrator may do, so the panel offers only that."""
    chief = staff.is_super(conn, admin.person_id)
    return {"admin_role": admin.admin_role, "person_id": admin.person_id,
            "is_super": chief, "can_manage_roles": chief,
            "can_write": admin.admin_role in WRITE_ROLES,
            "can_suspend": admin.admin_role in FULL_ROLES,
            "can_manage_access": admin.admin_role in FULL_ROLES,
            "can_manage_people": admin.admin_role in FULL_ROLES,
            "can_send_mail": admin.admin_role in FULL_ROLES,
            "can_see_sign_ins": admin.admin_role in FULL_ROLES,
            "can_see_visits": admin.admin_role in FULL_ROLES,
            "can_see_solves": admin.admin_role in FULL_ROLES}


def _profile_shown(conn: psycopg.Connection, values: dict | None,
                   locale: str = "tr") -> dict | None:
    """A profile as the reviewer reads it: labels rather than codes."""
    if values is None:
        return None
    names = profiles.unit_names(conn, values.get("unit_id"), locale)
    title = values.get("title")
    if title:
        row = conn.execute("SELECT label_tr, label_en FROM app.academic_title WHERE code = %s",
                           (title,)).fetchone()
        title = (row[1] if locale == "en" else row[0]) if row else title
    extra = values.get("extra_units")
    return {"given_name": values.get("given_name"), "family_name": values.get("family_name"),
            "title": title, "username": values.get("username"),
            "faculty": names["faculty"], "department": names["department"],
            "role": values.get("role"), "bio": values.get("bio"),
            # None for a change sent before the extra units were part of it.
            "extra_units": (None if extra is None else
                            profiles.described_units(conn, extra, locale))}


@router.get("/profile-changes")
def profile_changes(state: str = "pending", admin: Admin = Depends(current_admin),
                    conn: psycopg.Connection = Depends(db)) -> dict:
    """Profile changes waiting for a decision, oldest first, or the latest
    decisions. A waiting change comes with the approved profile it would
    replace, the fields that differ and what the automatic checks noticed. A
    full administrator also sees the person's address, to tell whether the
    name and title fit the account."""
    if state not in ("pending", "decided"):
        raise HTTPException(400, "state is pending or decided")
    where = ("c.state = 'pending' ORDER BY c.submitted_at" if state == "pending"
             else "c.state IN ('approved', 'rejected') ORDER BY c.decided_at DESC LIMIT 50")
    rows = conn.execute(
        "SELECT c.id, c.person_id, c.first, c.fields, c.warnings, c.submitted_at,"
        "       c.state::text, c.decided_at, c.reason,"
        "       c.given_name, c.family_name, c.title, c.username::text, c.unit_id,"
        "       c.role::text, c.bio,"
        "       p.status::text, p.created_at,"
        "       (SELECT count(*) FROM identity.profile_change r"
        "         WHERE r.person_id = c.person_id AND r.state = 'rejected'),"
        "       dpp.full_name, e.email_enc, c.extra_units"
        " FROM identity.profile_change c"
        " JOIN app.person p ON p.id = c.person_id"
        " LEFT JOIN identity.person_email e ON e.person_id = c.person_id"
        " LEFT JOIN app.admin_user au ON au.id = c.decided_by"
        " LEFT JOIN identity.person_profile dpp ON dpp.person_id = au.person_id"
        " WHERE " + where
    ).fetchall()
    items = []
    addresses = admin.admin_role in FULL_ROLES
    for r in rows:
        after = dict(zip(profiles.COLUMNS, r[9:16]))
        after["extra_units"] = sorted(r[21]) if r[21] is not None else None
        before = None
        if r[6] == "pending" and not r[2]:
            before = profiles.current(conn, r[1])["values"]
        items.append({
            "id": r[0], "person_id": r[1], "first": r[2], "fields": r[3],
            "warnings": r[4], "submitted_at": r[5], "state": r[6], "decided_at": r[7],
            "reason": r[8], "decided_by": r[19], "own": r[1] == admin.person_id,
            "person": {"status": r[16], "since": r[17], "rejected_before": r[18]},
            "before": _profile_shown(conn, before, admin.locale),
            "after": _profile_shown(conn, after, admin.locale),
            **({"email": _address(r[20])} if addresses else {}),
        })
    waiting = conn.execute(
        "SELECT count(*) FROM identity.profile_change WHERE state = 'pending'").fetchone()[0]
    return {"items": items, "waiting": waiting}


class ProfileDecision(BaseModel):
    action: Literal["approve", "reject"]
    # Shown to the person, so it is required for a rejection.
    reason: str | None = Field(default=None, max_length=500)


@router.post("/profile-changes/{change_id}")
def decide_profile_change(change_id: int, body: ProfileDecision,
                          admin: Admin = Depends(current_admin),
                          conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    try:
        if body.action == "approve":
            done = profiles.approve(conn, change_id, admin.person_id)
            changed = profiles.differs(done["before"], done["after"])
            log(conn, admin, "approve_profile", "identity.profile_change", str(change_id),
                {"first": done["first"]}, {"state": "approved", "fields": changed})
        else:
            reason = " ".join((body.reason or "").split())
            if len(reason) < 5:
                raise HTTPException(400, say(
                    admin.locale, "Reddetme gerekçesini yaz. Kişi bu gerekçeyi görecek.",
                    "Write the reason for turning it down. The person will see it."))
            done = profiles.reject(conn, change_id, admin.person_id, reason)
            log(conn, admin, "reject_profile", "identity.profile_change", str(change_id),
                {"first": done["first"]}, {"state": "rejected", "reason": reason})
    except profiles.ChangeError as exc:
        conn.rollback()
        raise HTTPException(exc.status, exc.text(admin.locale))
    conn.commit()
    return {"decided": True, "state": "approved" if body.action == "approve" else "rejected"}


_PEOPLE_FROM = """
FROM app.person p
LEFT JOIN identity.person_profile pp ON pp.person_id = p.id
LEFT JOIN identity.person_email e ON e.person_id = p.id
LEFT JOIN app.suspension s ON s.person_id = p.id AND s.lifted_at IS NULL
"""

_PEOPLE_SQL = """
SELECT p.id, pp.full_name, pp.username::text, p.role::text, p.unit_id, p.status::text,
       pp.approved_at IS NOT NULL,
       EXISTS (SELECT 1 FROM app.admin_user au
                WHERE au.person_id = p.id AND au.revoked_at IS NULL),
       EXISTS (SELECT 1 FROM identity.profile_change c
                WHERE c.person_id = p.id AND c.state = 'pending'),
       s.starts_at, s.ends_at, s.reason, s.note, p.avatar,
       pp.given_name, pp.family_name, pp.title, pp.bio, e.email_enc, p.staff,
       p.bulk_mail_opt_out
""" + _PEOPLE_FROM


def _title_labels(conn: psycopg.Connection, locale: str = "tr") -> dict[str, str]:
    column = "label_en" if locale == "en" else "label_tr"
    return dict(conn.execute(f"SELECT code, {column} FROM app.academic_title").fetchall())


def _address(blob) -> str | None:
    """A person's address, unwrapped for a full administrator. None when there
    is none to read, as for a closed account whose address has been deleted."""
    if blob is None:
        return None
    try:
        return mailer.decrypt_email(bytes(blob))
    except Exception:
        return None


def _person_row(conn: psycopg.Connection, r, locale: str = "tr",
                titles: dict | None = None, addresses: bool = False) -> dict:
    """What the people list shows: enough to tell people apart, to act and to
    correct a profile, nothing about when or how they use the platform. The
    address is shown to full administrators only."""
    names = profiles.unit_names(conn, r[4], locale)
    title = None if r[3] == "student" else r[16]
    if titles is None:
        titles = _title_labels(conn, locale)
    row = {
        "person_id": r[0], "name": r[1], "username": r[2], "role": r[3],
        "faculty": names["faculty"], "department": names["department"],
        "status": r[5], "approved": r[6], "admin": r[7], "waiting": r[8],
        "suspension": ({"starts_at": r[9], "ends_at": r[10], "reason": r[11], "note": r[12]}
                       if r[9] is not None else None),
        "avatar": r[13],
        "given_name": r[14], "family_name": r[15], "unit_id": r[4], "bio": r[17],
        "title": title, "title_label": titles.get(title) if title else None,
        # Administrators, editors and case authors solve test runs only.
        "staff": r[19],
        # Whether the person turned off the e-mails sent from the panel.
        "mail_off": r[20],
    }
    if addresses:
        row["email"] = _address(r[18])
    return row


def _rows(conn: psycopg.Connection, admin: Admin, rows) -> list[dict]:
    titles = _title_labels(conn, admin.locale)
    # The units a person named beside their own, shown and never counted.
    extra = profiles.extra_units(conn, [r[0] for r in rows], admin.locale)
    return [{**_person_row(conn, r, admin.locale, titles, admin.admin_role in FULL_ROLES),
             "extra_units": extra.get(r[0], [])}
            for r in rows]


# What the list can be narrowed to, as conditions over _PEOPLE_FROM.
_PEOPLE_STATES = {
    "approved": "pp.approved_at IS NOT NULL",
    "unapproved": "pp.username IS NOT NULL AND pp.approved_at IS NULL",
    "incomplete": "pp.username IS NULL",
    "waiting": ("EXISTS (SELECT 1 FROM identity.profile_change c"
                " WHERE c.person_id = p.id AND c.state = 'pending')"),
    "suspended": "s.id IS NOT NULL",
}
_PEOPLE_ROLES = ("student", "academic", "admin_staff")


def _people_filter(q: str, role: str, title: str, state: str, unit: int,
                   open_only: bool) -> tuple[str, dict]:
    """The search and the filters of the people list as a condition over
    _PEOPLE_FROM, with its parameters."""
    if role and role not in _PEOPLE_ROLES:
        raise HTTPException(400, "role is student, academic or admin_staff")
    if state and state not in _PEOPLE_STATES:
        raise HTTPException(400, "state is " + ", ".join(_PEOPLE_STATES))
    where, params = [], {}
    if "@" in q:
        where.append("e.email_hash = %(hash)s")
        params["hash"] = email_hash(q)
    elif q:
        params["q"] = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        where.append("(" + _FOLD_SQL.format("pp.username::text") + " LIKE "
                     + _FOLD_SQL.format("%(q)s") + " || '%%' OR "
                     + _FOLD_SQL.format("pp.full_name") + " LIKE '%%' || "
                     + _FOLD_SQL.format("%(q)s") + " || '%%')")
    if role:
        where.append("p.role = %(role)s::app.person_role")
        params["role"] = role
    if title == "none":
        where.append("p.role <> 'student' AND pp.title IS NULL")
    elif title:
        where.append("p.role <> 'student' AND pp.title = %(title)s")
        params["title"] = title
    if state:
        where.append(_PEOPLE_STATES[state])
    if unit:
        # A unit stands for itself and every unit under it.
        where.append("EXISTS (SELECT 1 FROM app.unit pu JOIN app.unit cu ON cu.id = %(unit)s"
                     " WHERE pu.id = p.unit_id AND pu.path <@ cu.path)")
        params["unit"] = unit
    if open_only:
        where.append("p.status = 'active'")
    return (" WHERE " + " AND ".join(where)) if where else "", params


@router.get("/people")
def people_list(q: str = "", role: str = "", title: str = "", state: str = "",
                unit: int = 0, open_only: bool = False,
                offset: int = 0, limit: int = 25, admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """Everyone with an account, the newest first, a page at a time.

    A search finds a person by e-mail address, username or name. An address is
    matched whole through its keyed hash, since addresses are stored
    encrypted. A username is matched from its start and a name anywhere in it,
    with or without Turkish letters, and the results come in the order of the
    names. The filters narrow the list by role, by title ("none" for staff
    without one), by the state of the profile and by unit, a unit with the
    units under it. With open_only the list holds the accounts in use only,
    neither closed nor suspended, as the e-mail form does.
    """
    conn.execute("SELECT app.lift_expired_suspensions()")
    conn.commit()
    q = " ".join(q.split())
    clause, params = _people_filter(q, role, title, state, unit, open_only)
    total = conn.execute("SELECT count(*)" + _PEOPLE_FROM + clause, params).fetchone()[0]
    order = (" ORDER BY pp.full_name NULLS LAST, p.id" if q
             else " ORDER BY p.created_at DESC, p.id DESC")
    page = {"limit": max(1, min(limit, 100)), "offset": max(0, offset)}
    rows = conn.execute(_PEOPLE_SQL + clause + order + " LIMIT %(limit)s OFFSET %(offset)s",
                        {**params, **page}).fetchall()
    return {"items": _rows(conn, admin, rows), "total": total, **page}


@router.get("/people/{person_id}")
def person_detail(person_id: int, admin: Admin = Depends(current_admin),
                  conn: psycopg.Connection = Depends(db)) -> dict:
    """One person with their suspensions and recent profile changes."""
    conn.execute("SELECT app.lift_expired_suspensions()")
    conn.commit()
    row = conn.execute(_PEOPLE_SQL + " WHERE p.id = %s", (person_id,)).fetchone()
    if row is None:
        raise HTTPException(404, "no such person")
    history = conn.execute(
        "SELECT s.starts_at, s.ends_at, s.reason, s.note, s.lifted_at, s.lift_note,"
        "       cp.full_name, lp.full_name"
        " FROM app.suspension s"
        " LEFT JOIN app.admin_user ca ON ca.id = s.created_by"
        " LEFT JOIN identity.person_profile cp ON cp.person_id = ca.person_id"
        " LEFT JOIN app.admin_user la ON la.id = s.lifted_by"
        " LEFT JOIN identity.person_profile lp ON lp.person_id = la.person_id"
        " WHERE s.person_id = %s ORDER BY s.starts_at DESC",
        (person_id,),
    ).fetchall()
    changes = conn.execute(
        "SELECT c.id, c.state::text, c.first, c.fields, c.submitted_at, c.decided_at,"
        "       c.reason, c.by_admin, dp.full_name"
        " FROM identity.profile_change c"
        " LEFT JOIN app.admin_user au ON au.id = c.decided_by"
        " LEFT JOIN identity.person_profile dp ON dp.person_id = au.person_id"
        " WHERE c.person_id = %s ORDER BY c.submitted_at DESC, c.id DESC LIMIT 10",
        (person_id,),
    ).fetchall()
    # Attempts an administrator set aside are decisions about the person, so
    # they are listed here; the attempts themselves are not.
    voids = conn.execute(
        "SELECT cr.case_key, cr.title_tr, v.voided_at, v.reason, round(v.points::numeric, 1),"
        "       jsonb_array_length(v.results), pp.full_name"
        " FROM app.attempt_void v JOIN app.attempt a ON a.id = v.attempt_id"
        " JOIN app.case_registry cr ON cr.id = a.case_id"
        " LEFT JOIN app.admin_user au ON au.id = v.voided_by"
        " LEFT JOIN identity.person_profile pp ON pp.person_id = au.person_id"
        " WHERE a.person_id = %s ORDER BY v.voided_at DESC",
        (person_id,),
    ).fetchall()
    void_titles = _titles(conn, [v[0] for v in voids], admin.locale)
    return {
        "voids": [
            {"case_key": v[0], "title": void_titles.get(v[0], v[1]), "at": v[2],
             "reason": v[3], "points": float(v[4]), "steps": v[5], "by": v[6]}
            for v in voids],
        **_rows(conn, admin, [row])[0],
        "suspensions": [
            {"starts_at": h[0], "ends_at": h[1], "reason": h[2], "note": h[3],
             "lifted_at": h[4], "lift_note": h[5], "by": h[6], "lifted_by": h[7]}
            for h in history],
        "changes": [
            {"id": c[0], "state": c[1], "first": c[2], "fields": c[3],
             "submitted_at": c[4], "decided_at": c[5], "reason": c[6],
             "by_admin": c[7], "by": c[8] if c[7] else None}
            for c in changes],
    }


@router.get("/suspensions")
def suspension_list(admin: Admin = Depends(current_admin),
                    conn: psycopg.Connection = Depends(db)) -> list[dict]:
    """Every suspension in force, the one ending soonest first."""
    conn.execute("SELECT app.lift_expired_suspensions()")
    conn.commit()
    rows = conn.execute(
        _PEOPLE_SQL + " WHERE s.id IS NOT NULL ORDER BY s.ends_at NULLS LAST, s.starts_at"
    ).fetchall()
    return _rows(conn, admin, rows)


class SuspensionIn(BaseModel):
    # 1, 7 or 30 days; none means until an administrator lifts it.
    days: int | None = None
    reason: str = Field(min_length=5, max_length=500)
    note: str | None = Field(default=None, max_length=1000)


@router.post("/people/{person_id}/suspend")
def suspend_person(person_id: int, body: SuspensionIn,
                   admin: Admin = Depends(current_admin),
                   conn: psycopg.Connection = Depends(db)) -> dict:
    """Suspend an account. Sessions end at once, the reason is shown to the
    person when they next sign in, and the data stays as it is."""
    if admin.admin_role not in FULL_ROLES:
        raise HTTPException(403, say(admin.locale,
                                     "Hesabı askıya almak yalnızca tam yetkili yöneticilere açık.",
                                     "Only full administrators can suspend an account."))
    if body.days is not None and body.days not in suspensions.DURATIONS:
        raise HTTPException(400, say(admin.locale,
                                     "Süre için 1, 7, 30 gün ya da süresiz seçilebilir.",
                                     "The length can be 1, 7 or 30 days, or open-ended."))
    reason = " ".join(body.reason.split())
    if len(reason) < 5:
        raise HTTPException(400, say(admin.locale, "Gerekçe en az beş karakter olmalı.",
                                     "The reason must be at least five characters long."))
    row = conn.execute("SELECT status::text FROM app.person WHERE id = %s FOR UPDATE",
                       (person_id,)).fetchone()
    if row is None:
        raise HTTPException(404, "no such person")
    is_admin = conn.execute(
        "SELECT 1 FROM app.admin_user WHERE person_id = %s AND revoked_at IS NULL",
        (person_id,)).fetchone()
    if is_admin is not None:
        raise HTTPException(403, say(admin.locale, "Yöneticiler askıya alınamaz.",
                                     "Administrators cannot be suspended."))
    if row[0] == "closed":
        raise HTTPException(409, say(admin.locale, "Bu hesap kapatılmış.",
                                     "This account is closed."))
    if suspensions.in_force(conn, person_id) is not None:
        raise HTTPException(409, say(admin.locale, "Bu hesap zaten askıda.",
                                     "This account is already suspended."))
    admin_user_id = conn.execute(
        "SELECT id FROM app.admin_user WHERE person_id = %s AND revoked_at IS NULL",
        (admin.person_id,)).fetchone()[0]
    done = suspensions.suspend(conn, person_id, body.days, reason,
                               (body.note or "").strip() or None, admin_user_id)
    log(conn, admin, "suspend", "app.person", str(person_id), {"status": row[0]},
        {"status": "suspended", "days": body.days, "reason": reason})
    conn.commit()
    return {"suspended": True, "until": done["ends_at"]}


class LiftIn(BaseModel):
    note: str | None = Field(default=None, max_length=500)


@router.post("/people/{person_id}/lift")
def lift_suspension(person_id: int, body: LiftIn, admin: Admin = Depends(current_admin),
                    conn: psycopg.Connection = Depends(db)) -> dict:
    if admin.admin_role not in FULL_ROLES:
        raise HTTPException(403, say(admin.locale,
                                     "Askıdan çıkarma yalnızca tam yetkili yöneticilere açık.",
                                     "Only full administrators can lift a suspension."))
    not_suspended = say(admin.locale, "Bu hesap askıda değil.", "This account is not suspended.")
    # A suspension whose time is already up ended on its own and is recorded so.
    if suspensions.in_force(conn, person_id) is None:
        conn.commit()
        raise HTTPException(409, not_suspended)
    admin_user_id = conn.execute(
        "SELECT id FROM app.admin_user WHERE person_id = %s AND revoked_at IS NULL",
        (admin.person_id,)).fetchone()[0]
    if not suspensions.lift(conn, person_id, admin_user_id, (body.note or "").strip() or None):
        raise HTTPException(409, not_suspended)
    log(conn, admin, "lift_suspension", "app.person", str(person_id), {"status": "suspended"},
        {"status": "active", "note": (body.note or "").strip() or None})
    conn.commit()
    return {"lifted": True}


# ---------------------------------------------------------------------------
# Correcting a profile
# ---------------------------------------------------------------------------

@router.get("/profile-options")
def profile_options(admin: Admin = Depends(current_admin),
                    conn: psycopg.Connection = Depends(db)) -> dict:
    """The titles and units a profile can hold, for the list's filters and for
    correcting a profile, named in the language on screen."""
    titles = conn.execute(
        "SELECT code, label_tr, label_en, is_active FROM app.academic_title"
        " ORDER BY ordinal").fetchall()
    names = english_names(conn, admin.locale)
    return {
        "titles": [{"code": t[0], "label": t[2] if admin.locale == "en" else t[1],
                    "active": t[3]} for t in titles],
        "units": renamed_choices(conn.execute("SELECT app.unit_choices()").fetchone()[0], names),
        "bio_max": profile_check.BIO_MAX,
        "extra_max": profiles.EXTRA_MAX,
    }


class Correction(BaseModel):
    given_name: str = Field(max_length=200)
    family_name: str = Field(max_length=200)
    username: str = Field(max_length=100)
    unit_id: int
    role: Literal["student", "academic", "admin_staff"]
    # A code from app.academic_title. A student has none.
    title: str | None = Field(default=None, max_length=40)
    bio: str | None = Field(default=None, max_length=400)
    # The units named beside the main one; left out, they stay as they are.
    extra_unit_ids: list[int] | None = Field(default=None, max_length=10)
    # Shown to the person on their profile screen.
    reason: str = Field(max_length=500)


@router.put("/people/{person_id}/profile")
def correct_profile(person_id: int, body: Correction, admin: Admin = Depends(current_admin),
                    conn: psycopg.Connection = Depends(db)) -> dict:
    """Correct what a person declared about themselves, for instance a title or
    a role chosen wrongly, or something approved by mistake.

    The correction is in use at once and counts as approved. A change the
    person was waiting on is closed. The reason is shown to the person on their
    profile screen and the correction is written to the audit log. Nobody
    corrects their own profile here: their change goes through approval like
    anyone else's.
    """
    if admin.admin_role not in FULL_ROLES:
        raise HTTPException(403, say(admin.locale,
                                     "Profil düzeltmek yalnızca tam yetkili yöneticilere açık.",
                                     "Only full administrators can correct a profile."))
    if person_id == admin.person_id:
        raise HTTPException(403, say(admin.locale,
                                     "Kendi profilini profil ekranından değiştir. Değişikliğine"
                                     " başka bir yönetici karar verir.",
                                     "Change your own profile on the profile screen. Another"
                                     " administrator decides on it."))
    reason = " ".join(body.reason.split())
    if len(reason) < 5:
        raise HTTPException(400, say(admin.locale,
                                     "Düzeltmenin gerekçesini yaz. Kişi bu gerekçeyi görecek.",
                                     "Write the reason for the correction. The person will see it."))
    status = conn.execute("SELECT status::text FROM app.person WHERE id = %s",
                          (person_id,)).fetchone()
    if status is None:
        raise HTTPException(404, "no such person")
    if status[0] == "closed":
        raise HTTPException(409, say(admin.locale, "Bu hesap kapatılmış.",
                                     "This account is closed."))
    profiles.lock(conn, person_id)
    now = profiles.current(conn, person_id)
    was = now["values"]
    if was["username"] is None:
        raise HTTPException(409, say(admin.locale, "Bu kişi profilini henüz doldurmamış.",
                                     "This person has not filled in their profile yet."))

    given = profile_check.clean(body.given_name)
    family = profile_check.clean(body.family_name)
    username = body.username.strip().lower()
    bio = profile_check.clean(body.bio) or None
    blocks, _ = profile_check.check_profile(given, family, username, bio)
    # What is kept as it was was accepted before.
    sent = {"given_name": given, "family_name": family, "username": username, "bio": bio}
    blocks = [b for b in blocks if not profiles.same_value(b.field, was.get(b.field),
                                                           sent.get(b.field))]
    if blocks:
        # The panel words each reason in the language on screen and falls back
        # to the message.
        first = blocks[0]
        raise HTTPException(400, {
            "code": "profile_blocked", "field": first.field, "reason": first.code,
            "message": profile_check.MESSAGES_TR.get(first.code, "Bu alan kabul edilmedi.")})
    free = conn.execute("SELECT app.username_available(%s, %s)",
                        (person_id, username)).fetchone()[0]
    if not free:
        raise HTTPException(409, say(admin.locale, "Bu kullanıcı adı başka birinde.",
                                     "Someone else has this username."))

    role = body.role
    title = None if role == "student" else (body.title or None)
    if title == "idari" and role != "admin_staff":
        raise HTTPException(400, say(admin.locale,
                                     "İdari Personel unvanı yalnızca idari personel için seçilir.",
                                     "The Administrative Staff title goes with administrative"
                                     " staff only."))
    if title is not None and title != was["title"]:
        known = conn.execute("SELECT 1 FROM app.academic_title WHERE code = %s AND is_active",
                             (title,)).fetchone()
        if known is None:
            raise HTTPException(400, say(admin.locale, "Bu unvan seçilemiyor.",
                                         "This title cannot be chosen."))
    if body.unit_id != was["unit_id"]:
        unit_ok = conn.execute(
            "SELECT 1 FROM app.unit WHERE id = %s AND is_selectable AND valid_to IS NULL",
            (body.unit_id,)).fetchone()
        if unit_ok is None:
            raise HTTPException(400, say(admin.locale, "Bu birim seçilemiyor.",
                                         "This unit cannot be chosen."))

    if body.extra_unit_ids is None:
        extra = was["extra_units"]
    else:
        extra = list(dict.fromkeys(body.extra_unit_ids))
        if len(extra) > profiles.EXTRA_MAX:
            raise HTTPException(400, say(admin.locale,
                                         f"En çok {profiles.EXTRA_MAX} ek birim eklenebilir.",
                                         f"At most {profiles.EXTRA_MAX} extra units can be added."))
        if body.unit_id in extra:
            raise HTTPException(400, say(admin.locale,
                                         "Birincil birim ek birim olarak eklenmez.",
                                         "The main unit is not added as an extra unit."))
        open_ = {r[0] for r in conn.execute(
            "SELECT id FROM app.unit WHERE id = ANY(%s::bigint[]) AND is_selectable"
            " AND valid_to IS NULL", (extra,)).fetchall()}
        if any(u not in open_ and u not in was["extra_units"] for u in extra):
            raise HTTPException(400, say(admin.locale, "Bu birim seçilemiyor.",
                                         "This unit cannot be chosen."))

    values = {"given_name": given, "family_name": family, "title": title,
              "username": username, "unit_id": body.unit_id, "role": role, "bio": bio,
              "extra_units": sorted(extra)}
    changed = profiles.differs(was, values)
    if not changed:
        raise HTTPException(400, say(admin.locale, "Değişen bir bilgi yok.",
                                     "Nothing has changed."))
    closed = profiles.correct(conn, person_id, values, changed, reason, admin.person_id)
    log(conn, admin, "correct_profile", "identity.person_profile", str(person_id),
        {"approved": now["approved"], "waiting_closed": closed},
        {"fields": changed, "reason": reason})
    conn.commit()
    # Visitors may see the person on the ranking.
    public_campus.forget("board")
    row = conn.execute(_PEOPLE_SQL + " WHERE p.id = %s", (person_id,)).fetchone()
    return {"corrected": changed, "waiting_closed": closed, "person": _rows(conn, admin, [row])[0]}


# ---------------------------------------------------------------------------
# Attempts set aside
# ---------------------------------------------------------------------------

class VoidIn(BaseModel):
    case_key: str = Field(min_length=1, max_length=80)
    # Shown to the person on the case.
    reason: str = Field(min_length=5, max_length=500)


class RestoreIn(BaseModel):
    case_key: str = Field(min_length=1, max_length=80)
    note: str | None = Field(default=None, max_length=500)


def _may_judge(conn: psycopg.Connection, admin: Admin, person_id: int) -> None:
    """Setting an attempt aside is for a full administrator, and never about
    their own attempts."""
    if admin.admin_role not in FULL_ROLES:
        raise HTTPException(403, say(admin.locale,
                                     "Bir denemeyi geçersiz saymak tam yetkili yöneticilere açık.",
                                     "Only full administrators can set an attempt aside."))
    if person_id == admin.person_id:
        raise HTTPException(403, say(admin.locale,
                                     "Kendi denemeni başka bir yönetici geçersiz sayabilir.",
                                     "Another administrator has to decide about your own attempt."))
    row = conn.execute("SELECT staff FROM app.person WHERE id = %s", (person_id,)).fetchone()
    if row is not None and row[0]:
        raise HTTPException(409, say(admin.locale,
                                     "Yöneticilerin, editörlerin ve vaka yazarlarının çözümleri"
                                     " test çözümüdür, zaten hiçbir yerde sayılmaz.",
                                     "Administrators', editors' and case authors' solves are"
                                     " test runs and count nowhere anyway."))


def _void(conn: psycopg.Connection, admin: Admin, attempt_id: int, reason: str | None) -> dict:
    reason = " ".join((reason or "").split())
    if len(reason) < 5:
        raise HTTPException(400, say(admin.locale, "Gerekçe en az beş karakter olmalı.",
                                     "The reason must be at least five characters long."))
    person_id = conn.execute("SELECT person_id FROM app.attempt WHERE id = %s",
                             (attempt_id,)).fetchone()
    if person_id is None:
        raise HTTPException(404, "no such attempt")
    _may_judge(conn, admin, person_id[0])
    try:
        out = integrity.void(conn, attempt_id, admin_user_id(conn, admin), reason)
    except integrity.AlreadyVoided:
        raise HTTPException(409, say(admin.locale, "Bu deneme zaten geçersiz sayılmış.",
                                     "This attempt has already been set aside."))
    case_key = conn.execute(
        "SELECT cr.case_key FROM app.attempt a JOIN app.case_registry cr ON cr.id = a.case_id"
        " WHERE a.id = %s", (attempt_id,)).fetchone()[0]
    log(conn, admin, "void_attempt", "app.attempt", str(attempt_id), None,
        {"person_id": out["person_id"], "case": case_key, "points": out["points"],
         "steps": out["steps"], "reason": reason})
    return {"points": out["points"], "steps": out["steps"], "case_key": case_key}


def _attempt_of(conn: psycopg.Connection, admin: Admin, person_id: int, case_key: str) -> int:
    row = conn.execute(
        "SELECT a.id FROM app.attempt a JOIN app.case_registry cr ON cr.id = a.case_id"
        " WHERE a.person_id = %s AND cr.case_key = %s", (person_id, case_key)).fetchone()
    if row is None:
        raise HTTPException(404, say(admin.locale, "Bu kişinin bu vakada bir denemesi yok.",
                                     "This person has no attempt at this case."))
    return row[0]


@router.get("/people/{person_id}/attempts")
def person_attempts(person_id: int, admin: Admin = Depends(current_admin),
                    conn: psycopg.Connection = Depends(db)) -> dict:
    """The person's attempts that can be set aside, so the administrator picks
    the attempt itself and not a case from the bank: every case the person has
    answered a step of and that is not set aside already, the latest first.

    Only what tells one attempt from another is given: the case, when the
    attempt ended (or began, if it never ended) and whether it waits on the
    review list. How long it took, how it went and what it earned stay out,
    since administrators do not look through a person's use of the platform.
    """
    _may_judge(conn, admin, person_id)
    rows = conn.execute(
        "SELECT cr.case_key, cr.title_tr, a.locale::text, a.started_at, a.finished_at,"
        "       EXISTS (SELECT 1 FROM app.review_item ri"
        "                WHERE ri.attempt_id = a.id AND ri.state = 'open')"
        " FROM app.attempt a JOIN app.case_registry cr ON cr.id = a.case_id"
        " WHERE a.person_id = %s"
        "   AND EXISTS (SELECT 1 FROM app.step_result sr WHERE sr.attempt_id = a.id)"
        "   AND NOT EXISTS (SELECT 1 FROM app.attempt_void v WHERE v.attempt_id = a.id)"
        " ORDER BY coalesce(a.finished_at, a.started_at) DESC, a.id DESC",
        (person_id,)).fetchall()
    titles = _titles(conn, [r[0] for r in rows], admin.locale)
    return {"attempts": [
        {"case_key": r[0], "title": titles.get(r[0], r[1]), "locale": r[2],
         "started_at": r[3], "finished_at": r[4], "flagged": r[5]}
        for r in rows]}


@router.post("/people/{person_id}/void")
def void_attempt(person_id: int, body: VoidIn, admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> dict:
    """Set a person's attempt at a case aside: its points and its effect on the
    twin are taken back, the case cannot be solved again, and the reason is
    shown to the person on the case."""
    _may_judge(conn, admin, person_id)
    out = _void(conn, admin, _attempt_of(conn, admin, person_id, body.case_key), body.reason)
    conn.commit()
    return {"voided": True, **out}


@router.post("/people/{person_id}/restore")
def restore_attempt(person_id: int, body: RestoreIn, admin: Admin = Depends(current_admin),
                    conn: psycopg.Connection = Depends(db)) -> dict:
    """Undo setting an attempt aside: it counts again as it did."""
    _may_judge(conn, admin, person_id)
    attempt_id = _attempt_of(conn, admin, person_id, body.case_key)
    try:
        out = integrity.restore(conn, attempt_id)
    except integrity.NotVoided:
        raise HTTPException(409, say(admin.locale, "Bu deneme geçersiz sayılmamış.",
                                     "This attempt has not been set aside."))
    log(conn, admin, "restore_attempt", "app.attempt", str(attempt_id), None,
        {"person_id": person_id, "case": body.case_key, "points": out["points"],
         "note": (body.note or "").strip() or None})
    conn.commit()
    return {"restored": True, "points": out["points"], "steps": out["steps"]}


# ---------------------------------------------------------------------------
# Drafts waiting for an administrator
# ---------------------------------------------------------------------------

@router.get("/drafts")
def drafts_to_publish(admin: Admin = Depends(current_admin),
                      conn: psycopg.Connection = Depends(db)) -> dict:
    """Approved drafts, which an administrator publishes, and how many are
    still in review. Reviewing is the authors' work and happens in the editor,
    so an administrator who is not an author still sees what is waiting."""
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(
            "SELECT id, case_key, version, title, type, steps, author_name, reviewer_name,"
            "       updated_at, origin, base_version, locale::text"
            " FROM app.v_case_draft_list WHERE state = 'approved' ORDER BY updated_at")
        approved = cur.fetchall()
    for d in approved:
        d["updated_at"] = d["updated_at"].isoformat()
    waiting = conn.execute(
        "SELECT count(*) FROM app.case_draft WHERE state = 'in_review'").fetchone()[0]
    return {"approved": approved, "in_review": waiting}


# ---------------------------------------------------------------------------
# Problem reports about cases
# ---------------------------------------------------------------------------

@router.get("/reports")
def case_reports(state: str = "open", admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> dict:
    """Reports grouped by case, the case with the most open reports first.

    The person behind a report is named only if they chose so when sending it,
    or later; otherwise the role is all that is shown. For a named report the
    panel also learns whether the writer may be given the Contribution medal.
    """
    if state not in ("open", "closed", "all"):
        raise HTTPException(400, "state is open, closed or all")
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(
            "SELECT r.id, cr.case_key, cr.title_tr AS title, cr.locales::text[] AS locales,"
            "       r.step_key, r.variant_key,"
            "       r.case_version, r.kind::text, r.body, r.role_snap::text AS role,"
            "       r.state::text, r.created_at, r.closed_at, r.close_note,"
            # The language the case was solved in, while the attempt is kept.
            "       a.locale::text AS locale, r.show_name,"
            # The writer, only when they chose to be named.
            "       CASE WHEN r.show_name THEN pp.full_name END AS reporter_name,"
            "       CASE WHEN r.show_name THEN pp.username::text END AS reporter_username,"
            "       CASE WHEN r.show_name THEN EXISTS ("
            "         SELECT 1 FROM app.person_award pa JOIN app.award aw ON aw.id = pa.award_id"
            "         WHERE aw.code = %(medal)s AND pa.person_id = r.person_id) END AS medal_held,"
            "       CASE WHEN r.show_name THEN NOT p.staff AND p.status <> 'closed' END"
            "         AS medal_possible"
            " FROM app.case_report r JOIN app.case_registry cr ON cr.id = r.case_id"
            " JOIN app.person p ON p.id = r.person_id"
            " LEFT JOIN identity.person_profile pp ON pp.person_id = r.person_id AND r.show_name"
            " LEFT JOIN app.attempt a ON a.id = r.attempt_id"
            " WHERE %(state)s = 'all' OR (%(state)s = 'open') = (r.state = 'open')"
            " ORDER BY r.created_at DESC",
            {"state": state, "medal": REPORT_MEDAL})
        rows = cur.fetchall()
    titles = _titles(conn, [r["case_key"] for r in rows], admin.locale)
    cases: dict[str, dict] = {}
    for r in rows:
        group = cases.setdefault(r["case_key"], {
            "case_key": r["case_key"], "title": titles.get(r["case_key"], r["title"]),
            "locales": r["locales"], "open": 0, "reports": []})
        group["open"] += r["state"] == "open"
        r["created_at"] = r["created_at"].isoformat()
        r["closed_at"] = r["closed_at"].isoformat() if r["closed_at"] else None
        name, username = r.pop("reporter_name"), r.pop("reporter_username")
        r["reporter"] = {"name": name, "username": username} if r["show_name"] else None
        held, possible = r.pop("medal_held"), r.pop("medal_possible")
        r["medal"] = {"held": held, "possible": possible} if r["show_name"] else None
        group["reports"].append({k: v for k, v in r.items()
                                 if k not in ("case_key", "title", "locales")})
    for group in cases.values():
        steps = _step_order(conn, group["case_key"])
        for r in group["reports"]:
            r["step_index"] = steps.index(r["step_key"]) + 1 if r["step_key"] in steps else None
    ordered = sorted(cases.values(), key=lambda g: (-g["open"], g["title"] or ""))
    total = conn.execute("SELECT count(*) FROM app.case_report WHERE state = 'open'").fetchone()[0]
    medal = _report_medal(conn)
    return {"cases": ordered, "open_total": total,
            "medal": {"active": bool(medal and medal[1]),
                      "name": (medal[3] if admin.locale == "en" and medal[3] else medal[2])
                      if medal else None}}


# The medal that thanks a person for a report that led to a correction.
REPORT_MEDAL = awards.REPORT_MEDAL["code"]


def _report_medal(conn: psycopg.Connection):
    """The Contribution medal as (id, active, name_tr, name_en), if it is given by hand."""
    return conn.execute(
        "SELECT id, active, name_tr, name_en FROM app.award"
        " WHERE code = %s AND rule->>'kind' = 'manual'", (REPORT_MEDAL,)).fetchone()


def _step_order(conn: psycopg.Connection, case_key: str) -> list[str]:
    try:
        return [s["id"] for s in cl.load_case(Path(CASE_ROOT), case_key, "tr", conn).body["steps"]]
    except cl.CaseNotFound:
        return []


class ReportClose(BaseModel):
    action: str = Field(pattern="^(fixed|dismissed|reopen)$")
    # Shown to the person who wrote the report.
    note: str | None = Field(default=None, max_length=500)
    # Give the writer the Contribution medal; only with a fix, one report at a time.
    medal: bool = False


def _close_reports(conn: psycopg.Connection, admin: Admin, where: str, args: tuple,
                   body: ReportClose) -> int:
    if body.action == "reopen":
        n = conn.execute(
            "UPDATE app.case_report SET state = 'open', closed_at = NULL, closed_by = NULL,"
            " close_note = NULL WHERE " + where + " AND state <> 'open'", args).rowcount
    else:
        # A fix is tied to the version that was live when the report closed.
        n = conn.execute(
            "UPDATE app.case_report SET state = %s::app.report_state, closed_at = now(),"
            " close_note = %s, closed_by = (SELECT id FROM app.admin_user"
            "   WHERE person_id = %s AND revoked_at IS NULL),"
            " fixed_in_draft = CASE WHEN %s = 'fixed' THEN (SELECT d.id FROM app.case_draft d"
            "   JOIN app.case_registry cr ON cr.case_key = d.case_key"
            "   WHERE cr.id = case_report.case_id AND d.state = 'published'"
            # With a version in each language, the one the report was sent from.
            "   ORDER BY d.locale = (SELECT a.locale FROM app.attempt a"
            "                         WHERE a.id = case_report.attempt_id) DESC NULLS LAST,"
            "            d.locale = 'tr' DESC LIMIT 1) END"
            " WHERE " + where + " AND state = 'open'",
            (body.action, (body.note or "").strip() or None, admin.person_id, body.action,
             *args)).rowcount
    return n


@router.post("/reports/{report_id}")
def close_report(report_id: int, body: ReportClose, admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> dict:
    """Close a report, or open it again; a fix may thank its writer with the medal.

    The medal goes only to a writer who chose to be named on the report, since
    its list of holders names them; it is given once to a person, and never to
    an administrator, editor or case author.
    """
    require_write(admin)
    medal = None
    if body.medal:
        if body.action != "fixed":
            raise HTTPException(400, say(admin.locale,
                                         "Madalya yalnızca düzeltilen bir bildirim için verilir.",
                                         "The medal is given only for a report that was fixed."))
        medal = _report_medal(conn)
        if medal is None or not medal[1]:
            raise HTTPException(409, say(admin.locale, "Katkı madalyası kapalı.",
                                         "The Contribution medal is switched off."))
        writer = conn.execute(
            "SELECT r.person_id, r.show_name, p.staff FROM app.case_report r"
            " JOIN app.person p ON p.id = r.person_id"
            " WHERE r.id = %s AND p.status <> 'closed'", (report_id,)).fetchone()
        if writer is None or not writer[1]:
            raise HTTPException(409, say(admin.locale,
                                         "Madalya yalnızca adını paylaşan bir bildirene verilebilir.",
                                         "The medal can be given only to a writer who shared their"
                                         " name."))
        if writer[2]:
            raise HTTPException(409, say(admin.locale,
                                         "Yöneticiler, editörler ve vaka yazarları işaret ya da"
                                         " madalya almaz.",
                                         "Administrators, editors and case authors do not receive"
                                         " marks or medals."))
    n = _close_reports(conn, admin, "id = %s", (report_id,), body)
    if n == 0:
        raise HTTPException(404, "no report in a state that allows this")
    log(conn, admin, "report_" + body.action, "app.case_report", str(report_id), None,
        {"note": body.note})
    given = None
    if medal is not None:
        added = conn.execute(
            "INSERT INTO app.person_award (person_id, award_id, granted_by)"
            " VALUES (%s, %s, %s) ON CONFLICT DO NOTHING RETURNING earned_at",
            (writer[0], medal[0], admin_user_id(conn, admin))).fetchone()
        given = "given" if added else "held"
        if added:
            log(conn, admin, "award_grant", "app.person_award", f"{medal[0]}:{writer[0]}", None,
                {"award": REPORT_MEDAL, "person_id": writer[0], "report": report_id})
    conn.commit()
    return {"changed": n, "medal": given}


@router.post("/cases/{case_key}/reports/close")
def close_case_reports(case_key: str, body: ReportClose,
                       admin: Admin = Depends(current_admin),
                       conn: psycopg.Connection = Depends(db)) -> dict:
    """Close every open report of a case at once, typically after a fix."""
    require_write(admin)
    if body.action == "reopen":
        raise HTTPException(400, "reports are reopened one at a time")
    n = _close_reports(
        conn, admin,
        "case_id = (SELECT id FROM app.case_registry WHERE case_key = %s)", (case_key,), body)
    log(conn, admin, "reports_" + body.action, "app.case_report", case_key, None,
        {"note": body.note, "count": n})
    conn.commit()
    return {"changed": n}


# ---------------------------------------------------------------------------
# The twin's loop: suggestions, campus focus, the hint experiment
# ---------------------------------------------------------------------------

# An area counts as overconfident when stated confidence runs this far above
# the share of fully right answers. Only statements above 50% count: 50% is the
# lowest level on offer and stands for "I don't know", so the answers given
# with it cannot show overconfidence.
OVERCONFIDENT_GAP = 0.08
# Fewer live cases than this in an area is too few to keep people supplied.
FEW_CASES = 5


@router.get("/interventions")
def interventions(admin: Admin = Depends(current_admin),
                  conn: psycopg.Connection = Depends(db)) -> dict:
    """What the campus twin suggests doing next, as data for the panel's cards.

    Every figure follows the campus rule: an area enters only when at least the
    threshold number of people stand behind it.
    """
    k = conn.execute("SELECT app.competence_threshold()").fetchone()[0]
    ability = conn.execute(
        "SELECT ts.dimension::text, avg(ts.theta)::float8,"
        "       count(*) FILTER (WHERE ts.attempts > 0)"
        " FROM app.twin_state ts JOIN app.person p ON p.id = ts.person_id"
        "  AND p.status = 'active' AND NOT p.staff"
        " GROUP BY 1").fetchall()
    confidence = conn.execute(
        "SELECT sr.dimension::text, count(DISTINCT a.person_id),"
        "       avg(sr.confidence_c)::float8, avg((sr.outcome_x >= %s)::int)::float8"
        " FROM app.step_result sr JOIN app.attempt a ON a.id = sr.attempt_id"
        " JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
        " WHERE sr.confidence_c > 0.5 GROUP BY 1",
        (scoring.SUCCESS_THRESHOLD,)).fetchall()
    supply = dict(conn.execute(
        "SELECT cs.dimension::text, count(DISTINCT cr.id) FROM app.case_registry cr"
        " JOIN app.case_step cs ON cs.case_id = cr.id"
        " WHERE cr.status = 'live' GROUP BY 1").fetchall())
    waiting = dict(conn.execute(
        "SELECT rd.dimension::text, count(*) FROM app.review_due rd"
        " JOIN app.person p ON p.id = rd.person_id AND NOT p.staff"
        " WHERE rd.due_at <= now() GROUP BY 1").fetchall())

    cards = []
    known = [(d, theta, n) for d, theta, n in ability if n >= k]
    if known:
        d, theta, n = min(known, key=lambda r: r[1])
        cards.append({"kind": "weakest", "dimension": d, "chance": scoring.predict(theta, 0.0),
                      "people": n})
    for d, people, mean_conf, hit in confidence:
        if people >= k and mean_conf - hit > OVERCONFIDENT_GAP:
            cards.append({"kind": "overconfident", "dimension": d, "people": people,
                          "confidence": mean_conf, "hit_rate": hit})
    for d in service.DIMENSIONS:
        if waiting.get(d, 0) >= k:
            cards.append({"kind": "review_wave", "dimension": d, "people": waiting[d]})
    for d in service.DIMENSIONS:
        if supply.get(d, 0) < FEW_CASES:
            cards.append({"kind": "few_cases", "dimension": d, "cases": supply.get(d, 0)})
    return {"cards": cards, "focus": service.campus_focus(conn), "threshold": k,
            "cases": {d: supply.get(d, 0) for d in service.DIMENSIONS}}


class FocusIn(BaseModel):
    dimension: str | None = None
    days: int = Field(default=7, ge=1, le=60)


@router.put("/focus")
def set_focus(body: FocusIn, admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> dict:
    """Bring one area forward in everyone's next case for a number of days, or
    stop doing so. A person who is already strong in the area is not pushed."""
    require_write(admin)
    if body.dimension is not None and body.dimension not in service.DIMENSIONS:
        raise HTTPException(400, "unknown dimension")
    value = None
    if body.dimension is not None:
        until = conn.execute("SELECT now() + make_interval(days => %s)",
                             (body.days,)).fetchone()[0]
        value = {"dimension": body.dimension, "until": until.isoformat()}
    conn.execute(
        "INSERT INTO app.platform_setting (key, value, updated_at) VALUES ('campus_focus', %s, now())"
        " ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
        (Json(value),))
    log(conn, admin, "campus_focus", "app.platform_setting", "campus_focus", None, value)
    conn.commit()
    return {"focus": value}


# People per arm before the difference is reported with an interval.
EXPERIMENT_MIN_PEOPLE = 20


@router.get("/hint-experiment")
def hint_experiment(admin: Admin = Depends(current_admin),
                    conn: psycopg.Connection = Depends(db)) -> dict:
    """Whether tips before hard steps help.

    A coin decides, for every eligible step, whether its tip is shown, so each
    person meets both conditions. How much better than expected a step went is
    the result minus the sealed prediction. For every person with steps in both
    conditions the mean of the tipped steps minus the mean of the others is
    taken, and the effect is the mean of these differences over people, with
    its 95% interval. Comparing a person with themselves keeps out what a tip
    does to the twin afterwards, which falls on both conditions alike.
    """
    rows = conn.execute(
        "SELECT he.arm, a.person_id, avg(sr.outcome_x - he.p_sealed)::float8,"
        "       avg((sr.outcome_x >= %s)::int)::float8, count(*)"
        " FROM app.hint_exposure he"
        " JOIN app.attempt a ON a.id = he.attempt_id"
        " JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
        " JOIN app.step_result sr ON sr.attempt_id = he.attempt_id"
        "  AND sr.case_step_id = he.case_step_id"
        " GROUP BY he.arm, a.person_id", (scoring.SUCCESS_THRESHOLD,)).fetchall()
    arms: dict[str, dict] = {}
    by_person: dict[int, dict[str, float]] = {}
    for arm, person, residual, hit, steps in rows:
        a = arms.setdefault(arm, {"people": 0, "steps": 0, "residuals": [], "hits": []})
        a["people"] += 1
        a["steps"] += steps
        a["residuals"].append(residual)
        a["hits"].append(hit)
        by_person.setdefault(person, {})[arm] = residual

    def summary(a: dict) -> dict:
        n = len(a["residuals"])
        return {"people": a["people"], "steps": a["steps"],
                "gain": sum(a["residuals"]) / n, "hit_rate": sum(a["hits"]) / n}

    out = {name: summary(a) for name, a in arms.items()}
    pairs = [g["hint"] - g["control"] for g in by_person.values()
             if "hint" in g and "control" in g]
    difference = None
    if len(pairs) >= EXPERIMENT_MIN_PEOPLE:
        diff = sum(pairs) / len(pairs)
        var = sum((d - diff) ** 2 for d in pairs) / (len(pairs) - 1)
        se = (var / len(pairs)) ** 0.5
        difference = {"value": diff, "low": diff - 1.96 * se, "high": diff + 1.96 * se}
    return {"running": bool(_setting_value(conn, "hint_experiment", True)),
            "threshold": float(_setting_value(conn, "hint_threshold", 0.45)),
            "arms": out, "pairs": len(pairs), "difference": difference,
            "min_people": EXPERIMENT_MIN_PEOPLE}


# ---------------------------------------------------------------------------
# Social media accounts
# ---------------------------------------------------------------------------

@router.get("/social")
def get_social(admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """The university's and the centre's accounts, the tags under a shared
    post and the sentences of its text, as the share cards use them, with the
    platform's own sentences beside them."""
    return social.read(conn)


class SocialIn(BaseModel):
    # {"sdu": {"x": "@...", "instagram": "@..."}, "yazem": {...}}
    accounts: dict[str, dict[str, str | None]] = Field(default_factory=dict, max_length=4)
    # {"tr": "#... #...", "en": "#... #..."}
    hashtags: dict[str, str | None] = Field(default_factory=dict, max_length=4)
    # {"linkedin": "#...", "x": "#...", "instagram": "#...", "facebook": "#..."}
    platform_tags: dict[str, str | None] = Field(default_factory=dict, max_length=6)
    # {"tr": {"level": "...", ...}, "en": {...}}
    texts: dict[str, dict[str, str | None]] = Field(default_factory=dict, max_length=4)


@router.put("/social")
def put_social(body: SocialIn, admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """Set the accounts, the tags and the sentences of the text. A share card
    made after this says what they say."""
    require_write(admin)
    sent = body.model_dump()
    values = [v for acc in sent["accounts"].values() for v in acc.values()]
    values += list(sent["hashtags"].values()) + list(sent["platform_tags"].values())
    values += [v for lang in sent["texts"].values() for v in lang.values()]
    if any(len(v or "") > 400 for v in values) or any(
            len(lang) > 12 for lang in sent["texts"].values()):
        raise HTTPException(400, "too long")
    try:
        value = social.clean(sent)
    except social.Refused as exc:
        raise HTTPException(400, {"code": "social_refused", "field": exc.field,
                                  "message": exc.text(admin.locale)})
    before = social.read(conn)
    social.write(conn, value)
    log(conn, admin, "social_accounts", "app.platform_setting", social.KEY,
        {k: before[k] for k in ("accounts", "hashtags", "platform_tags", "texts")}, value)
    conn.commit()
    return social.read(conn)


def _setting_value(conn: psycopg.Connection, key: str, default):
    row = conn.execute("SELECT value FROM app.platform_setting WHERE key = %s", (key,)).fetchone()
    return default if row is None else row[0]


# ---------------------------------------------------------------------------
# Units — retire, never delete
# ---------------------------------------------------------------------------

@router.get("/units/tree")
def unit_tree(include_closed: bool = False,
              admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> list[dict]:
    """Every unit, with how many people are in it and where the map counts
    them: a building, a district, or nowhere. A unit under a faculty that is
    counted in the faculty's place says so."""
    rows = conn.execute(
        "SELECT u.id, u.code, u.name_tr, u.kind::text, u.path::text, u.parent_id,"
        "       u.is_selectable, u.valid_to,"
        "       (SELECT count(*) FROM app.person p"
        "         WHERE p.unit_id = u.id AND p.status = 'active') AS people,"
        "       u.name_en, l.id, l.map_no, l.name_tr, l.campus::text, l.district_name,"
        "       (SELECT pl.location_id FROM app.unit_location pl"
        "         WHERE pl.unit_id = u.parent_id AND pl.is_primary) AS parent_place,"
        "       (SELECT count(*) FROM app.person_extra_unit x JOIN app.person xp"
        "            ON xp.id = x.person_id AND xp.status = 'active'"
        "         WHERE x.unit_id = u.id) AS extra"
        " FROM app.unit u"
        " LEFT JOIN app.unit_location ul ON ul.unit_id = u.id AND ul.is_primary"
        " LEFT JOIN app.location l ON l.id = ul.location_id"
        " WHERE (%s OR u.valid_to IS NULL)"
        " ORDER BY u.path",
        (include_closed,),
    ).fetchall()
    places = english_names(conn, admin.locale, "location")

    def place(r) -> dict | None:
        if r[10] is None:
            return None
        same = r[15] is not None and r[15] == r[10]
        if r[13] == "district":
            return {"kind": "district", "district": r[14], "location_id": r[10],
                    "same_as_parent": same}
        return {"kind": "building", "location_id": r[10], "map_no": r[11],
                "name": places.get(r[12], r[12]), "same_as_parent": same}

    return [
        {"id": r[0], "code": r[1],
         "name": r[9] if admin.locale == "en" and r[9] else r[2],
         "name_tr": r[2], "name_en": r[9], "kind": r[3], "path": r[4],
         "parent_id": r[5], "selectable": r[6], "closed": r[7] is not None,
         "people": r[8], "depth": r[4].count("."), "place": place(r),
         # People who named it as an extra unit; never counted in it.
         "extra_people": r[16]}
        for r in rows
    ]


# The kinds a unit added in the panel can be; the university is the root.
UNIT_KINDS = ("faculty", "institute", "school", "vocational_school", "directorate",
              "center", "department")
# The districts the campus map draws in a row of its own (CampusPlan.jsx).
DISTRICTS = ("Eğirdir", "Keçiborlu", "Yalvaç")
# A label in the unit's path: small letters, digits, - and _.
UNIT_CODE = re.compile(r"[a-z][a-z0-9_-]{1,29}")


class UnitInput(BaseModel):
    code: str = Field(max_length=30)
    name_tr: str = Field(max_length=200)
    # Shown in the English interface; the Turkish name stands in without it.
    name_en: str | None = Field(default=None, max_length=200)
    kind: str
    parent_id: int
    # Where the unit is counted on the campus map: a building, or one of the
    # districts the map draws in its own row. Without either, a unit under a
    # faculty is counted in the faculty's building and a unit under the
    # university stays off the map.
    location_id: int | None = None
    district: str | None = Field(default=None, max_length=40)


class UnitEdit(BaseModel):
    name_tr: str = Field(max_length=200)
    name_en: str | None = Field(default=None, max_length=200)
    # The university keeps its kind; any other unit may change it.
    kind: str | None = None
    # Where the map counts the unit: "keep" leaves it, "none" takes it off the
    # map, "parent" counts it where the unit above is (for a unit under a
    # faculty), "b:<id>" in a building and "d:<district>" in a district.
    place: str = Field(default="keep", max_length=60)


class BulkUnit(BaseModel):
    name_tr: str = Field(max_length=200)
    name_en: str | None = Field(default=None, max_length=200)
    kind: str | None = None
    code: str | None = Field(default=None, max_length=30)


class BulkUnits(BaseModel):
    parent_id: int
    items: list[BulkUnit] = Field(min_length=1, max_length=100)
    # As for UnitEdit, for every unit added: "parent" is the default under a
    # faculty, "none" under the university.
    place: str = Field(default="default", max_length=60)


def _tidy_name(text: str | None) -> str | None:
    return " ".join((text or "").split()) or None


def _place_of(conn: psycopg.Connection, loc: str, place: str, depth: int,
              parent_id: int | None) -> tuple[str, int | None, str | None]:
    """A place as the panel sends it, checked: ("keep", None, None),
    ("none", None, None), ("parent", location or None, None),
    ("building", id, None) or ("district", None, name). `depth` is the depth of
    the unit the place is for."""
    if place in ("keep", "none"):
        return place, None, None
    if place == "parent":
        if depth < 2:
            raise HTTPException(400, say(loc, "Üst birimle aynı yer yalnızca bir fakültenin"
                                              " altındaki birimler için seçilir.",
                                         "The place of the unit above is for units under a"
                                         " faculty only."))
        return "parent", _place_now(conn, parent_id), None
    if place.startswith("b:") and place[2:].isdigit():
        building = int(place[2:])
        if conn.execute("SELECT 1 FROM app.location WHERE id = %s AND campus <> 'district'",
                        (building,)).fetchone() is None:
            raise HTTPException(400, say(loc, "Seçilen bina bulunamadı.",
                                         "The chosen building was not found."))
        return "building", building, None
    if place.startswith("d:"):
        district = place[2:]
        if district not in DISTRICTS:
            raise HTTPException(400, say(loc, "Haritada bu ilçe yok.",
                                         "The map has no such district."))
        return "district", None, district
    raise HTTPException(400, say(loc, "Birimin yeri anlaşılamadı.",
                                 "The unit's place was not understood."))


def _district_location(conn: psycopg.Connection, district: str, name_tr: str,
                       name_en: str | None) -> int:
    """The district's place in the map's own row, made for the first unit
    there."""
    found = conn.execute(
        "SELECT id FROM app.location WHERE campus = 'district' AND district_name = %s",
        (district,)).fetchone()
    if found:
        return found[0]
    return conn.execute(
        "INSERT INTO app.location (name_tr, name_en, campus, district_name)"
        " VALUES (%s, %s, 'district', %s) RETURNING id",
        (name_tr, name_en, district)).fetchone()[0]


def _set_place(conn: psycopg.Connection, unit_id: int, location_id: int | None) -> None:
    """Count the unit in this place, or nowhere. The place it was counted in
    stays linked to it without counting it, as the other buildings a unit runs
    are, so that seeding the reference data again does not bring it back."""
    conn.execute(
        "UPDATE app.unit_location SET is_primary = false"
        " WHERE unit_id = %s AND is_primary AND location_id IS DISTINCT FROM %s",
        (unit_id, location_id))
    if location_id is not None:
        conn.execute(
            "INSERT INTO app.unit_location (unit_id, location_id, is_primary)"
            " VALUES (%s, %s, true)"
            " ON CONFLICT (unit_id, location_id) DO UPDATE SET is_primary = true",
            (unit_id, location_id))


def _place_now(conn: psycopg.Connection, unit_id: int) -> int | None:
    found = conn.execute(
        "SELECT location_id FROM app.unit_location WHERE unit_id = %s AND is_primary",
        (unit_id,)).fetchone()
    return found[0] if found else None


def _check_names(conn: psycopg.Connection, loc: str, parent_id: int | None, name_tr: str,
                 unit_id: int | None = None) -> None:
    if len(name_tr) < 3:
        raise HTTPException(400, say(loc, "Birimin Türkçe adı yazılmalıdır.",
                                     "The unit's Turkish name is needed."))
    if parent_id is not None and conn.execute(
            "SELECT 1 FROM app.unit WHERE parent_id = %s AND valid_to IS NULL"
            " AND lower(name_tr) = lower(%s) AND id IS DISTINCT FROM %s",
            (parent_id, name_tr, unit_id)).fetchone():
        raise HTTPException(409, say(loc, "Aynı üst birimin altında bu adla açık bir birim var.",
                                     "An open unit with this name is already under the same unit."))


def _check_kind(loc: str, kind: str | None) -> None:
    if kind not in UNIT_KINDS:
        raise HTTPException(400, say(loc, "Birim türü tanınmadı.",
                                     "The kind of unit was not recognised."))


def _check_code(conn: psycopg.Connection, loc: str, code: str) -> None:
    if not UNIT_CODE.fullmatch(code):
        raise HTTPException(400, say(
            loc, "Kısa kod küçük bir harfle başlamalı, yalnızca küçük harf, rakam, - ve _ "
                 "içermeli ve 2 ile 30 karakter arasında olmalıdır.",
            "The short code must begin with a small letter, hold only small letters, "
            "digits, - and _, and be 2 to 30 characters long."))
    if conn.execute("SELECT 1 FROM app.unit WHERE code = %s", (code,)).fetchone():
        raise HTTPException(409, say(loc, "Bu kısa kodu başka bir birim kullanıyor.",
                                     "Another unit already uses this short code."))


def _open_parent(conn: psycopg.Connection, loc: str, parent_id: int) -> str:
    """The path of the unit a new one goes under, which must be open and have
    room under it."""
    parent = conn.execute(
        "SELECT path::text FROM app.unit WHERE id = %s AND valid_to IS NULL",
        (parent_id,),
    ).fetchone()
    if parent is None:
        raise HTTPException(400, say(loc, "Üst birim bulunamadı ya da kapatılmış.",
                                     "The unit above was not found, or it is closed."))
    if parent[0].count(".") >= 2:
        # Depth is capped because anything deeper never clears the reporting
        # threshold.
        raise HTTPException(400, say(
            loc, "Ağaçta seçilebilir iki düzey vardır, bu birimin altına birim eklenmez.",
            "The tree has two selectable levels, so no unit goes under this one."))
    return parent[0]


def _insert_unit(conn: psycopg.Connection, parent_path: str, parent_id: int, code: str,
                 name_tr: str, name_en: str | None, kind: str,
                 place: tuple[str, int | None, str | None]) -> tuple[int, int | None]:
    """Add one unit under an open one, which from then on is chosen through
    the units under it. Returns the unit and the place it is counted in."""
    unit_id = conn.execute(
        "INSERT INTO app.unit (code, name_tr, name_en, kind, path, parent_id, is_selectable)"
        " VALUES (%s, %s, %s, %s::app.unit_kind, (%s || '.' || %s)::ltree, %s, true)"
        " RETURNING id",
        (code, name_tr, name_en, kind, parent_path, code, parent_id),
    ).fetchone()[0]
    conn.execute("UPDATE app.unit SET is_selectable = false WHERE id = %s", (parent_id,))
    what, location_id, district = place
    if what == "district":
        location_id = _district_location(conn, district, name_tr, name_en)
    if what == "none":
        location_id = None
    if location_id is not None:
        _set_place(conn, unit_id, location_id)
    return unit_id, location_id


@router.get("/units/places")
def unit_places(admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """The buildings on the map and the districts in its own row, for the place
    of a new unit."""
    names = english_names(conn, admin.locale, "location")
    rows = conn.execute(
        "SELECT id, map_no, name_tr, campus::text FROM app.location"
        " WHERE campus <> 'district' ORDER BY map_no").fetchall()
    return {"buildings": [{"id": r[0], "map_no": r[1], "name": names.get(r[2], r[2]),
                           "campus": r[3]} for r in rows],
            "districts": list(DISTRICTS)}


@router.post("/units")
def add_unit(body: UnitInput, admin: Admin = Depends(current_admin),
             conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    loc = admin.locale
    code = body.code.strip().lower()
    name_tr = _tidy_name(body.name_tr) or ""
    name_en = _tidy_name(body.name_en)
    if not UNIT_CODE.fullmatch(code):
        _check_code(conn, loc, code)
    if len(name_tr) < 3:
        _check_names(conn, loc, None, name_tr)
    _check_kind(loc, body.kind)
    if body.location_id is not None and body.district is not None:
        raise HTTPException(400, say(loc, "Birim için bir bina ya da bir ilçe seçilir, ikisi birden seçilmez.",
                                     "A unit is given a building or a district, not both."))
    if body.district is not None and body.district not in DISTRICTS:
        raise HTTPException(400, say(loc, "Haritada bu ilçe yok.",
                                     "The map has no such district."))
    parent_path = _open_parent(conn, loc, body.parent_id)
    _check_code(conn, loc, code)
    _check_names(conn, loc, body.parent_id, name_tr)
    depth = parent_path.count(".") + 1
    if body.location_id is not None:
        place = _place_of(conn, loc, f"b:{body.location_id}", depth, body.parent_id)
    elif body.district is not None:
        place = ("district", None, body.district)
    elif depth == 2:
        # A department is counted where its faculty is.
        place = _place_of(conn, loc, "parent", depth, body.parent_id)
    else:
        place = ("none", None, None)

    unit_id, location_id = _insert_unit(conn, parent_path, body.parent_id, code,
                                        name_tr, name_en, body.kind, place)
    log(conn, admin, "add_unit", "app.unit", code, None,
        {**body.model_dump(), "code": code, "name_tr": name_tr, "name_en": name_en,
         "location_id": location_id})
    conn.commit()
    # Visitors see the new unit's name and place at once.
    public_campus.forget()
    return {"unit_id": unit_id, "code": code, "location_id": location_id}


@router.post("/units/bulk")
def add_units(body: BulkUnits, admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> dict:
    """Add a list of units under one unit, all of them or none: a list with a
    problem on any line adds nothing and says what is wrong on each line."""
    require_write(admin)
    loc = admin.locale
    parent_path = _open_parent(conn, loc, body.parent_id)
    depth = parent_path.count(".") + 1
    spec = body.place
    if spec in ("default", "keep"):
        spec = "parent" if depth == 2 else "none"
    place = _place_of(conn, loc, spec, depth, body.parent_id)

    problems: list[dict] = []
    seen_codes: set[str] = set()
    seen_names: set[str] = set()
    ready = []
    for line, item in enumerate(body.items, start=1):
        name_tr = _tidy_name(item.name_tr) or ""
        name_en = _tidy_name(item.name_en)
        kind = item.kind or ("department" if depth == 2 else None)
        code = (item.code or "").strip().lower()

        def problem(field: str, tr: str, en: str) -> None:
            problems.append({"line": line, "field": field, "message": say(loc, tr, en)})

        if len(name_tr) < 3:
            problem("name_tr", "Türkçe ad en az üç harf olmalıdır.",
                    "The Turkish name needs at least three letters.")
        elif name_tr.casefold() in seen_names:
            problem("name_tr", "Bu ad listede iki kez geçmektedir.",
                    "This name is in the list twice.")
        elif conn.execute(
                "SELECT 1 FROM app.unit WHERE parent_id = %s AND valid_to IS NULL"
                " AND lower(name_tr) = lower(%s)", (body.parent_id, name_tr)).fetchone():
            problem("name_tr", "Bu adla açık bir birim zaten var.",
                    "An open unit with this name is already there.")
        if kind not in UNIT_KINDS:
            problem("kind", "Birim türü tanınmadı.", "The kind of unit was not recognised.")
        if not UNIT_CODE.fullmatch(code):
            problem("code", "Kısa kod küçük bir harfle başlamalı ve 2 ile 30 karakter"
                            " arasında olmalıdır.",
                    "The short code must begin with a small letter and be 2 to 30"
                    " characters long.")
        elif code in seen_codes:
            problem("code", "Bu kısa kod listede iki kez geçmektedir.",
                    "This short code is in the list twice.")
        elif conn.execute("SELECT 1 FROM app.unit WHERE code = %s", (code,)).fetchone():
            problem("code", "Bu kısa kodu başka bir birim kullanıyor.",
                    "Another unit already uses this short code.")
        seen_names.add(name_tr.casefold())
        seen_codes.add(code)
        ready.append((code, name_tr, name_en, kind))
    if problems:
        raise HTTPException(400, {
            "code": "unit_list_problems",
            "message": say(loc, "Listedeki bazı satırlarda sorun var, hiçbir birim eklenmedi.",
                           "Some lines of the list have a problem, so no unit was added."),
            "problems": problems})

    added = []
    for code, name_tr, name_en, kind in ready:
        unit_id, location_id = _insert_unit(conn, parent_path, body.parent_id, code,
                                            name_tr, name_en, kind, place)
        added.append({"unit_id": unit_id, "code": code, "name_tr": name_tr,
                      "location_id": location_id})
    log(conn, admin, "add_units", "app.unit", parent_path.rsplit(".", 1)[-1], None,
        {"parent_id": body.parent_id, "place": spec,
         "units": [{"code": a["code"], "name_tr": a["name_tr"]} for a in added]})
    conn.commit()
    public_campus.forget()
    return {"added": added}


@router.put("/units/{unit_id}")
def edit_unit(unit_id: int, body: UnitEdit, admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> dict:
    """Rename a unit, change its kind, or move it on the map. Units under a
    faculty that were counted where the faculty was move with it; the short
    code stays, since the unit's path is made from it."""
    require_write(admin)
    loc = admin.locale
    row = conn.execute(
        "SELECT code, name_tr, name_en, kind::text, path::text, parent_id"
        " FROM app.unit WHERE id = %s", (unit_id,)).fetchone()
    if row is None:
        raise HTTPException(404, say(loc, "Birim bulunamadı.", "The unit was not found."))
    code, old_tr, old_en, old_kind, path, parent_id = row
    depth = path.count(".")
    name_tr = _tidy_name(body.name_tr) or ""
    name_en = _tidy_name(body.name_en)
    kind = body.kind or old_kind
    if depth == 0:
        if kind != old_kind:
            raise HTTPException(400, say(loc, "Üniversitenin türü değiştirilmez.",
                                         "The university's kind does not change."))
    else:
        _check_kind(loc, kind)
    _check_names(conn, loc, parent_id, name_tr, unit_id)
    what, location_id, district = _place_of(conn, loc, body.place, depth, parent_id)

    before_place = _place_now(conn, unit_id)
    after_place = before_place
    followed: list[str] = []
    if what != "keep":
        if what == "district":
            location_id = _district_location(conn, district, name_tr, name_en)
        after_place = None if what == "none" else location_id
    if after_place != before_place:
        _set_place(conn, unit_id, after_place)
        if depth == 1:
            # The units counted in the faculty's place go where it goes.
            for child_id, child_code in conn.execute(
                    "SELECT u.id, u.code FROM app.unit u"
                    " LEFT JOIN app.unit_location ul ON ul.unit_id = u.id AND ul.is_primary"
                    " WHERE u.parent_id = %s AND ul.location_id IS NOT DISTINCT FROM %s"
                    " ORDER BY u.path", (unit_id, before_place)).fetchall():
                _set_place(conn, child_id, after_place)
                followed.append(child_code)
    conn.execute(
        "UPDATE app.unit SET name_tr = %s, name_en = %s, kind = %s::app.unit_kind"
        " WHERE id = %s", (name_tr, name_en, kind, unit_id))
    log(conn, admin, "edit_unit", "app.unit", code,
        {"name_tr": old_tr, "name_en": old_en, "kind": old_kind, "location_id": before_place},
        {"name_tr": name_tr, "name_en": name_en, "kind": kind, "location_id": after_place,
         "followed": followed})
    conn.commit()
    public_campus.forget()
    return {"unit_id": unit_id, "code": code, "name_tr": name_tr, "name_en": name_en,
            "kind": kind, "location_id": after_place, "followed": followed}


@router.post("/units/{unit_id}/close")
def close_unit(unit_id: int, admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """Close a unit for new registrations without touching its history."""
    require_write(admin)
    people = conn.execute(
        "SELECT count(*) FROM app.person WHERE unit_id = %s AND status = 'active'",
        (unit_id,),
    ).fetchone()[0]
    conn.execute(
        "UPDATE app.unit SET valid_to = CURRENT_DATE, is_selectable = false"
        " WHERE id = %s AND valid_to IS NULL", (unit_id,)
    )
    log(conn, admin, "close_unit", "app.unit", str(unit_id), {"active_people": people}, None)
    conn.commit()
    public_campus.forget()
    return {"closed": True, "people_to_move": people}


# ---------------------------------------------------------------------------
# Accepted email domains
# ---------------------------------------------------------------------------

# This table is the entire identity check. A missing row shuts a faculty out of
# the programme; a wrong role hands staff privileges to students. Every guard
# below prevents a failure that is silent from the outside: a person simply
# cannot register and nobody hears about it.

@router.get("/domains")
def list_domains(admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> list[dict]:
    """Every rule, with how many people came in through it.

    The count is what makes a removal safe to judge.
    """
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(
            "SELECT r.domain::text, r.assigns_role::text AS role, r.is_active, r.note,"
            "       (SELECT count(*) FROM identity.person_email e"
            "         WHERE e.domain = r.domain) AS people"
            " FROM app.email_domain_rule r"
            " ORDER BY r.assigns_role, r.domain")
        return cur.fetchall()


class DomainIn(BaseModel):
    # Loose here so that _normalise can explain what is wrong in plain words.
    domain: str = Field(min_length=1, max_length=120)
    role: str = Field(pattern="^(student|academic|admin_staff)$")
    note: str | None = Field(default=None, max_length=200)


# A host name in lower-case ASCII: labels of letters, digits and hyphens, at
# least two of them, ending in a top-level domain of letters.
DOMAIN_SHAPE = re.compile(
    r"^(?=.{4,120}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$")

# Mail services where anybody can open an address. A domain of theirs would let
# everyone in, so none of them is ever accepted.
PUBLIC_MAIL = {
    "gmail.com", "googlemail.com", "hotmail.com", "hotmail.com.tr", "hotmail.co.uk",
    "outlook.com", "outlook.com.tr", "live.com", "msn.com", "windowslive.com",
    "yahoo.com", "yahoo.com.tr", "yahoo.co.uk", "ymail.com", "rocketmail.com",
    "icloud.com", "me.com", "mac.com", "aol.com", "aim.com",
    "yandex.com", "yandex.com.tr", "yandex.ru", "ya.ru", "mail.ru", "inbox.ru", "list.ru",
    "bk.ru", "proton.me", "protonmail.com", "pm.me", "tutanota.com", "tuta.io",
    "gmx.com", "gmx.de", "gmx.net", "gmx.at", "web.de", "t-online.de", "zoho.com",
    "zohomail.com", "mail.com", "fastmail.com", "hushmail.com", "qq.com", "163.com",
    "126.com", "naver.com", "orange.fr", "libero.it", "mynet.com", "superonline.com",
    "ttmail.com", "turk.net", "e-kolay.net", "yopmail.com", "mailinator.com",
    "guerrillamail.com", "10minutemail.com", "temp-mail.org",
}


def _clean(domain: str) -> str:
    """A domain as it is stored: trimmed, lower-case, without a leading @."""
    return domain.strip().lower().lstrip("@")


def _normalise(domain: str, locale: str = "tr") -> str:
    """A domain that may be added, or why not."""
    d = _clean(domain)
    if d.startswith("http"):
        raise HTTPException(400, say(locale, "Web adresi değil, yalnızca alan adını yaz.",
                                     "Enter a domain, not an address."))
    if "@" in d or "/" in d or " " in d:
        raise HTTPException(400, say(locale,
                                     "Alan adı yalnızca nokta ile ayrılmış parçalardan oluşur.",
                                     "A domain is made only of parts separated by dots."))
    if "." not in d:
        raise HTTPException(400, say(locale, "Alan adı en az bir nokta içermeli.",
                                     "A domain must contain at least one dot."))
    if not DOMAIN_SHAPE.match(d):
        raise HTTPException(400, say(
            locale,
            "Alan adı yalnızca küçük harf, rakam, tire ve noktadan oluşur, örneğin"
            " ogr.sdu.edu.tr.",
            "A domain is made only of lowercase letters, digits, hyphens and dots, for"
            " example ogr.sdu.edu.tr."))
    if any(d == p or d.endswith("." + p) for p in PUBLIC_MAIL):
        raise HTTPException(400, say(locale,
                                     "Herkesin adres açabildiği bir e-posta hizmeti eklenemez.",
                                     "A mail service where anyone can open an address cannot"
                                     " be added."))
    return d


def _admin_uses(conn: psycopg.Connection, domain: str) -> bool:
    return conn.execute(
        "SELECT EXISTS (SELECT 1 FROM identity.person_email e"
        " JOIN app.admin_user au ON au.person_id = e.person_id AND au.revoked_at IS NULL"
        " WHERE e.domain = %s)", (domain,)).fetchone()[0]


def require_full(admin: Admin) -> None:
    if admin.admin_role not in FULL_ROLES:
        raise HTTPException(403, say(admin.locale,
                                     "Kabul edilen alan adlarını tam yetkili yöneticiler"
                                     " değiştirebilir.",
                                     "Only full administrators can change the accepted"
                                     " domains."))


@router.post("/domains", status_code=201)
def add_domain(body: DomainIn, admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """Accept a new domain. One already in the list is changed only by closing
    or opening it, so its role never changes under the people who have it."""
    require_full(admin)
    domain = _normalise(body.domain, admin.locale)
    added = conn.execute(
        "INSERT INTO app.email_domain_rule (domain, assigns_role, is_active, note)"
        " VALUES (%s, %s::app.person_role, true, %s)"
        " ON CONFLICT (domain) DO NOTHING RETURNING domain",
        (domain, body.role, body.note)).fetchone()
    if added is None:
        raise HTTPException(409, say(admin.locale,
                                     "Bu alan adı zaten listede. Kapalıysa listeden aç.",
                                     "This domain is already listed. If it is closed, open it"
                                     " in the list."))
    log(conn, admin, "add_domain", "app.email_domain_rule", domain, None,
        {"role": body.role})
    conn.commit()
    return {"domain": domain, "role": body.role, "is_active": True}


class DomainState(BaseModel):
    is_active: bool


@router.put("/domains/{domain}")
def set_domain_state(domain: str, body: DomainState,
                     admin: Admin = Depends(current_admin),
                     conn: psycopg.Connection = Depends(db)) -> dict:
    """Close a domain, or open it again.

    A closed domain gets no codes, and the sessions of the people registered
    through it end at once. Never a delete: the row is referenced by their
    address records, and they keep their accounts and their history.
    """
    require_full(admin)
    d = _clean(domain)
    ended = 0
    unknown = say(admin.locale, "Böyle bir alan adı yok.", "There is no such domain.")

    if not body.is_active:
        # A role with no live domain is a role nobody can ever register as.
        others = conn.execute(
            "SELECT count(*) FROM app.email_domain_rule r"
            " WHERE r.is_active AND r.domain <> %s"
            "   AND r.assigns_role = (SELECT assigns_role FROM app.email_domain_rule"
            "                          WHERE domain = %s)",
            (d, d)).fetchone()
        if others is None:
            raise HTTPException(404, unknown)
        if others[0] == 0:
            raise HTTPException(409, say(
                admin.locale,
                "Bu rol için açık başka alan adı yok. Kapatırsan o rolde kimse kayıt olamaz.",
                "No other domain is open for this role. If you close it, nobody can sign up"
                " in that role."))
        if _admin_uses(conn, d):
            raise HTTPException(409, say(
                admin.locale,
                "Bu alan adını kullanan bir yönetici var. Kapatırsan o yönetici panele giremez.",
                "An administrator uses this domain. If you close it, that administrator"
                " cannot reach the panel."))

    row = conn.execute(
        "UPDATE app.email_domain_rule SET is_active = %s WHERE domain = %s"
        " RETURNING domain::text, assigns_role::text, is_active",
        (body.is_active, d)).fetchone()
    if row is None:
        raise HTTPException(404, unknown)
    if not body.is_active:
        ended = conn.execute(
            "UPDATE app.person SET sessions_from = greatest(sessions_from,"
            "  date_trunc('milliseconds', now()))"
            " WHERE id IN (SELECT person_id FROM identity.person_email WHERE domain = %s)",
            (d,)).rowcount

    log(conn, admin, "set_domain_state", "app.email_domain_rule", d,
        None, {"is_active": body.is_active, "sessions_ended_for": ended})
    conn.commit()
    return {"domain": row[0], "role": row[1], "is_active": row[2], "sessions_ended_for": ended}


@router.delete("/domains/{domain}", status_code=204)
def remove_domain(domain: str, admin: Admin = Depends(current_admin),
                  conn: psycopg.Connection = Depends(db)) -> None:
    """Remove a rule that nobody has ever used.

    A domain with people behind it is refused, since their address records
    point at it.
    """
    require_full(admin)
    d = _clean(domain)
    used = conn.execute(
        "SELECT count(*) FROM identity.person_email WHERE domain = %s", (d,)
    ).fetchone()[0]
    if used:
        raise HTTPException(409, say(
            admin.locale, f"{used} kişi bu alan adıyla kayıtlı. Silmek yerine kapat.",
            f"{used} people are registered with this domain. Close it instead of removing it."))

    conn.execute("DELETE FROM app.email_domain_rule WHERE domain = %s", (d,))
    log(conn, admin, "remove_domain", "app.email_domain_rule", d, None, None)
    conn.commit()


# ---------------------------------------------------------------------------
# Requests for sign-in codes
# ---------------------------------------------------------------------------
#
# What became of every request for a code over the last thirty days, for the
# full administrators to follow sign-in problems (migration 033). Addresses
# are decrypted for them alone; the codes themselves are never kept.

@router.get("/sign-ins")
def sign_in_log(status: str | None = None, q: str | None = None, limit: int = 100,
                admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    if admin.admin_role not in FULL_ROLES:
        raise HTTPException(403, say(admin.locale,
                                     "Giriş kodu kayıtlarını yalnızca tam yetkili yöneticiler"
                                     " görür.",
                                     "Only full administrators see the sign-in code records."))
    if status is not None and status not in sign_ins.STATUSES:
        raise HTTPException(400, "unknown status")
    keep = conn.execute("SELECT keep_days FROM app.retention_rule"
                        " WHERE category = 'sign_in_log'").fetchone()
    rows = sign_ins.listing(conn, CODE_MAX_ATTEMPTS, status=status, search=(q or "")[:120],
                            digest_of=email_hash, limit=max(1, min(limit, 500)))
    return {"rows": rows, "summary": sign_ins.summary(conn, CODE_MAX_ATTEMPTS),
            "keep_days": keep[0] if keep else None,
            "resend_after": _api.CODE_RESEND_AFTER,
            "code_minutes": int(CODE_TTL.total_seconds() // 60),
            "demo": demo.active()}


# ---------------------------------------------------------------------------
# Pages opened
# ---------------------------------------------------------------------------
#
# Every opening of a page over the last year (migration 034), for the full
# administrators to look into misuse: when, from which address and country,
# the page and the browser. Nothing in it names a person. The demo has no
# record to show: the record is the platform's own, and its addresses are
# real people's.

@router.get("/visits")
def visit_log(q: str | None = None, limit: int = 100,
              admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> dict:
    if admin.admin_role not in FULL_ROLES:
        raise HTTPException(403, say(admin.locale,
                                     "Ziyaret kaydını yalnızca tam yetkili yöneticiler görür.",
                                     "Only full administrators see the visit record."))
    if demo.active():
        return {"rows": [], "summary": None, "keep_days": visits.KEEP_DAYS, "geo": None,
                "credit": visits.GEO_CREDIT, "demo": True}
    return {"rows": visits.listing(conn, (q or "")[:60], max(1, min(limit, 500))),
            "summary": visits.summary(conn), "keep_days": visits.keep_days(conn),
            "geo": visits.geo_built(), "credit": visits.GEO_CREDIT, "demo": False}


# ---------------------------------------------------------------------------
# Who solved which case
# ---------------------------------------------------------------------------
#
# The attempts of the last thirty days, newest first, for the full
# administrators to follow how the cases are taken up: who answered which
# case and in which language, when they finished it or how many of its steps
# they have answered so far, and whether it was set aside or was a test run.
# How it went, how long it took and what it earned stay out, as everywhere in
# the panel. Beside it, how far the campus rose has opened: an area's petal
# opens once the reporting threshold of people have answered a step in it.

SOLVE_DAYS = 30
SOLVE_STATUSES = ("finished", "in_progress", "voided", "test")
_SOLVE_STATUS = ("CASE WHEN v.attempt_id IS NOT NULL THEN 'voided'"
                 " WHEN a.finished_at IS NOT NULL THEN 'finished' ELSE 'in_progress' END")
# A set-aside attempt keeps the moment it had ended, if it had.
_SOLVE_AT = "coalesce(v.finished_at, a.finished_at, a.started_at)"


def _solve_rows(conn: psycopg.Connection, admin: Admin, status: str | None, needle: str,
                limit: int) -> list[dict]:
    where = [f"{_SOLVE_AT} > now() - make_interval(days => %(days)s)",
             # Opened but not one step answered is not yet an attempt.
             "(v.attempt_id IS NOT NULL"
             " OR EXISTS (SELECT 1 FROM app.step_result sr WHERE sr.attempt_id = a.id))"]
    params: dict = {"days": SOLVE_DAYS, "take": limit}
    if status == "test":
        where.append("p.staff")
    elif status:
        where.append(f"NOT p.staff AND ({_SOLVE_STATUS}) = %(status)s")
        params["status"] = status
    if "@" in needle:
        where.append("e.email_hash = %(hash)s")
        params["hash"] = email_hash(needle)
    elif needle:
        params["q"] = needle.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        like = "'%%' || " + _FOLD_SQL.format("%(q)s") + " || '%%'"
        where.append("(" + " OR ".join(
            [_FOLD_SQL.format("pp.username::text") + " LIKE " + _FOLD_SQL.format("%(q)s")
             + " || '%%'",
             _FOLD_SQL.format("pp.full_name") + " LIKE " + like,
             _FOLD_SQL.format("cr.title_tr") + " LIKE " + like,
             "cr.case_key LIKE " + like]) + ")")
    rows = conn.execute(
        f"SELECT a.id, {_SOLVE_STATUS}, {_SOLVE_AT}, a.started_at,"
        f"       coalesce(v.finished_at, a.finished_at), v.voided_at, a.locale::text,"
        f"       cr.case_key, cr.title_tr, p.staff, pp.full_name, pp.username::text,"
        f"       e.email_enc, u.name_tr, a.role_snap::text,"
        f"       (SELECT count(*) FROM app.step_result sr WHERE sr.attempt_id = a.id),"
        f"       EXISTS (SELECT 1 FROM app.review_item ri"
        f"                WHERE ri.attempt_id = a.id AND ri.state = 'open')"
        f"  FROM app.attempt a"
        f"  JOIN app.case_registry cr ON cr.id = a.case_id"
        f"  JOIN app.person p ON p.id = a.person_id"
        f"  LEFT JOIN identity.person_profile pp ON pp.person_id = p.id"
        f"  LEFT JOIN identity.person_email e ON e.person_id = p.id"
        f"  LEFT JOIN app.unit u ON u.id = coalesce(a.unit_id_snap, p.unit_id)"
        f"  LEFT JOIN app.attempt_void v ON v.attempt_id = a.id"
        f" WHERE {' AND '.join(where)}"
        f" ORDER BY {_SOLVE_AT} DESC, a.id DESC LIMIT %(take)s", params).fetchall()
    titles = _titles(conn, [r[7] for r in rows], admin.locale)
    names = english_names(conn, admin.locale)
    # A title stays Turkish where the case has no version in the panel's language.
    return [{"id": r[0], "status": r[1], "at": r[2], "started_at": r[3], "finished_at": r[4],
             "voided_at": r[5], "locale": r[6], "case_key": r[7],
             "title": titles.get(r[7], r[8]),
             "title_lang": admin.locale if r[7] in titles else cl.DEFAULT_LOCALE,
             "test": r[9], "name": r[10], "username": r[11],
             "address": _address(r[12]), "unit": names.get(r[13], r[13]) if r[13] else None,
             "role": r[14], "steps": r[15], "flagged": r[16]}
            for r in rows]


def _solve_summary(conn: psycopg.Connection, admin: Admin) -> dict:
    """The last day and the last week at a glance, without test runs."""
    row = conn.execute(
        "SELECT count(*) FILTER (WHERE a.finished_at > now() - interval '1 day'),"
        "       count(DISTINCT a.person_id)"
        "         FILTER (WHERE a.finished_at > now() - interval '1 day'),"
        "       count(*) FILTER (WHERE a.finished_at > now() - interval '7 days'),"
        "       count(DISTINCT a.person_id)"
        "         FILTER (WHERE a.finished_at > now() - interval '7 days'),"
        "       count(*) FILTER (WHERE a.finished_at IS NULL"
        "         AND NOT EXISTS (SELECT 1 FROM app.attempt_void v WHERE v.attempt_id = a.id)"
        "         AND EXISTS (SELECT 1 FROM app.step_result sr WHERE sr.attempt_id = a.id))"
        "  FROM app.attempt a JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
        " WHERE coalesce(a.finished_at, a.started_at)"
        "       > now() - make_interval(days => %s)", (SOLVE_DAYS,)).fetchone()
    top = conn.execute(
        "SELECT cr.case_key, cr.title_tr, count(*)"
        "  FROM app.attempt a JOIN app.person p ON p.id = a.person_id AND NOT p.staff"
        "  JOIN app.case_registry cr ON cr.id = a.case_id"
        " WHERE a.finished_at > now() - interval '7 days'"
        " GROUP BY cr.case_key, cr.title_tr ORDER BY count(*) DESC, cr.case_key LIMIT 5"
    ).fetchall()
    titles = _titles(conn, [r[0] for r in top], admin.locale)
    return {"day": row[0], "day_people": row[1], "week": row[2], "week_people": row[3],
            "in_progress": row[4],
            "top": [{"case_key": r[0], "title": titles.get(r[0], r[1]),
                     "title_lang": admin.locale if r[0] in titles else cl.DEFAULT_LOCALE,
                     "finished": r[2]}
                    for r in top]}


def _rose_petals(conn: psycopg.Connection) -> dict:
    """Each area's petal on the campus rose: how many people have answered a
    step in it, how many more it needs to open, and the cases with a step in
    it that are open now or wait for their date."""
    floor_n = conn.execute("SELECT app.competence_threshold()").fetchone()[0]
    people = dict(conn.execute(
        "SELECT dimension::text, n_people FROM app.v_campus_competence").fetchall())
    cases = {r[0]: (r[1], r[2]) for r in conn.execute(
        "SELECT cs.dimension::text,"
        "       count(DISTINCT cr.id)"
        "         FILTER (WHERE cr.status <> 'scheduled' AND cr.publish_at <= now()),"
        "       count(DISTINCT cr.id) FILTER (WHERE cr.status = 'scheduled')"
        "  FROM app.case_registry cr JOIN app.case_step cs ON cs.case_id = cr.id"
        " GROUP BY cs.dimension").fetchall()}
    areas = []
    for (dimension,) in conn.execute(
            "SELECT unnest(enum_range(NULL::app.dimension))::text").fetchall():
        n = int(people.get(dimension, 0))
        live, waiting = cases.get(dimension, (0, 0))
        areas.append({"dimension": dimension, "people": n, "missing": max(0, floor_n - n),
                      "open_cases": live, "scheduled_cases": waiting})
    return {"threshold": floor_n, "open": sum(1 for a in areas if a["missing"] == 0),
            "areas": areas}


@router.get("/solves")
def solve_log(status: str | None = None, q: str | None = None, limit: int = 100,
              admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> dict:
    if admin.admin_role not in FULL_ROLES:
        raise HTTPException(403, say(admin.locale,
                                     "Vaka çözüm kaydını yalnızca tam yetkili yöneticiler görür.",
                                     "Only full administrators see the case solve log."))
    if status is not None and status not in SOLVE_STATUSES:
        raise HTTPException(400, "unknown status")
    needle = " ".join((q or "").split())[:120]
    # A username as the log writes it, with its @ in front.
    if needle.startswith("@") and "@" not in needle[1:]:
        needle = needle[1:]
    return {"rows": _solve_rows(conn, admin, status, needle, max(1, min(limit, 500))),
            "summary": _solve_summary(conn, admin), "rose": _rose_petals(conn),
            "days": SOLVE_DAYS}


# ---------------------------------------------------------------------------
# The back office: administrators, editors and case authors
# ---------------------------------------------------------------------------
#
# Every administrator sees who works in the panel or writes cases. Only the
# super administrator (YAZEM_SUPER_ADMIN) gives and takes these roles, and
# nobody takes the super administrator's own. A role given or taken back here
# takes effect through migration 032's triggers: someone given a role leaves
# the ranking and the shared figures and their earlier points go, someone
# whose roles are all taken back starts afresh without their test runs.

def _staff_rows(conn: psycopg.Connection, admin: Admin) -> list[dict]:
    chief = staff.super_person(conn)
    full = admin.admin_role in FULL_ROLES
    rows = conn.execute(
        "SELECT p.id, pp.full_name, pp.username::text, au.admin_role::text, au.granted_at,"
        "       ca.role::text, ca.granted_at, e.email_enc, p.status::text"
        " FROM app.person p"
        " LEFT JOIN identity.person_profile pp ON pp.person_id = p.id"
        " LEFT JOIN identity.person_email e ON e.person_id = p.id"
        " LEFT JOIN app.admin_user au ON au.person_id = p.id AND au.revoked_at IS NULL"
        " LEFT JOIN app.case_author ca ON ca.person_id = p.id AND ca.revoked_at IS NULL"
        " WHERE au.id IS NOT NULL OR ca.person_id IS NOT NULL"
        " ORDER BY p.id = %s DESC, au.admin_role NULLS LAST, ca.role DESC NULLS LAST,"
        "          pp.full_name NULLS LAST, p.id",
        (chief or 0,)).fetchall()
    return [{
        "person_id": r[0], "name": r[1], "username": r[2],
        "panel_role": r[3], "case_role": r[5],
        "since": min(d for d in (r[4], r[6]) if d is not None),
        "super": r[0] == chief, "me": r[0] == admin.person_id, "status": r[8],
        **({"email": _address(r[7])} if full else {}),
    } for r in rows]


@router.get("/staff")
def staff_list(admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """Who works in the panel or writes cases, with their roles. Full
    administrators also see the addresses."""
    return {"staff": _staff_rows(conn, admin),
            "can_edit": staff.is_super(conn, admin.person_id),
            "super_set": bool(staff.super_address())}


class StaffIn(BaseModel):
    # An address for someone new to the list, the account for someone on it.
    email: str | None = Field(default=None, max_length=254)
    person_id: int | None = None
    # The roles the person is to have, None for none of that kind. Taking both
    # away takes the person off the list.
    panel_role: Literal["yazem_admin", "yazem_editor", "viewer"] | None = None
    case_role: Literal["contributor", "reviewer"] | None = None


@router.put("/staff")
def set_staff(body: StaffIn, admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> dict:
    """Give a person their roles in the panel and in case writing, or take
    them back. The super administrator's only."""
    if not staff.is_super(conn, admin.person_id):
        raise HTTPException(403, say(admin.locale,
                                     "Rolleri yalnızca süper yönetici verip kaldırabilir.",
                                     "Only the super administrator can give and take roles."))
    if body.person_id is not None:
        row = conn.execute("SELECT id, status::text, staff FROM app.person WHERE id = %s",
                           (body.person_id,)).fetchone()
    else:
        address = (body.email or "").strip().lower()
        if "@" not in address:
            raise HTTPException(400, say(admin.locale, "Kişinin e-posta adresini yaz.",
                                         "Write the person's e-mail address."))
        row = conn.execute(
            "SELECT p.id, p.status::text, p.staff FROM app.person p"
            " JOIN identity.person_email e ON e.person_id = p.id WHERE e.email_hash = %s",
            (email_hash(address),)).fetchone()
    if row is None:
        raise HTTPException(404, say(
            admin.locale,
            "Bu adresle açılmış bir hesap yok. Kişi önce platforma bir kez giriş yapmalı.",
            "No account has been opened with this address. The person has to sign in to"
            " the platform once first."))
    person_id, status, was_staff = row
    if status == "closed":
        raise HTTPException(409, say(admin.locale, "Bu hesap kapatılmış.",
                                     "This account is closed."))
    if staff.is_super(conn, person_id) and body.panel_role != "yazem_admin":
        raise HTTPException(409, say(admin.locale,
                                     "Süper yöneticinin tam yönetici rolü kaldırılamaz.",
                                     "The super administrator's full administrator role cannot"
                                     " be taken away."))

    def roles() -> dict:
        r = conn.execute(
            "SELECT (SELECT admin_role::text FROM app.admin_user"
            "         WHERE person_id = %(p)s AND revoked_at IS NULL),"
            "       (SELECT role::text FROM app.case_author"
            "         WHERE person_id = %(p)s AND revoked_at IS NULL)",
            {"p": person_id}).fetchone()
        return {"panel_role": r[0], "case_role": r[1]}

    before = roles()
    runs = conn.execute("SELECT count(*) FROM app.attempt WHERE person_id = %s",
                        (person_id,)).fetchone()[0]
    # Roles are given before any is taken back, so that someone who only
    # changes roles is staff throughout and keeps their test runs.
    if body.panel_role:
        conn.execute(
            "INSERT INTO app.admin_user AS au (person_id, admin_role) VALUES (%s, %s)"
            " ON CONFLICT (person_id) DO UPDATE"
            "   SET admin_role = EXCLUDED.admin_role, revoked_at = NULL, granted_at = now()"
            " WHERE au.revoked_at IS NOT NULL OR au.admin_role <> EXCLUDED.admin_role",
            (person_id, body.panel_role))
    if body.case_role:
        conn.execute(
            "INSERT INTO app.case_author AS ca (person_id, role, granted_by) VALUES (%s, %s, %s)"
            " ON CONFLICT (person_id) DO UPDATE"
            "   SET role = EXCLUDED.role, revoked_at = NULL, granted_at = now(),"
            "       granted_by = EXCLUDED.granted_by"
            " WHERE ca.revoked_at IS NOT NULL OR ca.role <> EXCLUDED.role",
            (person_id, body.case_role, admin_user_id(conn, admin)))
    if not body.panel_role:
        conn.execute("UPDATE app.admin_user SET revoked_at = now()"
                     " WHERE person_id = %s AND revoked_at IS NULL", (person_id,))
    if not body.case_role:
        conn.execute("UPDATE app.case_author SET revoked_at = now()"
                     " WHERE person_id = %s AND revoked_at IS NULL", (person_id,))
    after = roles()
    now_staff = conn.execute("SELECT staff FROM app.person WHERE id = %s",
                             (person_id,)).fetchone()[0]
    if after != before:
        log(conn, admin, "set_staff_roles", "app.person", str(person_id), before,
            {**after, "test_runs_deleted": runs if was_staff and not now_staff else 0})
    conn.commit()
    return {"person_id": person_id, "changed": after != before,
            # Someone who became staff keeps their attempts as test runs;
            # someone who stopped being staff loses them.
            "joined": now_staff and not was_staff, "left": was_staff and not now_staff,
            "runs": runs, "staff": _staff_rows(conn, admin)}


# ---------------------------------------------------------------------------
# E-mail to people on the platform
# ---------------------------------------------------------------------------
#
# Only full administrators write and send, since a wrong e-mail reaches
# everyone chosen and goes out from the account that sends the sign-in codes.
# Every administrator sees what was sent. How the messages go out, and how
# they leave room for the codes, is in bulk_mail.py.

# As many people as an e-mail to chosen people may go to.
MAIL_PICK_MAX = 10000


class MailAudienceIn(BaseModel):
    # all:    everyone with an account in use
    # groups: people in the chosen roles, within the chosen units and the
    #         units under them (no unit chosen: in every unit)
    # people: people picked one by one
    mode: Literal["all", "groups", "people"] = "all"
    roles: list[Literal["student", "academic", "admin_staff"]] = Field(
        default_factory=list, max_length=3)
    unit_ids: list[int] = Field(default_factory=list, max_length=1000)
    person_ids: list[int] = Field(default_factory=list, max_length=MAIL_PICK_MAX)


class MailIn(BaseModel):
    # Loose here so that bulk_mail.clean can say what is wrong in plain words.
    subject: str = Field(max_length=1000)
    body: str = Field(max_length=20000)
    # The English version, sent to people whose interface is in English.
    subject_en: str | None = Field(default=None, max_length=1000)
    body_en: str | None = Field(default=None, max_length=20000)
    audience: MailAudienceIn = Field(default_factory=MailAudienceIn)


# Test e-mails an administrator may send themself in an hour.
MAIL_TESTS_PER_HOUR = 10
_mail_tests = _HourlyCount()


def _mail_full(admin: Admin) -> None:
    if admin.admin_role not in FULL_ROLES:
        raise HTTPException(403, say(admin.locale,
                                     "E-postayı tam yetkili yöneticiler gönderebilir.",
                                     "Only full administrators can send e-mail."))


def _mail_allowed(admin: Admin) -> None:
    _mail_full(admin)
    if demo.active():
        raise HTTPException(403, say(admin.locale, "Tanıtım sürümünden e-posta gönderilmez.",
                                     "The demo sends no e-mail."))


def _mail_content(body: MailIn, locale: str) -> dict:
    try:
        return bulk_mail.clean(body.subject, body.body, body.subject_en, body.body_en)
    except bulk_mail.Refused as exc:
        raise HTTPException(400, exc.text(locale))


@router.get("/mail")
def mail_list(admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> dict:
    """The e-mails sent from the panel, the newest first, with how far each
    has got, and the pace they go at."""
    return {"campaigns": bulk_mail.campaigns(conn, admin.locale), "pace": bulk_mail.pace(conn),
            "can_send": admin.admin_role in FULL_ROLES and not demo.active(),
            # The demo shows a full administrator the form, but sends nothing.
            "demo": demo.active()}


@router.post("/mail/count")
def mail_count(body: MailAudienceIn, admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """How many people an e-mail to this audience would reach now, and how
    many more but for their having turned these e-mails off."""
    _mail_full(admin)
    try:
        return bulk_mail.count(conn, body.model_dump())
    except bulk_mail.Refused as exc:
        raise HTTPException(400, exc.text(admin.locale))


@router.get("/mail/people")
def mail_people(q: str = "", role: str = "", title: str = "", state: str = "",
                unit: int = 0, admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """Everyone the people list finds with this search and these filters,
    among the accounts in use, to be chosen at once as an e-mail's
    recipients: their names and usernames, in the order of the names, up to
    MAIL_PICK_MAX. Someone who has not filled in a profile is known by the
    address alone, so theirs comes with them. total says how many were
    found."""
    _mail_full(admin)
    q = " ".join(q.split())
    clause, params = _people_filter(q, role, title, state, unit, True)
    total = conn.execute("SELECT count(*)" + _PEOPLE_FROM + clause, params).fetchone()[0]
    rows = conn.execute(
        "SELECT p.id, pp.full_name, pp.username::text,"
        "       CASE WHEN pp.full_name IS NULL AND pp.username IS NULL THEN e.email_enc END"
        + _PEOPLE_FROM + clause + " ORDER BY pp.full_name NULLS LAST, p.id LIMIT %(cap)s",
        {**params, "cap": MAIL_PICK_MAX}).fetchall()
    return {"items": [{"person_id": r[0], "name": r[1], "username": r[2],
                       **({"email": _address(r[3])} if r[3] is not None else {})}
                      for r in rows],
            "total": total, "limit": MAIL_PICK_MAX}


@router.post("/mail/test", status_code=202)
def mail_test(body: MailIn, background: BackgroundTasks, admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> dict:
    """Send the e-mail to the administrator's own address only, in Turkish
    and, when it has one, in English, to be read as people will read it."""
    _mail_allowed(admin)
    content = _mail_content(body, admin.locale)
    if _mail_tests(admin.person_id, add=True) > MAIL_TESTS_PER_HOUR:
        raise HTTPException(429, say(admin.locale,
                                     "Son bir saatte çok fazla deneme e-postası gönderildi.",
                                     "Too many test e-mails in the last hour."))
    row = conn.execute("SELECT email_enc FROM identity.person_email WHERE person_id = %s",
                       (admin.person_id,)).fetchone()
    address = _address(row[0]) if row else None
    if address is None:
        raise HTTPException(404, say(admin.locale, "Hesabının e-posta adresi okunamadı.",
                                     "Your account's address could not be read."))
    background.add_task(bulk_mail.send_test, address, content)
    log(conn, admin, "mail_test", "app.mail_campaign", None, None,
        {"subject": content["subject_tr"], "subject_en": content["subject_en"]})
    conn.commit()
    return {"status": "accepted", "languages": ["tr"] + (["en"] if content["subject_en"] else [])}


@router.post("/mail", status_code=201)
def mail_send(body: MailIn, admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> dict:
    """Send an e-mail. The recipients are fixed now and the messages go out
    in the background at the pace bulk_mail allows."""
    _mail_allowed(admin)
    content = _mail_content(body, admin.locale)
    try:
        out = bulk_mail.create(conn, admin_user_id(conn, admin), content,
                               body.audience.model_dump())
    except bulk_mail.Refused as exc:
        raise HTTPException(400, exc.text(admin.locale))
    log(conn, admin, "mail_send", "app.mail_campaign", str(out["id"]), None,
        {"subject": content["subject_tr"], "subject_en": content["subject_en"],
         "audience": out["audience"], "recipients": out["total"]})
    conn.commit()
    return {"id": out["id"], "total": out["total"]}


@router.post("/mail/{campaign_id}/cancel")
def mail_cancel(campaign_id: int, admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """Stop the messages of an e-mail that have not gone yet."""
    _mail_full(admin)
    stopped = bulk_mail.cancel(conn, campaign_id, admin_user_id(conn, admin))
    if stopped is None:
        raise HTTPException(404, say(admin.locale, "Böyle bir e-posta yok.",
                                     "There is no such e-mail."))
    log(conn, admin, "mail_cancel", "app.mail_campaign", str(campaign_id), None,
        {"stopped": stopped})
    conn.commit()
    return {"stopped": stopped}


# ---------------------------------------------------------------------------
# Announcements
# ---------------------------------------------------------------------------

class AnnouncementIn(BaseModel):
    # Loose here so that the checks in announcements.py can say what is wrong
    # in plain words.
    title: str = Field(max_length=1000)
    body: str = Field(max_length=5000)
    # The English version, shown in the English interface. Both or neither.
    title_en: str | None = Field(default=None, max_length=1000)
    body_en: str | None = Field(default=None, max_length=5000)
    link: str | None = Field(default=None, max_length=2000)
    audience: Literal["public", "members", "student", "staff"] = "public"
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    # Where and when the event takes place, for the campus map. Both optional.
    place: str | None = Field(default=None, max_length=20)
    event_at: datetime | None = None


def _aware(moment: datetime | None) -> datetime | None:
    """A time without a zone is the campus's own time."""
    if moment is None or moment.tzinfo is not None:
        return moment
    from zoneinfo import ZoneInfo
    return moment.replace(tzinfo=ZoneInfo(LOCAL_TZ))


def _announcement_fields(conn: psycopg.Connection, body: AnnouncementIn,
                         locale: str = "tr") -> dict:
    try:
        title_en, body_en = announcements.clean_english(body.title_en, body.body_en)
        fields = {"title": announcements.clean_title(body.title),
                  "body": announcements.clean_body(body.body),
                  "title_en": title_en, "body_en": body_en,
                  "link_url": announcements.clean_link(body.link),
                  "audience": body.audience}
    except announcements.Refused as exc:
        raise HTTPException(400, exc.text(locale))
    now = conn.execute("SELECT now()").fetchone()[0]
    starts = _aware(body.starts_at) or now
    ends = _aware(body.ends_at)
    if ends is not None and ends <= now:
        raise HTTPException(400, say(
            locale, "Bitiş zamanı geçmişte kalıyor. Duyuruyu hemen kaldırmak için sil.",
            "The end is in the past. To take the announcement down now, remove it."))
    if ends is not None and ends <= starts:
        raise HTTPException(400, say(locale, "Bitiş zamanı başlangıçtan sonra olmalı.",
                                     "The end must come after the start."))
    try:
        place = campus.clean_place(conn, body.place)
    except ValueError:
        raise HTTPException(400, say(locale, "Seçilen yer haritada yok. Listeden bir yer seç.",
                                     "That place is not on the map. Pick one from the list."))
    event_at = _aware(body.event_at)
    if event_at is not None and place is None:
        raise HTTPException(400, say(
            locale, "Etkinliğin zamanı yeriyle birlikte haritada gösterilir. Önce bir yer seç.",
            "An event's time is shown on the map with its place. Pick a place first."))
    fields.update(starts_at=starts, ends_at=ends, place=place, event_at=event_at)
    return fields


def _announcement_out(r, now: datetime) -> dict:
    return {"id": r[0], "title": r[1], "body": r[2], "link": r[3], "audience": r[4],
            "starts_at": r[5].isoformat(), "ends_at": r[6].isoformat() if r[6] else None,
            "created_at": r[7].isoformat(),
            "updated_at": r[8].isoformat() if r[8] else None,
            "place": r[9], "event_at": r[10].isoformat() if r[10] else None,
            "title_en": r[11], "body_en": r[12],
            "state": announcements.state_of(r[5], r[6], now)}


_ANNOUNCEMENT_COLUMNS = ("id, title, body, link_url, audience, starts_at, ends_at,"
                         " created_at, updated_at, place, event_at, title_en, body_en")


@router.get("/announcements")
def list_announcements(admin: Admin = Depends(current_admin),
                       conn: psycopg.Connection = Depends(db)) -> dict:
    """Every announcement, the ones still to come and the ended ones too."""
    now = conn.execute("SELECT now()").fetchone()[0]
    rows = conn.execute(
        f"SELECT {_ANNOUNCEMENT_COLUMNS} FROM app.announcement"
        " ORDER BY (ends_at IS NOT NULL AND ends_at <= now()), starts_at DESC, id DESC"
        " LIMIT 200").fetchall()
    return {"announcements": [_announcement_out(r, now) for r in rows]}


@router.post("/announcements", status_code=201)
def add_announcement(body: AnnouncementIn, admin: Admin = Depends(current_admin),
                     conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    f = _announcement_fields(conn, body, admin.locale)
    row = conn.execute(
        "INSERT INTO app.announcement (title, body, title_en, body_en, link_url, audience,"
        "                              starts_at, ends_at, place, event_at, created_by)"
        " VALUES (%(title)s, %(body)s, %(title_en)s, %(body_en)s, %(link_url)s, %(audience)s,"
        "         %(starts_at)s, %(ends_at)s, %(place)s, %(event_at)s, %(by)s)"
        f" RETURNING {_ANNOUNCEMENT_COLUMNS}",
        {**f, "by": admin_user_id(conn, admin)}).fetchone()
    log(conn, admin, "announcement_add", "app.announcement", str(row[0]), None,
        {"title": f["title"], "title_en": f["title_en"], "audience": f["audience"],
         "starts_at": f["starts_at"].isoformat(),
         "ends_at": f["ends_at"].isoformat() if f["ends_at"] else None,
         "place": f["place"],
         "event_at": f["event_at"].isoformat() if f["event_at"] else None})
    conn.commit()
    announcements.forget()
    return _announcement_out(row, conn.execute("SELECT now()").fetchone()[0])


@router.put("/announcements/{announcement_id}")
def edit_announcement(announcement_id: int, body: AnnouncementIn,
                      admin: Admin = Depends(current_admin),
                      conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    before = conn.execute(
        "SELECT title, body, link_url, audience, starts_at, ends_at, place, event_at,"
        "       title_en, body_en"
        " FROM app.announcement WHERE id = %s FOR UPDATE", (announcement_id,)).fetchone()
    if before is None:
        raise HTTPException(404, say(admin.locale, "Böyle bir duyuru yok.",
                                     "There is no such announcement."))
    f = _announcement_fields(conn, body, admin.locale)
    row = conn.execute(
        "UPDATE app.announcement SET title = %(title)s, body = %(body)s,"
        "       title_en = %(title_en)s, body_en = %(body_en)s,"
        "       link_url = %(link_url)s, audience = %(audience)s,"
        "       starts_at = %(starts_at)s, ends_at = %(ends_at)s,"
        "       place = %(place)s, event_at = %(event_at)s,"
        "       updated_by = %(by)s, updated_at = now()"
        " WHERE id = %(id)s"
        f" RETURNING {_ANNOUNCEMENT_COLUMNS}",
        {**f, "by": admin_user_id(conn, admin), "id": announcement_id}).fetchone()
    log(conn, admin, "announcement_edit", "app.announcement", str(announcement_id),
        {"title": before[0], "body": before[1], "link": before[2], "audience": before[3],
         "starts_at": before[4].isoformat(),
         "ends_at": before[5].isoformat() if before[5] else None,
         "place": before[6], "event_at": before[7].isoformat() if before[7] else None,
         "title_en": before[8], "body_en": before[9]},
        {"title": f["title"], "body": f["body"], "link": f["link_url"],
         "title_en": f["title_en"], "body_en": f["body_en"],
         "audience": f["audience"], "starts_at": f["starts_at"].isoformat(),
         "ends_at": f["ends_at"].isoformat() if f["ends_at"] else None,
         "place": f["place"],
         "event_at": f["event_at"].isoformat() if f["event_at"] else None})
    conn.commit()
    announcements.forget()
    return _announcement_out(row, conn.execute("SELECT now()").fetchone()[0])


@router.delete("/announcements/{announcement_id}", status_code=204)
def remove_announcement(announcement_id: int, admin: Admin = Depends(current_admin),
                        conn: psycopg.Connection = Depends(db)) -> None:
    """Take an announcement down for good. The administrative log keeps what
    it said."""
    require_write(admin)
    row = conn.execute(
        "DELETE FROM app.announcement WHERE id = %s"
        " RETURNING title, body, link_url, audience, starts_at, ends_at, place, event_at,"
        "           title_en, body_en",
        (announcement_id,)).fetchone()
    if row is None:
        raise HTTPException(404, say(admin.locale, "Böyle bir duyuru yok.",
                                     "There is no such announcement."))
    log(conn, admin, "announcement_remove", "app.announcement", str(announcement_id),
        {"title": row[0], "body": row[1], "link": row[2], "audience": row[3],
         "starts_at": row[4].isoformat(), "ends_at": row[5].isoformat() if row[5] else None,
         "place": row[6], "event_at": row[7].isoformat() if row[7] else None,
         "title_en": row[8], "body_en": row[9]},
        None)
    conn.commit()
    announcements.forget()


# ---------------------------------------------------------------------------
# Special openings
# ---------------------------------------------------------------------------

class OpeningIn(BaseModel):
    # Loose here so that openings.clean can say what is wrong in plain words.
    title_tr: str | None = Field(default=None, max_length=1000)
    body_tr: str | None = Field(default=None, max_length=5000)
    title_en: str | None = Field(default=None, max_length=1000)
    body_en: str | None = Field(default=None, max_length=5000)
    animation: str = Field(default="confetti", max_length=20)
    palette: str = Field(default="festive", max_length=20)
    image_alt_tr: str | None = Field(default=None, max_length=1000)
    image_alt_en: str | None = Field(default=None, max_length=1000)
    button_tr: str | None = Field(default=None, max_length=200)
    button_en: str | None = Field(default=None, max_length=200)
    link: str | None = Field(default=None, max_length=2000)
    audience: str = Field(default="everyone", max_length=20)
    roles: list[str] = Field(default_factory=list, max_length=3)
    unit_ids: list[int] = Field(default_factory=list, max_length=openings.UNITS_MAX)
    person_ids: list[int] = Field(default_factory=list, max_length=openings.PEOPLE_MAX)
    repeat: str = Field(default="once", max_length=20)
    must_confirm: bool = False
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    active: bool = True


class OpeningAudienceIn(BaseModel):
    audience: str = Field(default="everyone", max_length=20)
    roles: list[str] = Field(default_factory=list, max_length=3)
    unit_ids: list[int] = Field(default_factory=list, max_length=openings.UNITS_MAX)
    person_ids: list[int] = Field(default_factory=list, max_length=openings.PEOPLE_MAX)


class OpeningActiveIn(BaseModel):
    active: bool


_OPENING_COLUMNS = (
    "o.id, o.title_tr, o.body_tr, o.title_en, o.body_en, o.animation, o.palette, o.image_sha256,"
    " o.image_alt_tr, o.image_alt_en, o.button_tr, o.button_en, o.link, o.audience, o.roles,"
    " o.repeat, o.must_confirm, o.starts_at, o.ends_at, o.active, o.visitor_views, o.created_at,"
    " o.updated_at,"
    " (SELECT coalesce(array_agg(u.unit_id ORDER BY u.unit_id), '{}')"
    "    FROM app.opening_unit u WHERE u.opening_id = o.id),"
    " (SELECT count(*) FROM app.opening_person x WHERE x.opening_id = o.id),"
    " (SELECT count(*) FROM app.opening_seen x WHERE x.opening_id = o.id),"
    " (SELECT count(*) FROM app.opening_seen x WHERE x.opening_id = o.id"
    "     AND x.confirmed_at IS NOT NULL),"
    " (SELECT coalesce(sum(x.times), 0) FROM app.opening_seen x WHERE x.opening_id = o.id)")


def _opening_out(r, now: datetime) -> dict:
    return {"id": r[0], "title_tr": r[1], "body_tr": r[2], "title_en": r[3], "body_en": r[4],
            "animation": r[5], "palette": r[6],
            "image": case_images.version_of(bytes(r[7])) if r[7] is not None else None,
            "image_alt_tr": r[8], "image_alt_en": r[9], "button_tr": r[10], "button_en": r[11],
            "link": r[12], "audience": r[13], "roles": list(r[14] or []), "repeat": r[15],
            "must_confirm": r[16], "starts_at": r[17].isoformat(),
            "ends_at": r[18].isoformat() if r[18] else None, "active": r[19],
            "visitor_views": r[20], "created_at": r[21].isoformat(),
            "updated_at": r[22].isoformat() if r[22] else None,
            "unit_ids": list(r[23] or []), "people_count": r[24],
            "seen": r[25], "confirmed": r[26], "views": int(r[27]) + r[20],
            "state": openings.state_of(r[19], r[17], r[18], now)}


def _opening(conn: psycopg.Connection, admin: Admin, opening_id: int) -> dict:
    row = conn.execute(f"SELECT {_OPENING_COLUMNS} FROM app.opening o WHERE o.id = %s",
                       (opening_id,)).fetchone()
    if row is None:
        raise HTTPException(404, say(admin.locale, "Böyle bir açılış yok.",
                                     "There is no such opening."))
    return _opening_out(row, conn.execute("SELECT now()").fetchone()[0])


def _opening_people(conn: psycopg.Connection, opening_id: int) -> list[dict]:
    """The people an opening was picked for, by name and username."""
    rows = conn.execute(
        "SELECT x.person_id, pp.full_name, pp.username::text FROM app.opening_person x"
        " LEFT JOIN identity.person_profile pp ON pp.person_id = x.person_id"
        " WHERE x.opening_id = %s ORDER BY pp.full_name NULLS LAST, x.person_id",
        (opening_id,)).fetchall()
    return [{"person_id": r[0], "name": r[1], "username": r[2]} for r in rows]


def _opening_fields(conn: psycopg.Connection, admin: Admin, body: OpeningIn,
                    before: datetime | None = None) -> dict:
    """What the panel sent, as it is kept. before is the end the opening had,
    which an edit may leave as it was even when it has passed."""
    try:
        fields = openings.clean(body.model_dump())
    except openings.Refused as exc:
        raise HTTPException(400, exc.text(admin.locale))
    now = conn.execute("SELECT now()").fetchone()[0]
    starts = _aware(body.starts_at) or now
    ends = _aware(body.ends_at)
    if ends is not None and ends <= now and ends != before:
        raise HTTPException(400, say(
            admin.locale, "Bitiş zamanı geçmişte kalıyor. Açılışı hemen kaldırmak için kapat"
            " ya da sil.",
            "The end is in the past. To take the opening down now, switch it off or remove it."))
    if ends is not None and ends <= starts:
        raise HTTPException(400, say(admin.locale, "Bitiş zamanı başlangıçtan sonra olmalı.",
                                     "The end must come after the start."))
    if fields["unit_ids"]:
        fields["unit_ids"] = [r[0] for r in conn.execute(
            "SELECT id FROM app.unit WHERE id = ANY(%s) ORDER BY id",
            (fields["unit_ids"],)).fetchall()]
    if fields["person_ids"]:
        fields["person_ids"] = [r[0] for r in conn.execute(
            "SELECT id FROM app.person WHERE id = ANY(%s) ORDER BY id",
            (fields["person_ids"],)).fetchall()]
        if not fields["person_ids"]:
            raise HTTPException(400, say(admin.locale, "En az bir kişi seç.",
                                         "Choose at least one person."))
    fields.update(starts_at=starts, ends_at=ends)
    return fields


def _opening_audience(conn: psycopg.Connection, opening_id: int, fields: dict) -> None:
    conn.execute("DELETE FROM app.opening_unit WHERE opening_id = %s", (opening_id,))
    conn.execute("DELETE FROM app.opening_person WHERE opening_id = %s", (opening_id,))
    if fields["unit_ids"]:
        conn.execute("INSERT INTO app.opening_unit (opening_id, unit_id)"
                     " SELECT %s, u FROM unnest(%s::bigint[]) AS u",
                     (opening_id, fields["unit_ids"]))
    if fields["person_ids"]:
        conn.execute("INSERT INTO app.opening_person (opening_id, person_id)"
                     " SELECT %s, x FROM unnest(%s::bigint[]) AS x",
                     (opening_id, fields["person_ids"]))


def _opening_logged(f: dict) -> dict:
    """What the administrative log keeps of an opening: everything but the
    people it was picked for, who are counted."""
    out = {k: v for k, v in f.items() if k not in ("person_ids", "starts_at", "ends_at")}
    out.update(people=len(f.get("person_ids") or []),
               starts_at=f["starts_at"].isoformat() if f.get("starts_at") else None,
               ends_at=f["ends_at"].isoformat() if f.get("ends_at") else None)
    return out


_OPENING_SET = (
    "title_tr = %(title_tr)s, body_tr = %(body_tr)s, title_en = %(title_en)s,"
    " body_en = %(body_en)s, animation = %(animation)s, palette = %(palette)s,"
    " image_alt_tr = %(image_alt_tr)s, image_alt_en = %(image_alt_en)s,"
    " button_tr = %(button_tr)s, button_en = %(button_en)s, link = %(link)s,"
    " audience = %(audience)s, roles = %(roles)s, repeat = %(repeat)s,"
    " must_confirm = %(must_confirm)s, starts_at = %(starts_at)s, ends_at = %(ends_at)s,"
    " active = %(active)s")


@router.get("/openings")
def list_openings(admin: Admin = Depends(current_admin),
                  conn: psycopg.Connection = Depends(db)) -> dict:
    """Every special opening, those to come and the ended ones too, with how
    many people saw each and confirmed it, and how many times visitors saw
    it."""
    now = conn.execute("SELECT now()").fetchone()[0]
    rows = conn.execute(
        f"SELECT {_OPENING_COLUMNS} FROM app.opening o"
        " ORDER BY (o.active AND (o.ends_at IS NULL OR o.ends_at > now())) DESC,"
        "          o.starts_at DESC, o.id DESC LIMIT 200").fetchall()
    return {"openings": [_opening_out(r, now) for r in rows], "now": now.isoformat(),
            "can_write": admin.admin_role in WRITE_ROLES}


@router.get("/openings/{opening_id}")
def get_opening(opening_id: int, admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """One opening, with the people it was picked for."""
    return {**_opening(conn, admin, opening_id), "people": _opening_people(conn, opening_id)}


@router.post("/openings/reach")
def opening_reach(body: OpeningAudienceIn, admin: Admin = Depends(current_admin),
                  conn: psycopg.Connection = Depends(db)) -> dict:
    """How many accounts in use an audience takes in now; visitors come on
    top for "everyone"."""
    try:
        chosen = openings.clean({**body.model_dump(), "title_tr": "-", "animation": "confetti"})
    except openings.Refused as exc:
        raise HTTPException(400, exc.text(admin.locale))
    return {"count": openings.reach(conn, chosen), "visitors": chosen["audience"] == "everyone"}


@router.post("/openings", status_code=201)
def add_opening(body: OpeningIn, admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    f = _opening_fields(conn, admin, body)
    by = admin_user_id(conn, admin)
    opening_id = conn.execute(
        "INSERT INTO app.opening (title_tr, body_tr, title_en, body_en, animation, palette,"
        "                         image_alt_tr, image_alt_en, button_tr, button_en, link,"
        "                         audience, roles, repeat, must_confirm, starts_at, ends_at,"
        "                         active, created_by)"
        " VALUES (%(title_tr)s, %(body_tr)s, %(title_en)s, %(body_en)s, %(animation)s,"
        "         %(palette)s, %(image_alt_tr)s, %(image_alt_en)s, %(button_tr)s, %(button_en)s,"
        "         %(link)s, %(audience)s, %(roles)s, %(repeat)s, %(must_confirm)s,"
        "         %(starts_at)s, %(ends_at)s, %(active)s, %(by)s) RETURNING id",
        {**f, "by": by}).fetchone()[0]
    _opening_audience(conn, opening_id, f)
    log(conn, admin, "opening_add", "app.opening", str(opening_id), None, _opening_logged(f))
    conn.commit()
    return {**_opening(conn, admin, opening_id), "people": _opening_people(conn, opening_id)}


@router.put("/openings/{opening_id}")
def edit_opening(opening_id: int, body: OpeningIn, admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    before = conn.execute("SELECT ends_at FROM app.opening WHERE id = %s FOR UPDATE",
                          (opening_id,)).fetchone()
    if before is None:
        raise HTTPException(404, say(admin.locale, "Böyle bir açılış yok.",
                                     "There is no such opening."))
    was = _opening(conn, admin, opening_id)
    f = _opening_fields(conn, admin, body, before[0])
    conn.execute(f"UPDATE app.opening SET {_OPENING_SET}, updated_by = %(by)s,"
                 " updated_at = now() WHERE id = %(id)s",
                 {**f, "by": admin_user_id(conn, admin), "id": opening_id})
    _opening_audience(conn, opening_id, f)
    log(conn, admin, "opening_edit", "app.opening", str(opening_id),
        {k: was[k] for k in ("title_tr", "title_en", "animation", "audience", "repeat",
                             "must_confirm", "starts_at", "ends_at", "active")},
        _opening_logged(f))
    conn.commit()
    return {**_opening(conn, admin, opening_id), "people": _opening_people(conn, opening_id)}


@router.put("/openings/{opening_id}/active")
def switch_opening(opening_id: int, body: OpeningActiveIn, admin: Admin = Depends(current_admin),
                   conn: psycopg.Connection = Depends(db)) -> dict:
    """Switch an opening on or off, leaving everything else as it is."""
    require_write(admin)
    row = conn.execute("UPDATE app.opening SET active = %s, updated_by = %s, updated_at = now()"
                       " WHERE id = %s RETURNING id",
                       (body.active, admin_user_id(conn, admin), opening_id)).fetchone()
    if row is None:
        raise HTTPException(404, say(admin.locale, "Böyle bir açılış yok.",
                                     "There is no such opening."))
    log(conn, admin, "opening_active", "app.opening", str(opening_id), None,
        {"active": body.active})
    conn.commit()
    return _opening(conn, admin, opening_id)


@router.delete("/openings/{opening_id}", status_code=204)
def remove_opening(opening_id: int, admin: Admin = Depends(current_admin),
                   conn: psycopg.Connection = Depends(db)) -> None:
    """Take an opening down for good, with the record of who saw it. The
    administrative log keeps what it said."""
    require_write(admin)
    row = conn.execute(
        "DELETE FROM app.opening WHERE id = %s"
        " RETURNING title_tr, title_en, body_tr, body_en, animation, audience, repeat,"
        "           must_confirm, starts_at, ends_at, image_key",
        (opening_id,)).fetchone()
    if row is None:
        raise HTTPException(404, say(admin.locale, "Böyle bir açılış yok.",
                                     "There is no such opening."))
    log(conn, admin, "opening_remove", "app.opening", str(opening_id),
        {"title_tr": row[0], "title_en": row[1], "body_tr": row[2], "body_en": row[3],
         "animation": row[4], "audience": row[5], "repeat": row[6], "must_confirm": row[7],
         "starts_at": row[8].isoformat(), "ends_at": row[9].isoformat() if row[9] else None},
        None)
    conn.commit()
    if row[10]:
        storage.drop(row[10])


@router.post("/openings/{opening_id}/image")
async def put_opening_image(opening_id: int, image: UploadFile = File(...),
                            admin: Admin = Depends(current_admin),
                            conn: psycopg.Connection = Depends(db)) -> dict:
    """Show this picture inside the opening's animation, in place of any it
    had. The bytes decide what the file is; its name and declared type are
    ignored."""
    require_write(admin)
    _opening(conn, admin, opening_id)
    data = await image.read(openings.IMAGE_MAX_BYTES + 1)
    try:
        stored = openings.store_image(conn, opening_id, data)
    except openings.Refused as exc:
        raise HTTPException(400, exc.text(admin.locale))
    log(conn, admin, "opening_image_set", "app.opening", str(opening_id), None,
        {k: stored[k] for k in ("sha256", "bytes", "width", "height")})
    conn.commit()
    if stored["replaced"]:
        storage.drop(stored["replaced"])
    return _opening(conn, admin, opening_id)


@router.delete("/openings/{opening_id}/image")
def remove_opening_image(opening_id: int, admin: Admin = Depends(current_admin),
                         conn: psycopg.Connection = Depends(db)) -> dict:
    require_write(admin)
    _opening(conn, admin, opening_id)
    dropped = openings.remove_image(conn, opening_id)
    if dropped is None:
        raise HTTPException(404, say(admin.locale, "Yüklenmiş bir görsel yok.",
                                     "No picture has been uploaded."))
    log(conn, admin, "opening_image_remove", "app.opening", str(opening_id), None, None)
    conn.commit()
    storage.drop(dropped)
    return _opening(conn, admin, opening_id)


@router.get("/openings/{opening_id}/image")
def opening_image(opening_id: int, v: str | None = None, admin: Admin = Depends(current_admin),
                  conn: psycopg.Connection = Depends(db)) -> Response:
    """An opening's picture, for the panel's list and preview."""
    found = openings.image_of(conn, opening_id)
    if found is None:
        raise HTTPException(404, "image_not_available")
    data, media_type, version = found
    return Response(content=data, media_type=media_type, headers={
        "Cache-Control": ("private, max-age=31536000, immutable" if v == version
                          else "private, no-cache"),
        "ETag": f'"{version}"', "Content-Disposition": "inline"})


# ---------------------------------------------------------------------------
# Rare marks and medals
# ---------------------------------------------------------------------------

class AwardIn(BaseModel):
    category: Literal["marks", "super", "mega", "ultra"]
    # Loose here so that the checks below can say what is wrong in plain words.
    name_tr: str = Field(max_length=500)
    name_en: str | None = Field(default=None, max_length=500)
    what_tr: str = Field(max_length=2000)
    what_en: str | None = Field(default=None, max_length=2000)
    rule: dict
    active: bool = True
    position: int = Field(default=0, ge=0, le=999)


class GrantIn(BaseModel):
    person_id: int
    note: str | None = Field(default=None, max_length=300)


AWARD_COLUMNS = ("a.id, a.code, a.category, a.name_tr, a.name_en, a.what_tr, a.what_en, a.rule,"
                 " a.built_in, a.active, a.position, a.image_sha256, a.created_at, a.updated_at,"
                 " (SELECT count(*) FROM app.person_award pa JOIN app.person hp"
                 "   ON hp.id = pa.person_id AND NOT hp.staff WHERE pa.award_id = a.id),"
                 " (SELECT count(*) FROM app.person_award pa JOIN app.person hp"
                 "   ON hp.id = pa.person_id AND NOT hp.staff"
                 "   WHERE pa.award_id = a.id AND pa.granted_by IS NOT NULL)")


def _award_out(r) -> dict:
    return {"id": r[0], "code": r[1], "category": r[2], "name_tr": r[3], "name_en": r[4],
            "what_tr": r[5], "what_en": r[6], "rule": r[7], "built_in": r[8], "active": r[9],
            "position": r[10],
            "image": case_images.version_of(bytes(r[11])) if r[11] else None,
            "created_at": r[12].isoformat(), "updated_at": r[13].isoformat(),
            "holders": r[14], "by_hand": r[15]}


def _award(conn: psycopg.Connection, admin: Admin, award_id: int) -> dict:
    row = conn.execute(f"SELECT {AWARD_COLUMNS} FROM app.award a WHERE a.id = %s",
                       (award_id,)).fetchone()
    if row is None:
        raise HTTPException(404, say(admin.locale, "Böyle bir işaret ya da madalya yok.",
                                     "There is no such mark or medal."))
    return _award_out(row)


def _own_award(conn: psycopg.Connection, admin: Admin, award_id: int) -> dict:
    """An award an administrator added: the ones that come with the platform
    are checked by the platform and keep their own pictures."""
    award = _award(conn, admin, award_id)
    if award["built_in"]:
        raise HTTPException(403, say(
            admin.locale, "Platformla gelen nadir işaretler değiştirilemez.",
            "The rare marks that come with the platform cannot be changed."))
    return award


def _tidy(text: str | None) -> str | None:
    text = " ".join((text or "").split())
    return text or None


def _award_fields(conn: psycopg.Connection, admin: Admin, body: AwardIn,
                  award_id: int | None) -> dict:
    loc = admin.locale
    name_tr, name_en = _tidy(body.name_tr), _tidy(body.name_en)
    what_tr, what_en = _tidy(body.what_tr), _tidy(body.what_en)
    if not name_tr or not 2 <= len(name_tr) <= 60 \
            or (name_en is not None and not 2 <= len(name_en) <= 60):
        raise HTTPException(400, say(loc, "Ad 2 ile 60 karakter arasında olmalı.",
                                     "A name must be 2 to 60 characters long."))
    if not what_tr or not 5 <= len(what_tr) <= 300 \
            or (what_en is not None and not 5 <= len(what_en) <= 300):
        raise HTTPException(400, say(loc, "Açıklama 5 ile 300 karakter arasında olmalı.",
                                     "A description must be 5 to 300 characters long."))
    taken = conn.execute(
        "SELECT 1 FROM app.award WHERE lower(name_tr) = lower(%s) AND id IS DISTINCT FROM %s",
        (name_tr, award_id)).fetchone()
    if taken:
        raise HTTPException(409, say(loc, "Bu adla başka bir işaret ya da madalya var.",
                                     "Another mark or medal already has this name."))
    try:
        rule = awards.clean_rule(conn, body.rule)
    except awards.Refused as exc:
        raise HTTPException(400, exc.text(loc))
    return {"category": body.category, "name_tr": name_tr, "name_en": name_en,
            "what_tr": what_tr, "what_en": what_en, "rule": rule, "active": body.active,
            "position": body.position}


def _check_later(fields: dict, award_id: int) -> bool:
    """Look for those who already meet a condition, without holding up the
    answer. Returns whether a check was started."""
    if not fields["active"] or fields["rule"]["kind"] == "manual":
        return False
    awards.sweep_in_background(current_dsn(), [award_id])
    return True


@router.get("/awards")
def list_awards(admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """Every mark and medal, those switched off too, with how many hold each."""
    rows = conn.execute(
        f"SELECT {AWARD_COLUMNS} FROM app.award a"
        " JOIN app.award_category c ON c.code = a.category"
        " ORDER BY c.position, a.position, a.id").fetchall()
    categories = [{"code": c, "name_tr": tr, "name_en": en} for c, tr, en in conn.execute(
        "SELECT code, name_tr, name_en FROM app.award_category ORDER BY position").fetchall()]
    return {"categories": categories, "awards": [_award_out(r) for r in rows],
            "kinds": list(awards.RULE_KINDS), "dimensions": list(awards.DIMENSIONS),
            "can_write": admin.admin_role in WRITE_ROLES,
            "can_grant": admin.admin_role in FULL_ROLES}


@router.post("/awards", status_code=201)
def add_award(body: AwardIn, admin: Admin = Depends(current_admin),
              conn: psycopg.Connection = Depends(db)) -> dict:
    """A new mark or medal. One with a condition is given to those who
    already meet it, in the background, and to the others when they do."""
    require_write(admin)
    fields = _award_fields(conn, admin, body, None)
    award_id = conn.execute(
        "WITH n AS (SELECT nextval(pg_get_serial_sequence('app.award', 'id')) AS id)"
        " INSERT INTO app.award (id, code, category, name_tr, name_en, what_tr, what_en, rule,"
        "                        active, position, created_by)"
        " SELECT n.id, 'award-' || n.id, %(category)s, %(name_tr)s, %(name_en)s, %(what_tr)s,"
        "        %(what_en)s, %(rule)s, %(active)s, %(position)s, %(by)s FROM n RETURNING id",
        {**fields, "rule": Json(fields["rule"]), "by": admin_user_id(conn, admin)}).fetchone()[0]
    log(conn, admin, "award_add", "app.award", str(award_id), None, fields)
    conn.commit()
    checking = _check_later(fields, award_id)
    return {**_award(conn, admin, award_id), "checking": checking}


@router.put("/awards/{award_id}")
def edit_award(award_id: int, body: AwardIn, admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> dict:
    """Change a mark or medal. Those who hold it keep it, whatever changes."""
    require_write(admin)
    before = _own_award(conn, admin, award_id)
    fields = _award_fields(conn, admin, body, award_id)
    conn.execute(
        "UPDATE app.award SET category = %(category)s, name_tr = %(name_tr)s,"
        "       name_en = %(name_en)s, what_tr = %(what_tr)s, what_en = %(what_en)s,"
        "       rule = %(rule)s, active = %(active)s, position = %(position)s,"
        "       updated_at = now() WHERE id = %(id)s",
        {**fields, "rule": Json(fields["rule"]), "id": award_id})
    log(conn, admin, "award_edit", "app.award", str(award_id),
        {k: before[k] for k in fields}, fields)
    conn.commit()
    changed = fields["rule"] != before["rule"] or (fields["active"] and not before["active"])
    checking = _check_later(fields, award_id) if changed else False
    return {**_award(conn, admin, award_id), "checking": checking}


@router.delete("/awards/{award_id}", status_code=204)
def remove_award(award_id: int, admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> None:
    """Remove a mark or medal nobody holds. One that somebody holds is switched
    off instead, so they keep it."""
    require_write(admin)
    award = _own_award(conn, admin, award_id)
    if award["holders"]:
        raise HTTPException(409, say(
            admin.locale,
            "Bunu kazanmış kişiler var, bu yüzden silinemez. Kapatabilirsin: Kazananlar korur,"
            " başka kimse kazanamaz.",
            "Some people hold it, so it cannot be removed. You can switch it off: those who"
            " hold it keep it, and nobody else can earn it."))
    key = conn.execute("DELETE FROM app.award WHERE id = %s RETURNING image_key",
                       (award_id,)).fetchone()[0]
    log(conn, admin, "award_remove", "app.award", str(award_id),
        {k: award[k] for k in ("code", "category", "name_tr", "what_tr", "rule")}, None)
    conn.commit()
    if key:
        storage.drop(key)


@router.post("/awards/{award_id}/image")
async def put_award_image(award_id: int, image: UploadFile = File(...),
                          admin: Admin = Depends(current_admin),
                          conn: psycopg.Connection = Depends(db)) -> dict:
    """Show a mark or medal with this picture, in place of any it had. The
    bytes decide what the file is; its name and declared type are ignored."""
    require_write(admin)
    _own_award(conn, admin, award_id)
    data = await image.read(awards.IMAGE_MAX_BYTES + 1)
    try:
        stored = awards.store_image(conn, award_id, data)
    except awards.Refused as exc:
        raise HTTPException(400, exc.text(admin.locale))
    log(conn, admin, "award_image_set", "app.award", str(award_id), None,
        {k: stored[k] for k in ("sha256", "bytes", "width", "height")})
    conn.commit()
    if stored["replaced"]:
        storage.drop(stored["replaced"])
    return _award(conn, admin, award_id)


@router.delete("/awards/{award_id}/image")
def remove_award_image(award_id: int, admin: Admin = Depends(current_admin),
                       conn: psycopg.Connection = Depends(db)) -> dict:
    """Take the uploaded picture away; the award is drawn in its group's
    colours again."""
    require_write(admin)
    _own_award(conn, admin, award_id)
    dropped = awards.remove_image(conn, award_id)
    if dropped is None:
        raise HTTPException(404, say(admin.locale, "Yüklenmiş bir görsel yok.",
                                     "No picture has been uploaded."))
    log(conn, admin, "award_image_remove", "app.award", str(award_id), None, None)
    conn.commit()
    storage.drop(dropped)
    return _award(conn, admin, award_id)


@router.get("/awards/{award_id}/holders")
def award_holders(award_id: int, admin: Admin = Depends(current_admin),
                  conn: psycopg.Connection = Depends(db)) -> dict:
    """Who holds a mark or medal, newest first, and whether it was given by hand."""
    _award(conn, admin, award_id)
    rows = conn.execute(
        "SELECT pa.person_id, pp.username::text,"
        "       nullif(concat_ws(' ', pp.given_name, pp.family_name), ''), p.avatar,"
        "       p.role::text, pa.earned_at, pa.granted_by IS NOT NULL, cr.case_key"
        " FROM app.person_award pa JOIN app.person p ON p.id = pa.person_id AND NOT p.staff"
        " LEFT JOIN identity.person_profile pp ON pp.person_id = p.id"
        " LEFT JOIN app.attempt a ON a.id = pa.attempt_id"
        " LEFT JOIN app.case_registry cr ON cr.id = a.case_id"
        " WHERE pa.award_id = %s ORDER BY pa.earned_at DESC, pa.person_id LIMIT 200",
        (award_id,)).fetchall()
    total = conn.execute("SELECT count(*) FROM app.person_award pa"
                         " JOIN app.person p ON p.id = pa.person_id AND NOT p.staff"
                         " WHERE pa.award_id = %s", (award_id,)).fetchone()[0]
    return {"total": total, "holders": [
        {"person_id": r[0], "username": r[1], "name": r[2], "avatar": r[3], "role": r[4],
         "earned_at": r[5].isoformat(), "by_hand": r[6], "case_key": r[7]} for r in rows]}


def _may_grant(admin: Admin, person_id: int) -> None:
    """Giving and taking back by hand is for a full administrator, and never
    to themselves."""
    if admin.admin_role not in FULL_ROLES:
        raise HTTPException(403, say(
            admin.locale, "Elle vermek ve geri almak tam yetkili yöneticilere açık.",
            "Only full administrators can give or take back by hand."))
    if person_id == admin.person_id:
        raise HTTPException(403, say(
            admin.locale, "Kendine bir işaret ya da madalya veremezsin.",
            "You cannot give a mark or a medal to yourself."))


@router.post("/awards/{award_id}/grant")
def grant_award(award_id: int, body: GrantIn, admin: Admin = Depends(current_admin),
                conn: psycopg.Connection = Depends(db)) -> dict:
    """Give a mark or medal to a person by hand."""
    _may_grant(admin, body.person_id)
    award = _own_award(conn, admin, award_id)
    if not award["active"]:
        raise HTTPException(409, say(admin.locale, "Kapalı bir işaret ya da madalya verilemez.",
                                     "A mark or medal that is switched off cannot be given."))
    held = conn.execute("SELECT staff FROM app.person WHERE id = %s AND status <> 'closed'",
                        (body.person_id,)).fetchone()
    if held is None:
        raise HTTPException(404, say(admin.locale, "Böyle bir kişi yok.",
                                     "There is no such person."))
    if held[0]:
        raise HTTPException(409, say(admin.locale,
                                     "Yöneticiler, editörler ve vaka yazarları işaret ya da"
                                     " madalya almaz.",
                                     "Administrators, editors and case authors do not receive"
                                     " marks or medals."))
    added = conn.execute(
        "INSERT INTO app.person_award (person_id, award_id, granted_by)"
        " VALUES (%s, %s, %s) ON CONFLICT DO NOTHING RETURNING earned_at",
        (body.person_id, award_id, admin_user_id(conn, admin))).fetchone()
    if added is None:
        raise HTTPException(409, say(admin.locale, "Bu kişi bunu zaten almış.",
                                     "This person already holds it."))
    log(conn, admin, "award_grant", "app.person_award", f"{award_id}:{body.person_id}", None,
        {"award": award["code"], "person_id": body.person_id,
         "note": _tidy(body.note)})
    conn.commit()
    return {"granted": True, "earned_at": added[0].isoformat()}


@router.delete("/awards/{award_id}/holders/{person_id}", status_code=204)
def revoke_award(award_id: int, person_id: int, admin: Admin = Depends(current_admin),
                 conn: psycopg.Connection = Depends(db)) -> None:
    """Take back what was given by hand. What a condition gave is taken back
    only with the case that met it, when that case is set aside."""
    _may_grant(admin, person_id)
    award = _award(conn, admin, award_id)
    row = conn.execute(
        "DELETE FROM app.person_award WHERE award_id = %s AND person_id = %s"
        "   AND granted_by IS NOT NULL RETURNING earned_at", (award_id, person_id)).fetchone()
    if row is None:
        held = conn.execute("SELECT 1 FROM app.person_award WHERE award_id = %s"
                            " AND person_id = %s", (award_id, person_id)).fetchone()
        if held:
            raise HTTPException(409, say(
                admin.locale,
                "Bu, koşulu karşılanarak kazanıldı ve elle geri alınamaz. Kazandıran vaka"
                " geçersiz sayılırsa kendiliğinden geri alınır.",
                "This was earned by meeting its condition and cannot be taken back by hand."
                " It is taken back on its own if the case that earned it is set aside."))
        raise HTTPException(404, say(admin.locale, "Bu kişi bunu almamış.",
                                     "This person does not hold it."))
    log(conn, admin, "award_revoke", "app.person_award", f"{award_id}:{person_id}",
        {"award": award["code"], "person_id": person_id,
         "earned_at": row[0].isoformat()}, None)
    conn.commit()


# ---------------------------------------------------------------------------
# Reports
# ---------------------------------------------------------------------------

@router.get("/reports/participation")
def participation(case_key: str | None = None,
                  admin: Admin = Depends(current_admin),
                  conn: psycopg.Connection = Depends(db)) -> dict:
    """Participation by unit, plus a count of units held back by the threshold.

    One row per unit: the share of its active people who finished the case
    named, or who finished any case when none is named. The held-back count
    shows an admin that a missing number is missing on purpose.
    """
    with conn.cursor(row_factory=dict_row) as cur:
        if case_key is None:
            cur.execute(
                "SELECT u.id AS unit_id, u.name_tr, NULL::text AS case_key,"
                "       count(DISTINCT p.id) AS eligible,"
                "       count(DISTINCT a.person_id) AS finished"
                " FROM app.unit u"
                " JOIN app.person p ON p.unit_id = u.id AND p.status = 'active' AND NOT p.staff"
                " LEFT JOIN app.attempt a ON a.person_id = p.id AND a.finished_at IS NOT NULL"
                " WHERE u.valid_to IS NULL"
                " GROUP BY u.id, u.name_tr"
                " HAVING count(DISTINCT p.id) >= app.competence_threshold()")
        else:
            cur.execute(
                "SELECT unit_id, name_tr, case_key, eligible, finished"
                " FROM app.v_unit_participation WHERE case_key = %s", (case_key,))
        rows = cur.fetchall()
        cur.execute(
            "SELECT count(*) AS n FROM ("
            "  SELECT u.id FROM app.unit u"
            "  JOIN app.person p ON p.unit_id = u.id AND p.status = 'active' AND NOT p.staff"
            "  WHERE u.valid_to IS NULL GROUP BY u.id HAVING count(*) < 10) s"
        )
        held = cur.fetchone()["n"]
    # Worked out here rather than read from the view, so the share travels as
    # a number: a database numeric would reach the browser as text.
    for r in rows:
        r["pct"] = round(100.0 * r["finished"] / r["eligible"], 1) if r["eligible"] else 0.0
    rows.sort(key=lambda r: (-r["pct"], r["name_tr"]))
    # The rows keep their key; in the English interface the name is the English one.
    names = english_names(conn, admin.locale)
    for r in rows:
        r["name_tr"] = names.get(r["name_tr"], r["name_tr"])
    return {"units": rows, "below_threshold": held, "threshold": 10}


@router.get("/reports/dimensions")
def dimensions(admin: Admin = Depends(current_admin),
               conn: psycopg.Connection = Depends(db)) -> list[dict]:
    """Where the campus is weakest, which is what decides next week's case."""
    rows = conn.execute(
        "SELECT ts.dimension::text, round(avg(ts.theta)::numeric, 2),"
        "       count(*) FILTER (WHERE ts.attempts > 0)"
        " FROM app.twin_state ts"
        " JOIN app.person p ON p.id = ts.person_id AND p.status = 'active' AND NOT p.staff"
        " GROUP BY ts.dimension ORDER BY avg(ts.theta)"
    ).fetchall()
    return [{"dimension": r[0], "theta_mean": float(r[1]), "people": r[2]} for r in rows]
