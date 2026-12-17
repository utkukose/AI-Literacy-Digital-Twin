"""Special openings: a window that greets people as they open the platform.

For a special day, or for a matter everyone should know about, an
administrator sets a title and a text in Turkish and, if wanted, in English;
an animation and the colours it is drawn in; a picture shown inside the
animation; a button with a link; the time it is shown in; who it is shown to;
how often; and whether each person is asked to confirm that they have read it.

Who it is shown to is one of: everyone, visitors who have not signed in
included; everyone signed in; people in chosen roles, within chosen units and
the units under them; or people picked one by one. As for e-mail, a person is
in the unit they are counted in: the extra units they name are shown on their
profile and take part in no targeting.

How often is one of: once per person, once a day (Türkiye's day), or at each
visit. A notice that asks for confirmation comes at each visit until the
person confirms it, and not after.

What a person has seen is kept in app.opening_seen: when they first and last
saw it, how many times, and when they confirmed it. This is what "once" and
"once a day" are kept with, and what the panel counts. Visitors are counted as
a number alone; their browser keeps what it has shown them.
"""

from __future__ import annotations

import hashlib
import re

import psycopg

import case_images
import storage

ANIMATIONS = ("confetti", "fireworks", "petals", "snow", "light", "remembrance", "alert")
PALETTES = ("festive", "flag", "brand", "gold")
AUDIENCES = ("everyone", "signed_in", "groups", "people")
REPEATS = ("once", "daily", "every_visit")
ROLES = ("student", "academic", "admin_staff")

TITLE_MAX = 120
BODY_MAX = 1200
BUTTON_MAX = 40
ALT_MAX = 200
LINK_MAX = 300
UNITS_MAX = 1000
PEOPLE_MAX = 10000
# At most this many openings greet a person on one visit, the notices that
# ask for confirmation first.
AT_ONCE = 3

# A picture shown inside the animation. The panel redraws it in the browser
# before it is sent; the server judges the bytes again whatever sent them.
IMAGE_MAX_BYTES = 2 * 1024 * 1024
IMAGE_MIN_SIDE, IMAGE_MAX_SIDE = 96, 2000

LOCAL_TZ = "Europe/Istanbul"

Refused = case_images.Refused

_LINK = re.compile(r"^(https://\S+|#[a-z0-9][a-z0-9/_-]{0,59})$")
_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


# ---------------------------------------------------------------------------
# What the panel sends
# ---------------------------------------------------------------------------

def _line(text, what_tr: str, what_en: str, most: int, required: bool = False) -> str | None:
    """A text on one line, spaces tidied; None when left empty."""
    text = " ".join(_CONTROL.sub(" ", text or "").split())
    if not text:
        if required:
            raise Refused(f"{what_tr} boş bırakılamaz.", f"{what_en} cannot be left empty.")
        return None
    if len(text) > most:
        raise Refused(f"{what_tr} en çok {most} karakter olabilir.",
                      f"{what_en} can be at most {most} characters long.")
    return text


def _text(text, what_tr: str, what_en: str, most: int) -> str | None:
    """A text of paragraphs: line breaks kept, at most one empty line between
    two paragraphs; None when left empty."""
    text = _CONTROL.sub(" ", (text or "").replace("\r\n", "\n").replace("\r", "\n"))
    lines = [" ".join(line.split()) for line in text.split("\n")]
    text = re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()
    if not text:
        return None
    if len(text) > most:
        raise Refused(f"{what_tr} en çok {most} karakter olabilir.",
                      f"{what_en} can be at most {most} characters long.")
    return text


def clean(body: dict) -> dict:
    """What the panel sent, as it is kept. Refused says what is wrong, in the
    panel's words. The time it is shown in is judged by the caller, who knows
    the time now."""
    title_tr = _line(body.get("title_tr"), "Türkçe başlık", "The Turkish title", TITLE_MAX, True)
    body_tr = _text(body.get("body_tr"), "Türkçe metin", "The Turkish text", BODY_MAX) or ""
    title_en = _line(body.get("title_en"), "İngilizce başlık", "The English title", TITLE_MAX)
    body_en = _text(body.get("body_en"), "İngilizce metin", "The English text", BODY_MAX)
    if body_en and not title_en:
        raise Refused("İngilizce metin, İngilizce başlıkla birlikte yazılır.",
                      "The English text comes with an English title.")

    animation = body.get("animation")
    if animation not in ANIMATIONS:
        raise Refused("Listeden bir animasyon seç.", "Choose an animation from the list.")
    palette = body.get("palette") or "festive"
    if palette not in PALETTES:
        raise Refused("Listeden bir renk takımı seç.", "Choose colours from the list.")

    link = (body.get("link") or "").strip() or None
    if link is not None and (len(link) > LINK_MAX or not _LINK.match(link)):
        raise Refused("Bağlantı https:// ile başlamalı. Platformun bir ekranı için # ile başlayan"
                      " adresi yazılabilir: Ör. #yarisma",
                      "A link has to start with https://. For a screen of the platform its"
                      " address starting with # can be written: e.g. #yarisma")
    button_tr = _line(body.get("button_tr"), "Düğmenin Türkçe adı", "The button's Turkish label",
                      BUTTON_MAX)
    button_en = _line(body.get("button_en"), "Düğmenin İngilizce adı",
                      "The button's English label", BUTTON_MAX)
    if link and not button_tr:
        raise Refused("Bağlantı bir düğmeyle açılır. Düğmenin Türkçe adını yaz.",
                      "A link is opened with a button. Write the button's Turkish label.")
    if (button_tr or button_en) and not link:
        raise Refused("Düğme bir bağlantıyı açar. Bağlantıyı da yaz ya da düğmenin adını sil.",
                      "A button opens a link. Write the link too, or delete the button's label.")

    alt_tr = _line(body.get("image_alt_tr"), "Görselin Türkçe açıklaması",
                   "The picture's Turkish description", ALT_MAX)
    alt_en = _line(body.get("image_alt_en"), "Görselin İngilizce açıklaması",
                   "The picture's English description", ALT_MAX)

    audience = body.get("audience")
    if audience not in AUDIENCES:
        raise Refused("Açılışın kime gösterileceğini seç.", "Choose who the opening is shown to.")
    roles, unit_ids, person_ids = [], [], []
    if audience == "groups":
        roles = [r for r in ROLES if r in (body.get("roles") or [])]
        if not roles:
            raise Refused("En az bir rol seç.", "Choose at least one role.")
        unit_ids = sorted({int(u) for u in body.get("unit_ids") or []})
        if len(unit_ids) > UNITS_MAX:
            raise Refused(f"En çok {UNITS_MAX} birim seçilebilir.",
                          f"At most {UNITS_MAX} units can be chosen.")
    if audience == "people":
        person_ids = sorted({int(p) for p in body.get("person_ids") or []})
        if not person_ids:
            raise Refused("En az bir kişi seç.", "Choose at least one person.")
        if len(person_ids) > PEOPLE_MAX:
            raise Refused(f"En çok {PEOPLE_MAX} kişi seçilebilir.",
                          f"At most {PEOPLE_MAX} people can be chosen.")

    repeat = body.get("repeat") or "once"
    if repeat not in REPEATS:
        raise Refused("Ne sıklıkla gösterileceğini seç.", "Choose how often it is shown.")

    return {"title_tr": title_tr, "body_tr": body_tr, "title_en": title_en, "body_en": body_en,
            "animation": animation, "palette": palette, "link": link,
            "button_tr": button_tr if link else None, "button_en": button_en if link else None,
            "image_alt_tr": alt_tr, "image_alt_en": alt_en, "audience": audience,
            "roles": roles, "unit_ids": unit_ids, "person_ids": person_ids, "repeat": repeat,
            "must_confirm": bool(body.get("must_confirm")), "active": bool(body.get("active"))}


def state_of(active: bool, starts_at, ends_at, now) -> str:
    """off: switched off; scheduled: to come; live: shown now; ended: over."""
    if not active:
        return "off"
    if starts_at > now:
        return "scheduled"
    if ends_at is not None and ends_at <= now:
        return "ended"
    return "live"


# ---------------------------------------------------------------------------
# Who sees what
# ---------------------------------------------------------------------------

# Shown now.
LIVE = " o.active AND o.starts_at <= now() AND (o.ends_at IS NULL OR o.ends_at > now())"

# Meant for the person p, whatever they have already seen.
FOR_PERSON = (
    " (o.audience IN ('everyone', 'signed_in')"
    "  OR (o.audience = 'groups' AND p.role::text = ANY(o.roles)"
    "      AND (NOT EXISTS (SELECT 1 FROM app.opening_unit ou WHERE ou.opening_id = o.id)"
    "           OR EXISTS (SELECT 1 FROM app.opening_unit ou"
    "                      JOIN app.unit cu ON cu.id = ou.unit_id"
    "                      JOIN app.unit pu ON pu.path <@ cu.path"
    "                      WHERE ou.opening_id = o.id AND pu.id = p.unit_id)))"
    "  OR (o.audience = 'people' AND EXISTS (SELECT 1 FROM app.opening_person op"
    "                                        WHERE op.opening_id = o.id AND op.person_id = p.id)))")

# Not shown to them yet as often as it is meant to be: a notice to confirm
# until it is confirmed; "once" until it is seen; "once a day" when it was
# not seen today. At each visit, always: the browser keeps it to one showing
# a visit.
DUE = (
    " CASE WHEN o.must_confirm THEN s.confirmed_at IS NULL"
    "      WHEN o.repeat = 'once' THEN s.opening_id IS NULL"
    "      WHEN o.repeat = 'daily' THEN s.opening_id IS NULL"
    f"          OR (s.last_seen_at AT TIME ZONE '{LOCAL_TZ}')::date"
    f"             < (now() AT TIME ZONE '{LOCAL_TZ}')::date"
    "      ELSE true END")

ORDER = " ORDER BY o.must_confirm DESC, (o.animation = 'alert') DESC, o.starts_at DESC, o.id DESC"

COLUMNS = ("o.id, o.title_tr, o.body_tr, o.title_en, o.body_en, o.animation, o.palette,"
           " o.image_sha256, o.image_alt_tr, o.image_alt_en, o.button_tr, o.button_en, o.link,"
           " o.repeat, o.must_confirm")


def _shown(r) -> dict:
    return {"id": r[0], "title_tr": r[1], "body_tr": r[2], "title_en": r[3], "body_en": r[4],
            "animation": r[5], "palette": r[6],
            "image": case_images.version_of(bytes(r[7])) if r[7] is not None else None,
            "image_alt_tr": r[8], "image_alt_en": r[9], "button_tr": r[10], "button_en": r[11],
            "link": r[12], "repeat": r[13], "must_confirm": r[14]}


def due_for(conn: psycopg.Connection, person_id: int) -> list[dict]:
    """The openings to greet this person with now, in the order they come."""
    rows = conn.execute(
        f"SELECT {COLUMNS} FROM app.opening o JOIN app.person p ON p.id = %s"
        " LEFT JOIN app.opening_seen s ON s.opening_id = o.id AND s.person_id = p.id"
        f" WHERE {LIVE} AND {FOR_PERSON} AND {DUE}{ORDER} LIMIT %s",
        (person_id, AT_ONCE)).fetchall()
    return [_shown(r) for r in rows]


def for_visitors(conn: psycopg.Connection) -> list[dict]:
    """The openings meant for everyone, shown now, for a visitor's browser to
    choose from by what it has already shown."""
    rows = conn.execute(
        f"SELECT {COLUMNS} FROM app.opening o WHERE {LIVE} AND o.audience = 'everyone'{ORDER}"
        " LIMIT %s", (AT_ONCE,)).fetchall()
    return [_shown(r) for r in rows]


def meant_for(conn: psycopg.Connection, opening_id: int, person_id: int) -> bool:
    """Whether this opening is shown now and meant for this person."""
    return conn.execute(
        "SELECT EXISTS (SELECT 1 FROM app.opening o JOIN app.person p ON p.id = %s"
        f"               WHERE o.id = %s AND {LIVE} AND {FOR_PERSON})",
        (person_id, opening_id)).fetchone()[0]


def for_everyone_now(conn: psycopg.Connection, opening_id: int) -> bool:
    return conn.execute(
        f"SELECT EXISTS (SELECT 1 FROM app.opening o WHERE o.id = %s AND {LIVE}"
        "               AND o.audience = 'everyone')", (opening_id,)).fetchone()[0]


def mark_seen(conn: psycopg.Connection, opening_id: int, person_id: int,
              confirmed: bool) -> None:
    """The person saw the opening, or confirmed reading it. A confirmation
    is not another sighting."""
    conn.execute(
        "INSERT INTO app.opening_seen (opening_id, person_id, confirmed_at)"
        " VALUES (%(o)s, %(p)s, CASE WHEN %(c)s THEN now() END)"
        " ON CONFLICT (opening_id, person_id) DO UPDATE SET last_seen_at = now(),"
        "     times = app.opening_seen.times + CASE WHEN %(c)s THEN 0 ELSE 1 END,"
        "     confirmed_at = coalesce(app.opening_seen.confirmed_at, EXCLUDED.confirmed_at)",
        {"o": opening_id, "p": person_id, "c": confirmed})


def count_visitor(conn: psycopg.Connection, opening_id: int) -> None:
    conn.execute("UPDATE app.opening SET visitor_views = visitor_views + 1 WHERE id = %s",
                 (opening_id,))


def reach(conn: psycopg.Connection, chosen: dict) -> int:
    """How many accounts in use the audience takes in now."""
    audience = chosen["audience"]
    where, params = "", {}
    if audience == "groups":
        where = " AND p.role::text = ANY(%(roles)s)"
        params["roles"] = chosen["roles"]
        if chosen["unit_ids"]:
            where += (" AND EXISTS (SELECT 1 FROM app.unit cu JOIN app.unit pu ON pu.path <@ cu.path"
                      "             WHERE cu.id = ANY(%(units)s) AND pu.id = p.unit_id)")
            params["units"] = chosen["unit_ids"]
    elif audience == "people":
        where = " AND p.id = ANY(%(people)s)"
        params["people"] = chosen["person_ids"]
    return conn.execute("SELECT count(*) FROM app.person p WHERE p.status = 'active'" + where,
                        params).fetchone()[0]


# ---------------------------------------------------------------------------
# The picture
# ---------------------------------------------------------------------------

def check_image(data: bytes) -> tuple[str, int, int]:
    if not data:
        raise Refused("Dosya boş.", "The file is empty.")
    if len(data) > IMAGE_MAX_BYTES:
        raise Refused("Görsel en çok 2 MB olabilir.", "A picture can be at most 2 MB.")
    media_type, width, height = case_images.sniff(data)
    if max(width, height) > IMAGE_MAX_SIDE:
        raise Refused(f"Görselin kenarları en çok {IMAGE_MAX_SIDE} piksel olabilir.",
                      f"A picture's sides can be at most {IMAGE_MAX_SIDE} pixels.")
    if min(width, height) < IMAGE_MIN_SIDE:
        raise Refused(f"Görselin kısa kenarı en az {IMAGE_MIN_SIDE} piksel olmalı.",
                      f"A picture's shorter side must be at least {IMAGE_MIN_SIDE} pixels.")
    return media_type, width, height


def store_image(conn: psycopg.Connection, opening_id: int, data: bytes) -> dict:
    """Keep a picture for an opening, in place of any it had. Returns the
    storage key of the one it replaces, which the caller drops once the change
    is committed."""
    media_type, width, height = check_image(data)
    data = case_images.strip_metadata(data, media_type)
    if case_images.sniff(data) != (media_type, width, height):
        raise Refused("Yalnızca PNG, JPEG ya da WebP biçiminde bir görsel yüklenebilir.",
                      "Only a PNG, JPEG or WebP picture can be uploaded.")
    digest = hashlib.sha256(data).digest()
    key = (f"opening-images/{opening_id}-{digest.hex()[:16]}"
           f".{case_images.EXTENSION[media_type]}")
    old = conn.execute("SELECT image_key FROM app.opening WHERE id = %s", (opening_id,)).fetchone()
    storage.put(key, data)
    try:
        conn.execute(
            "UPDATE app.opening SET image_key = %s, image_type = %s, image_sha256 = %s"
            " WHERE id = %s", (key, media_type, digest, opening_id))
    except psycopg.Error:
        if not old or old[0] != key:
            storage.drop(key)
        raise
    return {"version": case_images.version_of(digest), "bytes": len(data), "width": width,
            "height": height, "sha256": digest.hex(),
            "replaced": old[0] if old and old[0] and old[0] != key else None}


def remove_image(conn: psycopg.Connection, opening_id: int) -> str | None:
    row = conn.execute(
        "UPDATE app.opening o SET image_key = NULL, image_type = NULL, image_sha256 = NULL"
        " FROM (SELECT image_key FROM app.opening WHERE id = %s) old"
        " WHERE o.id = %s AND old.image_key IS NOT NULL RETURNING old.image_key",
        (opening_id, opening_id)).fetchone()
    return row[0] if row else None


def image_of(conn: psycopg.Connection, opening_id: int):
    """(bytes, media type, version) of an opening's picture, or None."""
    row = conn.execute("SELECT image_key, image_type, image_sha256 FROM app.opening"
                       " WHERE id = %s AND image_key IS NOT NULL", (opening_id,)).fetchone()
    if row is None:
        return None
    try:
        return storage.fetch(row[0]), row[1], case_images.version_of(bytes(row[2]))
    except storage.NotStored:
        return None
