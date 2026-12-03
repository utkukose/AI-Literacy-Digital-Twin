"""Requests for sign-in codes: their numbers, which code of an address counts,
and the record of what became of each one.

Every request gets a request number, two letters and three digits, which the
sign-in page shows and the e-mail repeats, so that two code e-mails are never
mixed up. Only the newest code of an address opens a session: a new request
voids the codes asked for before it. A code still unused a while after it went
out is sent once more, the same code, and lapses as before, fifteen minutes
after it was asked for.

What became of each request is kept for thirty days (migration 033) for the
full administrators: the address, encrypted as an account's is, when the code
went out and went out again, whether it was used, voided by a newer request or
ran out, and the requests the platform turned down, with the reason. The code
itself is never kept. The functions here leave committing to the caller.
"""

from __future__ import annotations

import re
import secrets
from datetime import datetime

import psycopg

import mailer

# Letters and digits that are not taken for one another, and that read the
# same in Turkish and in English: no B, G, I, L, O, Q, S, V, W, X, Z, no 0 or 1.
LETTERS = "ACDEFHJKMNPRTUY"
DIGITS = "23456789"
REQUEST_SHAPE = re.compile(r"[A-Za-z]{2,3}[2-9]{3,4}")
ADDRESS_SHAPE = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")

OUTCOMES = ("code", "domain", "address_limit", "ip_limit", "daily_limit", "held_back")
STATUSES = ("sending", "waiting", "used", "refused_on_use", "superseded", "blocked",
            "expired", "failed") + OUTCOMES[1:]

# Where a request stands. A code that was used, failed or was voided stays so;
# one stopped by wrong codes or past its time is over; the rest wait.
STATUS_SQL = """CASE
    WHEN s.outcome <> 'code' THEN s.outcome
    WHEN s.used_at IS NOT NULL AND s.refused IS NOT NULL THEN 'refused_on_use'
    WHEN s.used_at IS NOT NULL THEN 'used'
    WHEN s.failed_at IS NOT NULL THEN 'failed'
    WHEN s.superseded_at IS NOT NULL THEN 'superseded'
    WHEN s.wrong_codes >= %(max_wrong)s THEN 'blocked'
    WHEN s.expires_at <= now() THEN 'expired'
    WHEN s.sent_at IS NULL THEN 'sending'
    ELSE 'waiting' END"""


def _number(letters: int, digits: int) -> str:
    return ("".join(secrets.choice(LETTERS) for _ in range(letters))
            + "".join(secrets.choice(DIGITS) for _ in range(digits)))


def record(conn: psycopg.Connection, purpose: str, address: str, digest: bytes,
           outcome: str, expires_at: datetime | None = None) -> str:
    """Write one request down under a number of its own, and return the
    number. A number is never reused while the record is kept; should two
    letters and three digits run short, the numbers grow longer."""
    address = address.strip().lower()
    domain = address.rsplit("@", 1)[-1]
    sealed = mailer.encrypt_email(address)
    for letters, digits in ((2, 3),) * 40 + ((3, 3),) * 40 + ((3, 4),) * 40:
        number = _number(letters, digits)
        row = conn.execute(
            "INSERT INTO identity.sign_in_request"
            " (request_id, purpose, email_hash, email_enc, domain, outcome, expires_at)"
            " VALUES (%s, %s, %s, %s, %s, %s, %s)"
            " ON CONFLICT (request_id) DO NOTHING RETURNING id",
            (number, purpose, digest, sealed, domain, outcome, expires_at)).fetchone()
        if row is not None:
            return number
    raise RuntimeError("no request number is free")


def issue(conn: psycopg.Connection, purpose: str, address: str, digest: bytes,
          code_hash: bytes, expires_at: datetime) -> tuple[str, int]:
    """A new code for an address. The codes asked for before it stop counting,
    and the request is written down. Returns the request number and the
    code's row."""
    supersede(conn, digest)
    number = record(conn, purpose, address, digest, "code", expires_at)
    row_id = conn.execute(
        "INSERT INTO identity.verification_code"
        " (email_hash, code_hash, purpose, expires_at, request_id)"
        " VALUES (%s, %s, %s, %s, %s) RETURNING id",
        (digest, code_hash, purpose, expires_at, number)).fetchone()[0]
    return number, row_id


def supersede(conn: psycopg.Connection, digest: bytes) -> None:
    """The address's codes still open no longer open a session."""
    conn.execute(
        "WITH old AS ("
        "  UPDATE identity.verification_code SET superseded_at = now()"
        "   WHERE email_hash = %s AND consumed_at IS NULL AND superseded_at IS NULL"
        "     AND expires_at > now()"
        "  RETURNING request_id)"
        " UPDATE identity.sign_in_request SET superseded_at = now()"
        "  WHERE request_id IN (SELECT request_id FROM old)", (digest,))


def _set(conn: psycopg.Connection, number: str | None, sql: str, *args) -> None:
    if number:
        conn.execute(f"UPDATE identity.sign_in_request SET {sql} WHERE request_id = %s",
                     (*args, number))


def sent(conn: psycopg.Connection, number: str | None) -> None:
    _set(conn, number, "sent_at = coalesce(sent_at, now())")


def failed(conn: psycopg.Connection, number: str | None, what: str) -> None:
    _set(conn, number, "failed_at = now(), failure = %s", what)


def resent(conn: psycopg.Connection, number: str | None) -> None:
    _set(conn, number, "resent_at = now(), resend_failure = NULL")


def not_resent(conn: psycopg.Connection, number: str | None, why: str) -> None:
    _set(conn, number, "resend_failure = %s", why)


def used(conn: psycopg.Connection, number: str | None, refused: str | None = None) -> None:
    _set(conn, number, "used_at = now(), refused = %s", refused)


def wrong_code(conn: psycopg.Connection, digest: bytes) -> None:
    """A wrong code was typed for the address: counted on its newest code."""
    conn.execute(
        "UPDATE identity.sign_in_request SET wrong_codes = wrong_codes + 1"
        " WHERE request_id = (SELECT request_id FROM identity.verification_code"
        "                      WHERE email_hash = %s AND consumed_at IS NULL"
        "                        AND superseded_at IS NULL"
        "                      ORDER BY created_at DESC, id DESC LIMIT 1)", (digest,))


def why_not(conn: psycopg.Connection, digest: bytes, code_hash: bytes) -> str:
    """Why a code that opens nothing was refused, for the person who typed it:
    a code of an earlier request, one whose time ran out, or a wrong one."""
    row = conn.execute(
        "SELECT superseded_at IS NOT NULL, expires_at <= now()"
        " FROM identity.verification_code"
        " WHERE email_hash = %s AND code_hash = %s AND consumed_at IS NULL"
        " ORDER BY created_at DESC, id DESC LIMIT 1", (digest, code_hash)).fetchone()
    if row is None:
        return "code_invalid"
    return "code_superseded" if row[0] else "code_expired" if row[1] else "code_invalid"


# The code may go out again only while it is still worth it: unused, the
# newest of its address, not sent twice already, not stopped by wrong codes,
# valid for a while longer, and with no code of the address used since it was
# asked for.
_RESEND_DUE = (
    " WHERE vc.id = %(id)s AND vc.consumed_at IS NULL AND vc.superseded_at IS NULL"
    "   AND vc.resent_at IS NULL AND vc.attempts < %(max_wrong)s"
    "   AND vc.expires_at > now() + make_interval(secs => %(min_left)s)"
    "   AND NOT EXISTS (SELECT 1 FROM identity.verification_code o"
    "                    WHERE o.email_hash = vc.email_hash"
    "                      AND o.consumed_at >= vc.created_at)")


def resend_due(conn: psycopg.Connection, row_id: int, max_wrong: int, min_left: float) -> bool:
    return conn.execute(
        "SELECT 1 FROM identity.verification_code vc" + _RESEND_DUE,
        {"id": row_id, "max_wrong": max_wrong, "min_left": min_left}).fetchone() is not None


def claim_resend(conn: psycopg.Connection, row_id: int, max_wrong: int,
                 min_left: float) -> float | None:
    """Mark the code as going out again, if it still may, and return the
    seconds it has left; None when it may not. Only one call wins."""
    row = conn.execute(
        "UPDATE identity.verification_code vc SET resent_at = now()" + _RESEND_DUE
        + " RETURNING extract(epoch FROM vc.expires_at - now())",
        {"id": row_id, "max_wrong": max_wrong, "min_left": min_left}).fetchone()
    return float(row[0]) if row else None


def unclaim_resend(conn: psycopg.Connection, row_id: int) -> None:
    """The second sending did not happen, so it is not counted as mail sent."""
    conn.execute("UPDATE identity.verification_code SET resent_at = NULL WHERE id = %s",
                 (row_id,))


# ---------------------------------------------------------------------------
# The record, as the full administrators read it
# ---------------------------------------------------------------------------

_COLUMNS = ("request_id", "purpose", "domain", "requested_at", "outcome", "status",
            "expires_at", "sent_at", "resent_at", "failure", "resend_failure",
            "superseded_at", "used_at", "refused", "wrong_codes", "account")


def _address(blob) -> str | None:
    try:
        return mailer.decrypt_email(bytes(blob))
    except ValueError:
        return None


def listing(conn: psycopg.Connection, max_wrong: int, *, status: str | None = None,
            search: str | None = None, digest_of=None, limit: int = 100,
            scan: int = 20000) -> list[dict]:
    """The newest requests first. A search finds a request number, a whole
    address (through its hash) or a part of an address (by reading the
    addresses, which are decrypted here and nowhere else)."""
    where, params = ["true"], {"max_wrong": max_wrong}
    if status:
        where.append(f"({STATUS_SQL}) = %(status)s")
        params["status"] = status
    needle = (search or "").strip()
    part = None
    if needle and REQUEST_SHAPE.fullmatch(needle):
        where.append("s.request_id = %(number)s")
        params["number"] = needle.upper()
    elif needle and ADDRESS_SHAPE.fullmatch(needle) and digest_of is not None:
        where.append("s.email_hash = %(digest)s")
        params["digest"] = digest_of(needle)
    elif needle:
        part = needle.lower()
    params["take"] = scan if part else limit
    rows = conn.execute(
        f"SELECT s.request_id, s.purpose, s.domain, s.requested_at, s.outcome,"
        f"       {STATUS_SQL}, s.expires_at, s.sent_at, s.resent_at, s.failure,"
        f"       s.resend_failure, s.superseded_at, s.used_at, s.refused, s.wrong_codes,"
        f"       EXISTS (SELECT 1 FROM identity.person_email e"
        f"                WHERE e.email_hash = s.email_hash), s.email_enc"
        f"  FROM identity.sign_in_request s WHERE {' AND '.join(where)}"
        f" ORDER BY s.requested_at DESC, s.id DESC LIMIT %(take)s", params).fetchall()
    out = []
    for r in rows:
        address = _address(r[-1])
        if part and (address is None or part not in address):
            continue
        out.append({**dict(zip(_COLUMNS, r[:-1])), "address": address})
        if len(out) >= limit:
            break
    return out


def summary(conn: psycopg.Connection, max_wrong: int) -> dict:
    """The last day at a glance: requests by where they stand, how many codes
    went out a second time and how many of those were used after it, and the
    same by domain, with how long the used codes took."""
    params = {"max_wrong": max_wrong}
    counts = dict(conn.execute(
        f"SELECT {STATUS_SQL} AS st, count(*) FROM identity.sign_in_request s"
        f" WHERE s.requested_at > now() - interval '1 day' GROUP BY st", params).fetchall())
    domains = conn.execute(
        "SELECT s.domain, count(*), count(*) FILTER (WHERE s.outcome = 'code'),"
        "       count(s.used_at), count(s.resent_at),"
        "       count(*) FILTER (WHERE s.used_at > s.resent_at),"
        "       percentile_cont(0.5) WITHIN GROUP"
        "         (ORDER BY extract(epoch FROM s.used_at - s.requested_at))"
        "  FROM identity.sign_in_request s"
        " WHERE s.requested_at > now() - interval '1 day'"
        " GROUP BY s.domain ORDER BY count(*) DESC, s.domain LIMIT 12").fetchall()
    total = conn.execute(
        "SELECT count(*), count(s.resent_at), count(*) FILTER (WHERE s.used_at > s.resent_at)"
        "  FROM identity.sign_in_request s"
        " WHERE s.requested_at > now() - interval '1 day'").fetchone()
    return {
        "requests": total[0], "resent": total[1], "used_after_resend": total[2],
        "statuses": counts,
        "domains": [{"domain": d[0], "requests": d[1], "codes": d[2], "used": d[3],
                     "resent": d[4], "used_after_resend": d[5],
                     "median_seconds": None if d[6] is None else round(float(d[6]))}
                    for d in domains],
    }
