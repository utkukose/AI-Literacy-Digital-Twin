"""The back office: who works in the panel or writes cases, and the super
administrator who decides it.

Administrators and editors can see the answers, so they stay off the ranking,
out of every figure the platform shares, and what they solve is a test run that
changes nothing (migration 032 keeps app.person.staff in step with their roles).

One address, YAZEM_SUPER_ADMIN, belongs to the super administrator: a full
administrator whenever they sign in, whom nobody can demote, and the only one
who gives and takes the other administrators' and editors' roles. Without it,
roles are given with a command, as before.
"""

from __future__ import annotations

import hashlib
import hmac
import os

import psycopg

import mailer

PANEL_ROLES = ("yazem_admin", "yazem_editor", "viewer")
CASE_ROLES = ("contributor", "reviewer")


def super_address() -> str:
    return os.environ.get("YAZEM_SUPER_ADMIN", "").strip().lower()


def super_digest() -> bytes | None:
    """The keyed hash of the super administrator's address, as accounts keep
    theirs, or None when there is none."""
    address = super_address()
    if not address:
        return None
    return hmac.new(mailer.email_hash_key(), address.encode(), hashlib.sha256).digest()


def super_person(conn: psycopg.Connection) -> int | None:
    """The super administrator's account, once they have signed in."""
    digest = super_digest()
    if digest is None:
        return None
    row = conn.execute("SELECT person_id FROM identity.person_email WHERE email_hash = %s",
                       (digest,)).fetchone()
    return row[0] if row else None


def is_super(conn: psycopg.Connection, person_id: int) -> bool:
    return person_id is not None and super_person(conn) == person_id


def ensure_super(conn: psycopg.Connection, person_id: int) -> None:
    """The super administrator is a full administrator, whatever the role
    table said. The caller commits."""
    conn.execute(
        "INSERT INTO app.admin_user AS au (person_id, admin_role) VALUES (%s, 'yazem_admin')"
        " ON CONFLICT (person_id) DO UPDATE"
        "   SET admin_role = 'yazem_admin', revoked_at = NULL,"
        "       granted_at = CASE WHEN au.revoked_at IS NULL THEN au.granted_at ELSE now() END"
        " WHERE au.revoked_at IS NOT NULL OR au.admin_role <> 'yazem_admin'",
        (person_id,))


def role_of(conn: psycopg.Connection, person_id: int) -> str | None:
    """What a member of staff is, as the screens name it: super, admin,
    editor, viewer, reviewer or author. None for everyone else."""
    row = conn.execute(
        "SELECT p.staff, au.admin_role::text, ca.role::text FROM app.person p"
        " LEFT JOIN app.admin_user au ON au.person_id = p.id AND au.revoked_at IS NULL"
        " LEFT JOIN app.case_author ca ON ca.person_id = p.id AND ca.revoked_at IS NULL"
        " WHERE p.id = %s", (person_id,)).fetchone()
    if row is None or not row[0]:
        return None
    panel, case = row[1], row[2]
    if panel == "yazem_admin":
        return "super" if is_super(conn, person_id) else "admin"
    if panel == "yazem_editor":
        return "editor"
    if panel == "viewer":
        return "viewer"
    return "reviewer" if case == "reviewer" else "author"
