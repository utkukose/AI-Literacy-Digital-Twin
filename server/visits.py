"""Visits: the record of the pages opened, and the number of visitors.

Every opening of a page of the platform is written down for a year (migration
034): when, the network address it came from, the country that address belongs
to, the page and the name the browser gives itself. The full administrators
read it to look into misuse; nothing in it names a person or ties a visit to an
account. The record is the platform's own: a page opened in the demo is written
to it too, under the demo's name, and the demo never shows it.

The sign-in page shows how many visitors there have been today and in all. A
visitor is an address and a browser together, counted once a day, so nothing is
kept in the browser for it. The numbers of each day are kept as numbers alone
and stay when the record of a visit is deleted.

The country comes from DB-IP's free country database (CC BY 4.0), read from a
file on the server, so an address goes nowhere else for it. Without the file
the record has no country and nothing else changes.
"""

from __future__ import annotations

import ipaddress
import logging
import re
import threading
import time
from datetime import datetime, timezone
from pathlib import Path

import psycopg

try:
    import maxminddb
except ImportError:          # the record then has no country, and nothing else changes
    maxminddb = None

log = logging.getLogger("yazem.visits")

# What a missing, cut-short or foreign file raises when it is opened or read.
_GEO_ERRORS = (OSError, ValueError, RuntimeError)

# The newest of the country files here is used. A release brings its own as
# dbip-country-lite.mmdb; a month's file downloaded on the server is kept
# beside it under its own name, so the next release does not overwrite it.
GEO_DIR = Path(__file__).resolve().parent / "geo"
GEO_CREDIT = {"text": "IP Geolocation by DB-IP", "href": "https://db-ip.com"}

# Kept a year unless the retention rule says otherwise.
KEEP_DAYS = 365
# Rows one address may add to the record in an hour. Past that its visits are
# still counted but not written down, so the record cannot be flooded. On the
# campus network many people reach the internet through the same address, so
# the share is a generous one.
WRITTEN_PER_HOUR = 600
# Past this many in an hour from one address the database is left alone and the
# answer carries the numbers last read, so a flood costs the server nothing.
COUNTED_PER_HOUR = 3000
AGENT_MAX = 300
PAGE_MAX = 40
PAGE_SHAPE = re.compile(r"[a-z0-9][a-z0-9/_-]{0,47}")
HOME = "ana-sayfa"

# Days in Türkiye's time.
TODAY_SQL = "(now() AT TIME ZONE 'Europe/Istanbul')::date"
DAY_START_SQL = "((%(day)s)::date)::timestamp AT TIME ZONE 'Europe/Istanbul'"

_geo_lock = threading.Lock()
_geo_reader = None
_geo_tried = False

_tidy_lock = threading.Lock()
_tidied_at: float | None = None


def address(raw: str | None) -> str | None:
    """The address a request came from, as the record keeps it, or none when
    there is no address to keep. An IPv4 address carried in IPv6 is kept as
    IPv4."""
    if not raw:
        return None
    try:
        ip = ipaddress.ip_address(raw.strip())
    except ValueError:
        return None
    if ip.version == 6 and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    return str(ip)


def page_name(raw: str | None, in_demo: bool = False) -> str:
    """The page as the record names it: the route after "#", in small letters,
    or the home page."""
    name = re.sub(r"[^a-z0-9/_-]+", "-", (raw or "").strip().lower())
    name = re.sub(r"^[^a-z0-9]+", "", name)[:PAGE_MAX].rstrip("/-_") or HOME
    if in_demo:
        name = "demo" if name == HOME else f"demo/{name}"[:PAGE_MAX + 5]
    return name if PAGE_SHAPE.fullmatch(name) else HOME


def agent(raw: str | None) -> str:
    """The name the browser gives itself, cut to a length the record keeps."""
    return "".join(ch for ch in (raw or "") if ch.isprintable())[:AGENT_MAX]


def _geo():
    """The newest country database, opened once; none when there is no file or
    the reader is not installed."""
    global _geo_reader, _geo_tried
    with _geo_lock:
        if not _geo_tried:
            _geo_tried = True
            _geo_reader = _newest_geo()
        return _geo_reader


def _newest_geo():
    if maxminddb is None:
        log.warning("country database not opened (no reader): visits have no country")
        return None
    best, best_at = None, -1
    for path in sorted(GEO_DIR.glob("*.mmdb")):
        try:
            reader = maxminddb.open_database(str(path))
            made = int(getattr(reader.metadata(), "build_epoch", 0) or 0)
        except _GEO_ERRORS as exc:
            log.warning("country database not opened (%s: %s)", path.name, type(exc).__name__)
            continue
        if made > best_at:
            if best is not None:
                best.close()
            best, best_at = reader, made
        else:
            reader.close()
    if best is None:
        log.warning("country database not opened (no readable file in server/%s):"
                    " visits have no country", GEO_DIR.name)
    return best


def country_of(ip: str | None) -> str | None:
    """The two-letter code of the country an address belongs to. The file from
    DB-IP's own site and the one packaged for npm store it differently, and
    both are read."""
    reader = _geo()
    if reader is None or not ip:
        return None
    try:
        found = reader.get(ip) or {}
    except _GEO_ERRORS:
        return None
    code = found.get("country_code") or (found.get("country") or {}).get("iso_code")
    return code.upper() if isinstance(code, str) and re.fullmatch(r"[A-Za-z]{2}", code) else None


def geo_built() -> str | None:
    """When the country database was made, as a date."""
    reader = _geo()
    if reader is None:
        return None
    try:
        stamp = reader.metadata().build_epoch
    except AttributeError:
        return None
    return datetime.fromtimestamp(stamp, timezone.utc).date().isoformat()


def record(conn: psycopg.Connection, ip: str, page: str, browser: str, write: bool) -> None:
    """One page opened: written down when write is true, and counted. The
    caller commits."""
    day = conn.execute(f"SELECT {TODAY_SQL}").fetchone()[0]
    seen = conn.execute(
        "SELECT 1 FROM app.visit WHERE ip = %(ip)s AND user_agent = %(ua)s"
        f" AND at >= {DAY_START_SQL} LIMIT 1",
        {"ip": ip, "ua": browser, "day": day}).fetchone()
    if write:
        conn.execute("INSERT INTO app.visit (ip, country, page, user_agent)"
                     " VALUES (%s, %s, %s, %s)", (ip, country_of(ip), page, browser))
    # An address over its hourly share has been counted already.
    new = 0 if (seen or not write) else 1
    conn.execute(
        "INSERT INTO app.visit_day AS d (day, visitors, visits) VALUES (%s, %s, 1)"
        " ON CONFLICT (day) DO UPDATE SET visitors = d.visitors + EXCLUDED.visitors,"
        "                                 visits = d.visits + 1", (day, new))


def counts(conn: psycopg.Connection) -> dict:
    """Visitors today and in all."""
    today, total = conn.execute(
        f"SELECT coalesce((SELECT visitors FROM app.visit_day WHERE day = {TODAY_SQL}), 0),"
        "        coalesce((SELECT sum(visitors) FROM app.visit_day), 0)").fetchone()
    return {"today": int(today), "total": int(total)}


def keep_days(conn: psycopg.Connection) -> int:
    row = conn.execute("SELECT keep_days FROM app.retention_rule"
                       " WHERE category = 'visit_log'").fetchone()
    return int(row[0]) if row else KEEP_DAYS


def tidy(conn: psycopg.Connection, every: float = 3600) -> int | None:
    """Delete the visits older than the retention period, at most once an hour
    in this process, so the record keeps to its year even where the nightly
    retention run is not set up. The caller commits."""
    global _tidied_at
    with _tidy_lock:
        now = time.monotonic()
        if _tidied_at is not None and now - _tidied_at < every:
            return None
        _tidied_at = now
    gone = conn.execute("DELETE FROM app.visit WHERE at < now() - make_interval(days => %s)",
                        (keep_days(conn),))
    return gone.rowcount


def _like(text: str) -> str:
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def listing(conn: psycopg.Connection, needle: str = "", limit: int = 100) -> list[dict]:
    """The newest visits first. A two-letter search is a country, anything else
    the beginning of an address or of a page."""
    where, params = [], {"take": limit}
    needle = needle.strip()
    if re.fullmatch(r"[A-Za-z]{2}", needle):
        where.append("v.country = %(country)s")
        params["country"] = needle.upper()
    elif needle:
        where.append("(host(v.ip) LIKE %(q)s || '%%' OR v.page LIKE %(q)s || '%%')")
        params["q"] = _like(needle.lower())
    rows = conn.execute(
        "SELECT v.at, host(v.ip), v.country, v.page, v.user_agent FROM app.visit v"
        + (" WHERE " + " AND ".join(where) if where else "")
        + " ORDER BY v.at DESC, v.id DESC LIMIT %(take)s", params).fetchall()
    return [{"at": at.isoformat(), "ip": ip, "country": country, "page": page, "agent": ua}
            for at, ip, country, page, ua in rows]


def summary(conn: psycopg.Connection) -> dict:
    """Today and the last fortnight in numbers, and the countries the addresses
    of the last seven days belong to."""
    shown = counts(conn)
    visits_today, addresses_today = conn.execute(
        f"SELECT coalesce((SELECT visits FROM app.visit_day WHERE day = {TODAY_SQL}), 0),"
        f"       (SELECT count(DISTINCT ip) FROM app.visit"
        f"         WHERE at >= ({TODAY_SQL})::timestamp AT TIME ZONE 'Europe/Istanbul')"
        ).fetchone()
    days = conn.execute(
        f"SELECT day, visitors, visits FROM app.visit_day WHERE day > {TODAY_SQL} - 14"
        " ORDER BY day DESC").fetchall()
    countries = conn.execute(
        "SELECT country, count(DISTINCT ip) AS n FROM app.visit"
        " WHERE at > now() - interval '7 days' GROUP BY country"
        " ORDER BY n DESC, country NULLS LAST LIMIT 8").fetchall()
    # The day the count began, which the total runs from.
    first = conn.execute("SELECT min(day) FROM app.visit_day").fetchone()[0]
    return {**shown, "visits_today": int(visits_today), "addresses_today": int(addresses_today),
            "first_day": first.isoformat() if first else None,
            "days": [{"day": d.isoformat(), "visitors": v, "visits": n} for d, v, n in days],
            "countries": [{"country": c, "addresses": n} for c, n in countries]}
