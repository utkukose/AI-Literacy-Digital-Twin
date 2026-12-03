"""E-mail from the administration to the people on the platform.

A full administrator writes an e-mail and chooses who gets it: everyone, the
people in chosen roles and units, or people picked one by one. The list of
recipients is fixed when the e-mail is sent, and the messages go out in the
background through the same university relay as the sign-in codes.

Codes come first. Each minute the e-mails take only what the codes have left
of the relay's minute, and never more than a few. Over a day they take at most
their own share of the day's mail, so codes always find room, and a large
e-mail goes on by itself over the following days.

A person can turn these e-mails off in their profile. The choice is read again
when each message's turn comes, so an e-mail on its way is not sent to someone
who said no in the meantime, nor to an account closed or suspended since.
"""

from __future__ import annotations

import logging
import os
import threading
import time
from datetime import timedelta

import psycopg
from psycopg.types.json import Json

import mailer

log = logging.getLogger("yazem")

# The day's mail for the platform's account, shared with the sign-in codes and
# read from the same setting.
MAIL_DAILY_LIMIT = int(os.environ.get("YAZEM_MAIL_DAILY_LIMIT", "450"))
# How many messages the relay takes from the account in a minute. Exchange
# takes 5 by default from an account that signs in to send.
MAIL_PER_MINUTE = int(os.environ.get("YAZEM_MAIL_PER_MINUTE", "5"))
# What the e-mails may use of that, in a minute and in a day. Unset, the day's
# share is half of the day's mail.
BULK_PER_MINUTE = int(os.environ.get("YAZEM_BULK_PER_MINUTE", "3"))
BULK_DAILY_LIMIT = int(os.environ.get("YAZEM_BULK_DAILY_LIMIT") or MAIL_DAILY_LIMIT // 2)

# A message the relay turns back for now is tried again after these waits, in
# seconds. After the last one it is given up.
RETRY_WAITS = (60, 300, 900, 3600)
# A message taken for sending is held this long, so that a round cut short
# while sending does not leave it to be taken again at once.
CLAIM_HOLD = timedelta(minutes=10)
# Seconds between rounds.
EVERY = 10.0

SUBJECT_MIN, SUBJECT_MAX = 3, 150
BODY_MAX = 5000
ROLES = ("student", "academic", "admin_staff")

# Who may get anything: an account in use, with an address whose domain is open.
ELIGIBLE = (" FROM app.person p"
            " JOIN identity.person_email e ON e.person_id = p.id"
            " JOIN app.email_domain_rule dr ON dr.domain = e.domain AND dr.is_active"
            " WHERE p.status = 'active'")


class Refused(ValueError):
    """What is wrong with an e-mail or its audience, in both languages."""

    def __init__(self, tr: str, en: str):
        super().__init__(en)
        self.tr, self.en = tr, en

    def text(self, locale: str) -> str:
        return self.en if locale == "en" else self.tr


# ---------------------------------------------------------------------------
# What is sent, and to whom
# ---------------------------------------------------------------------------

def _subject(text: str | None) -> str:
    return " ".join((text or "").split())


def _body(text: str | None) -> str:
    """Line breaks of any kind made one, control characters other than line
    breaks and tabs dropped, spaces at the ends of lines and of the text cut."""
    text = (text or "").replace("\r\n", "\n").replace("\r", "\n")
    text = "".join(ch for ch in text if ch in "\n\t" or (ord(ch) >= 32 and ord(ch) != 127))
    return "\n".join(line.rstrip() for line in text.split("\n")).strip()


def clean(subject: str | None, body: str | None, subject_en: str | None = None,
          body_en: str | None = None) -> dict:
    """The e-mail as it is stored, or why it cannot be sent. The English
    version is optional, but its subject and text come together."""
    s, b = _subject(subject), _body(body)
    se, be = _subject(subject_en), _body(body_en)
    if not SUBJECT_MIN <= len(s) <= SUBJECT_MAX:
        raise Refused(f"Konu {SUBJECT_MIN} ile {SUBJECT_MAX} karakter arasında olmalı.",
                      f"The subject must be {SUBJECT_MIN} to {SUBJECT_MAX} characters long.")
    if not b:
        raise Refused("E-postanın metni boş olamaz.", "The text cannot be empty.")
    if len(b) > BODY_MAX:
        raise Refused(f"Metin en çok {BODY_MAX} karakter olabilir.",
                      f"The text can be at most {BODY_MAX} characters long.")
    if bool(se) != bool(be):
        raise Refused("İngilizce sürümün konusu ve metni birlikte yazılır.",
                      "The English version needs both a subject and a text.")
    if se and not SUBJECT_MIN <= len(se) <= SUBJECT_MAX:
        raise Refused(f"İngilizce konu {SUBJECT_MIN} ile {SUBJECT_MAX} karakter arasında olmalı.",
                      f"The English subject must be {SUBJECT_MIN} to {SUBJECT_MAX} characters long.")
    if len(be) > BODY_MAX:
        raise Refused(f"İngilizce metin en çok {BODY_MAX} karakter olabilir.",
                      f"The English text can be at most {BODY_MAX} characters long.")
    return {"subject_tr": s, "body_tr": b, "subject_en": se or None, "body_en": be or None}


def audience_of(chosen: dict) -> dict:
    """The audience as it is stored: one of everyone, roles within units (no
    unit chosen: every unit) or people picked one by one."""
    mode = chosen.get("mode")
    if mode == "all":
        return {"mode": "all"}
    if mode == "groups":
        roles = [r for r in ROLES if r in (chosen.get("roles") or [])]
        if not roles:
            raise Refused("En az bir rol seç.", "Choose at least one role.")
        units = sorted({int(u) for u in chosen.get("unit_ids") or []})
        return {"mode": "groups", "roles": roles, "unit_ids": units}
    if mode == "people":
        people = sorted({int(p) for p in chosen.get("person_ids") or []})
        if not people:
            raise Refused("En az bir kişi seç.", "Choose at least one person.")
        return {"mode": "people", "person_ids": people}
    raise Refused("Alıcıları seç.", "Choose who gets the e-mail.")


def _filter(audience: dict) -> tuple[str, dict]:
    """The audience as a condition on ELIGIBLE. A unit stands for itself and
    every unit under it."""
    if audience["mode"] == "groups":
        sql, params = " AND p.role::text = ANY(%(roles)s)", {"roles": audience["roles"]}
        if audience["unit_ids"]:
            sql += (" AND EXISTS (SELECT 1 FROM app.unit pu"
                    "             JOIN app.unit cu ON cu.id = ANY(%(units)s)"
                    "             WHERE pu.id = p.unit_id AND pu.path <@ cu.path)")
            params["units"] = audience["unit_ids"]
        return sql, params
    if audience["mode"] == "people":
        return " AND p.id = ANY(%(people)s)", {"people": audience["person_ids"]}
    return "", {}


def count(conn: psycopg.Connection, chosen: dict) -> dict:
    """How many people the e-mail would reach, and how many more it would but
    for their having turned these e-mails off."""
    sql, params = _filter(audience_of(chosen))
    reach, declined = conn.execute(
        "SELECT count(*) FILTER (WHERE NOT p.bulk_mail_opt_out),"
        "       count(*) FILTER (WHERE p.bulk_mail_opt_out)" + ELIGIBLE + sql,
        params).fetchone()
    return {"count": reach, "opted_out": declined}


def create(conn: psycopg.Connection, admin_user_id: int, content: dict,
           chosen: dict) -> dict:
    """Store the e-mail and its recipients as they are now. The caller
    commits; nothing is sent before it does."""
    audience = audience_of(chosen)
    sql, params = _filter(audience)
    campaign_id = conn.execute(
        "INSERT INTO app.mail_campaign"
        " (subject_tr, body_tr, subject_en, body_en, audience, created_by)"
        " VALUES (%(subject_tr)s, %(body_tr)s, %(subject_en)s, %(body_en)s, %(audience)s, %(by)s)"
        " RETURNING id",
        {**content, "audience": Json(audience), "by": admin_user_id}).fetchone()[0]
    total = conn.execute(
        "INSERT INTO app.mail_recipient (campaign_id, person_id)"
        " SELECT %(campaign)s, p.id" + ELIGIBLE + sql + " AND NOT p.bulk_mail_opt_out",
        {**params, "campaign": campaign_id}).rowcount
    if not total:
        raise Refused("Seçilenler arasında e-posta gönderilebilecek kimse yok.",
                      "Nobody among those chosen can be sent an e-mail.")
    return {"id": campaign_id, "total": total, "audience": audience}


def cancel(conn: psycopg.Connection, campaign_id: int, admin_user_id: int) -> int | None:
    """Stop what has not gone yet. What went stays sent. None when there is no
    such e-mail. The caller commits."""
    row = conn.execute(
        "UPDATE app.mail_campaign SET cancelled_at = coalesce(cancelled_at, now()),"
        "       cancelled_by = coalesce(cancelled_by, %s)"
        " WHERE id = %s RETURNING id", (admin_user_id, campaign_id)).fetchone()
    if row is None:
        return None
    return conn.execute(
        "UPDATE app.mail_recipient SET state = 'cancelled'"
        " WHERE campaign_id = %s AND state = 'pending'", (campaign_id,)).rowcount


def campaigns(conn: psycopg.Connection, locale: str = "tr", limit: int = 50) -> list[dict]:
    """The e-mails sent, the newest first, with how far each has got."""
    rows = conn.execute(
        "SELECT c.id, c.subject_tr, c.body_tr, c.subject_en, c.body_en, c.audience,"
        "       c.created_at, c.cancelled_at, coalesce(pp.full_name, pp.username::text),"
        "       count(r.person_id),"
        "       count(r.person_id) FILTER (WHERE r.state = 'sent'),"
        "       count(r.person_id) FILTER (WHERE r.state = 'pending'),"
        "       count(r.person_id) FILTER (WHERE r.state = 'failed'),"
        "       count(r.person_id) FILTER (WHERE r.state = 'skipped'),"
        "       count(r.person_id) FILTER (WHERE r.state = 'cancelled'),"
        "       max(r.sent_at)"
        " FROM app.mail_campaign c"
        " JOIN app.admin_user au ON au.id = c.created_by"
        " LEFT JOIN identity.person_profile pp ON pp.person_id = au.person_id"
        " LEFT JOIN app.mail_recipient r ON r.campaign_id = c.id"
        " GROUP BY c.id, pp.full_name, pp.username"
        " ORDER BY c.created_at DESC, c.id DESC LIMIT %s", (limit,)).fetchall()
    unit_ids = {u for r in rows for u in (r[5].get("unit_ids") or [])}
    names = {}
    if unit_ids:
        column = "coalesce(name_en, name_tr)" if locale == "en" else "name_tr"
        names = dict(conn.execute(f"SELECT id, {column} FROM app.unit WHERE id = ANY(%s)",
                                  (sorted(unit_ids),)).fetchall())
    out = []
    for r in rows:
        audience = dict(r[5])
        if audience.get("unit_ids"):
            audience["units"] = [names.get(u, f"#{u}") for u in audience["unit_ids"]]
        if audience.get("person_ids") is not None:
            # The panel needs how many were picked, not who they were.
            audience = {"mode": "people", "people": len(audience.pop("person_ids"))}
        pending = r[11]
        state = "sending" if pending else ("cancelled" if r[7] else "done")
        out.append({
            "id": r[0], "subject": r[1], "body": r[2], "subject_en": r[3], "body_en": r[4],
            "audience": audience, "created_at": r[6].isoformat(),
            "cancelled_at": r[7].isoformat() if r[7] else None, "by": r[8],
            "total": r[9], "sent": r[10], "pending": pending, "failed": r[12],
            "skipped": r[13], "cancelled": r[14],
            "last_sent_at": r[15].isoformat() if r[15] else None, "state": state,
        })
    return out


def pace(conn: psycopg.Connection) -> dict:
    """The pace the e-mails go at, and how much of the day's share is used."""
    sent_today, pending = conn.execute(
        "SELECT count(*) FILTER (WHERE state = 'sent' AND sent_at > now() - interval '1 day'),"
        "       count(*) FILTER (WHERE state = 'pending')"
        " FROM app.mail_recipient").fetchone()
    return {"per_minute": max(0, min(BULK_PER_MINUTE, MAIL_PER_MINUTE)),
            "per_day": BULK_DAILY_LIMIT, "mail_per_day": MAIL_DAILY_LIMIT,
            "sent_today": sent_today, "pending": pending}


# ---------------------------------------------------------------------------
# Sending
# ---------------------------------------------------------------------------

def _room(conn: psycopg.Connection) -> int:
    """How many messages this round may send: what the minute and the day
    leave once the codes, sent once or twice, are counted, within the e-mails'
    own share."""
    day_mail, minute_mail, day_codes, minute_codes = conn.execute(
        "SELECT (SELECT count(*) FROM app.mail_recipient"
        "         WHERE state = 'sent' AND sent_at > now() - interval '1 day'),"
        "       (SELECT count(*) FROM app.mail_recipient"
        "         WHERE last_try_at > now() - interval '1 minute'),"
        "       (SELECT count(*) + count(resent_at) FROM identity.verification_code"
        "         WHERE created_at > now() - interval '1 day'),"
        "       (SELECT count(*) FILTER (WHERE created_at > now() - interval '1 minute')"
        "             + count(*) FILTER (WHERE resent_at > now() - interval '1 minute')"
        "          FROM identity.verification_code"
        "         WHERE created_at > now() - interval '1 day')").fetchone()
    return max(0, min(BULK_PER_MINUTE - minute_mail,
                      MAIL_PER_MINUTE - minute_codes - minute_mail,
                      BULK_DAILY_LIMIT - day_mail,
                      MAIL_DAILY_LIMIT - day_codes - day_mail))


def step(conn: psycopg.Connection, cfg: mailer.MailConfig | None = None) -> int:
    """One round: send what is due, as far as the minute and the day allow.
    Returns how many messages the relay took."""
    # A transaction of its own, so that now() is the time of this round.
    conn.commit()
    room = _room(conn)
    due = room > 0 and conn.execute(
        "SELECT 1 FROM app.mail_recipient r"
        " JOIN app.mail_campaign c ON c.id = r.campaign_id AND c.cancelled_at IS NULL"
        " WHERE r.state = 'pending' AND r.next_try_at <= now() LIMIT 1").fetchone()
    conn.commit()
    if not due:
        return 0
    cfg = cfg or mailer.MailConfig.from_env()
    claimed = conn.execute(
        "UPDATE app.mail_recipient r SET next_try_at = now() + %(hold)s,"
        "       last_try_at = now(), tries = r.tries + 1"
        " FROM (SELECT rr.campaign_id, rr.person_id FROM app.mail_recipient rr"
        "        JOIN app.mail_campaign c ON c.id = rr.campaign_id AND c.cancelled_at IS NULL"
        "       WHERE rr.state = 'pending' AND rr.next_try_at <= now()"
        "       ORDER BY rr.next_try_at, rr.campaign_id, rr.person_id"
        "       LIMIT %(room)s FOR UPDATE OF rr SKIP LOCKED) d"
        " WHERE r.campaign_id = d.campaign_id AND r.person_id = d.person_id"
        " RETURNING r.campaign_id, r.person_id, r.tries",
        {"hold": CLAIM_HOLD, "room": room}).fetchall()
    conn.commit()
    sent = 0
    for i, (campaign_id, person_id, tries) in enumerate(claimed):
        outcome = _send_one(conn, campaign_id, person_id, tries, cfg)
        conn.commit()
        if outcome == "sent":
            sent += 1
        elif outcome == "later":
            # The relay asked to wait: the rest of the round waits a minute
            # without the try counting against them.
            for c, p, _ in claimed[i + 1:]:
                conn.execute(
                    "UPDATE app.mail_recipient SET next_try_at = now() + interval '1 minute',"
                    "       tries = tries - 1"
                    " WHERE campaign_id = %s AND person_id = %s AND state = 'pending'", (c, p))
            conn.commit()
            break
    return sent


def _set(conn: psycopg.Connection, campaign_id: int, person_id: int, **fields) -> None:
    columns = ", ".join(f"{k} = %({k})s" for k in fields)
    conn.execute(f"UPDATE app.mail_recipient SET {columns}"
                 " WHERE campaign_id = %(c)s AND person_id = %(p)s",
                 {**fields, "c": campaign_id, "p": person_id})


def _send_one(conn: psycopg.Connection, campaign_id: int, person_id: int, tries: int,
              cfg: mailer.MailConfig) -> str:
    row = conn.execute(
        "SELECT e.email_enc, p.locale::text, c.subject_tr, c.body_tr, c.subject_en, c.body_en,"
        "       p.status::text, p.bulk_mail_opt_out, coalesce(dr.is_active, false)"
        " FROM app.mail_campaign c CROSS JOIN app.person p"
        " LEFT JOIN identity.person_email e ON e.person_id = p.id"
        " LEFT JOIN app.email_domain_rule dr ON dr.domain = e.domain"
        " WHERE c.id = %s AND p.id = %s", (campaign_id, person_id)).fetchone()
    reason = (None if row is None else
              "opted_out" if row[7] else
              "inactive" if row[6] != "active" else
              "no_address" if row[0] is None else
              "domain_closed" if not row[8] else None)
    if row is None or reason:
        _set(conn, campaign_id, person_id, state="skipped", last_error=reason or "gone")
        return "skipped"
    try:
        address = mailer.decrypt_email(bytes(row[0]))
    except Exception:                       # noqa: BLE001 - an unreadable address
        _set(conn, campaign_id, person_id, state="skipped", last_error="no_address")
        return "skipped"
    english = row[1] == "en" and row[4] is not None
    subject, body = (row[4], row[5]) if english else (row[2], row[3])
    locale = "en" if english else "tr"
    try:
        mailer.send_message(mailer.build_mail(cfg, address, subject, body, locale,
                                              f"yazem-mail-{campaign_id}"), cfg)
    except Exception as exc:                # noqa: BLE001 - any relay failure
        what = mailer.failure(exc)
        if mailer.is_temporary(exc) and tries <= len(RETRY_WAITS):
            wait = RETRY_WAITS[tries - 1]
            _set(conn, campaign_id, person_id, last_error=what,
                 next_try_at=_later(conn, wait))
            log.warning("mail %s not sent to one person: %s, trying again in %d s",
                        campaign_id, what, wait)
            return "later"
        _set(conn, campaign_id, person_id, state="failed", last_error=what)
        log.warning("mail %s not sent to one person: %s", campaign_id, what)
        return "failed"
    _set(conn, campaign_id, person_id, state="sent", sent_at=_now(conn),
         sent_locale=locale, last_error=None)
    return "sent"


def _now(conn: psycopg.Connection):
    return conn.execute("SELECT now()").fetchone()[0]


def _later(conn: psycopg.Connection, seconds: float):
    return conn.execute("SELECT now() + make_interval(secs => %s)", (seconds,)).fetchone()[0]


def send_test(address: str, content: dict, cfg: mailer.MailConfig | None = None) -> None:
    """The e-mail as people will get it, to one address: in Turkish and, when
    it has one, in English. Failures are logged, without the address."""
    versions = [("tr", content["subject_tr"], content["body_tr"])]
    if content.get("subject_en"):
        versions.append(("en", content["subject_en"], content["body_en"]))
    try:
        cfg = cfg or mailer.MailConfig.from_env()
        for locale, subject, body in versions:
            mailer.send_message(mailer.build_mail(cfg, address, subject, body, locale,
                                                  "yazem-mail-test"), cfg)
    except Exception as exc:                # noqa: BLE001 - any relay failure
        log.warning("test mail not sent: %s", mailer.failure(exc))


_started = threading.Lock()
_thread: threading.Thread | None = None


def start_in_background(dsn: str, every: float = EVERY) -> threading.Thread:
    """Send in the background: a round every few seconds, each on a
    connection of its own, for as long as the platform runs."""
    global _thread
    with _started:
        if _thread is not None:
            return _thread

        def run():
            while True:
                try:
                    with psycopg.connect(dsn, connect_timeout=5) as conn:
                        step(conn)
                except Exception as exc:    # noqa: BLE001 - the platform keeps running
                    log.warning("mail round failed: %s", type(exc).__name__)
                time.sleep(every)

        _thread = threading.Thread(target=run, name="yazem-mail", daemon=True)
        _thread.start()
        return _thread
