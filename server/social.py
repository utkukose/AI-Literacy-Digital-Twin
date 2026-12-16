"""The university's and the centre's social media accounts, named in the text a
person shares.

An administrator enters the accounts in the panel. The text of a share card
names the accounts of the platform it is shared on, as they are at that
moment, followed by the tags the panel sets for each language. An account left
empty is left out of the text.

On X and Instagram an account is named by its user name, which becomes a
mention by itself. On LinkedIn and Facebook a page is named as it is written
there; the person picks it from the suggestions when they write the post.
"""

from __future__ import annotations

import re
from urllib.parse import urlsplit

import psycopg
from psycopg.types.json import Json

# The key in app.platform_setting.
KEY = "social_accounts"
ACCOUNTS = ("sdu", "yazem")
PLATFORMS = ("linkedin", "x", "instagram", "facebook")

# The tags under a post, until the panel sets others.
HASHTAGS = {"tr": "#YapayZekaOkuryazarlığı #SDÜ #YAZEM", "en": "#AILiteracy #SDU #AIARC"}
TAGS_MAX = 6
TAG_MAX = 60
NAME_MAX = 80

# A user name as each platform allows it.
_USER = {
    "x": re.compile(r"[A-Za-z0-9_]{1,15}"),
    "instagram": re.compile(r"[A-Za-z0-9._]{1,30}"),
}
# A page named as it is written: letters of any language, digits, spaces and a
# few marks; no line breaks, quotes or angle brackets.
_PAGE = re.compile(r"[\w][\w .,&'’()\-]{0,78}[\w.)]?", re.UNICODE)
_TAG = re.compile(r"\w{1,%d}" % TAG_MAX, re.UNICODE)
# Where a pasted link to an account points.
_HOSTS = {"x": ("x.com", "twitter.com"), "instagram": ("instagram.com",),
          "facebook": ("facebook.com", "fb.com"), "linkedin": ("linkedin.com",)}


class Refused(ValueError):
    """A value the panel turns down, with the field and the reason in Turkish
    and in English."""

    def __init__(self, field: str, tr: str, en: str):
        super().__init__(tr)
        self.field, self.tr, self.en = field, tr, en

    def text(self, locale: str) -> str:
        return self.en if locale == "en" else self.tr


def defaults() -> dict:
    return {"accounts": {a: {p: "" for p in PLATFORMS} for a in ACCOUNTS},
            "hashtags": dict(HASHTAGS)}


def read(conn: psycopg.Connection) -> dict:
    """The accounts and tags in use, with the default tags where none were
    set, and when they were last changed."""
    out = defaults()
    row = conn.execute("SELECT value, updated_at FROM app.platform_setting WHERE key = %s",
                       (KEY,)).fetchone()
    if row is not None and isinstance(row[0], dict):
        stored = row[0]
        for a in ACCOUNTS:
            for p in PLATFORMS:
                value = ((stored.get("accounts") or {}).get(a) or {}).get(p)
                if isinstance(value, str):
                    out["accounts"][a][p] = value
        for lang in HASHTAGS:
            value = (stored.get("hashtags") or {}).get(lang)
            if isinstance(value, str):
                out["hashtags"][lang] = value
    out["updated_at"] = row[1].isoformat() if row is not None else None
    return out


def _from_link(platform: str, text: str) -> str | None:
    """The user name in a link to an account, for a link pasted in place of
    the name."""
    if "://" not in text and not text.lower().startswith(("www.", *_HOSTS[platform])):
        return None
    parts = urlsplit(text if "://" in text else f"https://{text}")
    host = (parts.hostname or "").lower().removeprefix("www.").removeprefix("m.")
    if host not in _HOSTS[platform]:
        return ""
    path = [p for p in parts.path.split("/") if p]
    return path[0] if path else ""


def clean_account(platform: str, field: str, text: str | None) -> str:
    """An account as the text names it: '@name', or '' when left empty."""
    text = " ".join((text or "").split())
    if not text:
        return ""
    if platform in _USER:
        name = _from_link(platform, text)
        if name is None:
            name = text.removeprefix("@")
        if not _USER[platform].fullmatch(name or ""):
            if platform == "x":
                raise Refused(field, "X kullanıcı adı harf, rakam ve alt çizgiden oluşur, en çok 15"
                                     " karakterdir: Ör. @kullanici_adi",
                              "An X user name is made of letters, digits and underscores, at most"
                              " 15 characters: e.g. @user_name")
            raise Refused(field, "Instagram kullanıcı adı harf, rakam, nokta ve alt çizgiden oluşur,"
                                 " en çok 30 karakterdir: Ör. @kullanici.adi",
                          "An Instagram user name is made of letters, digits, full stops and"
                          " underscores, at most 30 characters: e.g. @user.name")
        return f"@{name}"
    if _from_link(platform, text) is not None:
        raise Refused(field, "Bağlantı yerine sayfanın adını yaz: Ör. @Süleyman Demirel"
                             " Üniversitesi",
                      "Write the page's name rather than a link: e.g. @Süleyman Demirel University")
    name = text.removeprefix("@").strip()
    if len(name) > NAME_MAX or not _PAGE.fullmatch(name):
        raise Refused(field, "Sayfa adı harf, rakam, boşluk ve nokta, virgül, kısa çizgi gibi"
                             f" işaretlerden oluşur, en çok {NAME_MAX} karakterdir.",
                      "A page's name is made of letters, digits, spaces and marks such as full"
                      f" stops, commas and hyphens, at most {NAME_MAX} characters.")
    return f"@{name}"


def clean_tags(field: str, text: str | None) -> str:
    """Tags as the text writes them: '#One #Two', each once."""
    words = [w.lstrip("#") for w in re.split(r"[\s,;]+", text or "") if w.strip("#")]
    tags: list[str] = []
    for w in words:
        if not _TAG.fullmatch(w):
            raise Refused(field, f"Bir etiket harf, rakam ve alt çizgiden oluşur, en çok {TAG_MAX}"
                                 f" karakterdir: “#{w}”",
                          f"A tag is made of letters, digits and underscores, at most {TAG_MAX}"
                          f" characters: “#{w}”")
        if w.casefold() not in (t.casefold() for t in tags):
            tags.append(w)
    if len(tags) > TAGS_MAX:
        raise Refused(field, f"En çok {TAGS_MAX} etiket eklenebilir.",
                      f"At most {TAGS_MAX} tags can be added.")
    return " ".join(f"#{t}" for t in tags)


def clean(body: dict) -> dict:
    """What the panel sent, as it is kept. Refused names the first field that
    cannot be kept."""
    accounts = body.get("accounts") or {}
    hashtags = body.get("hashtags") or {}
    return {
        "accounts": {a: {p: clean_account(p, f"{a}.{p}", (accounts.get(a) or {}).get(p))
                         for p in PLATFORMS} for a in ACCOUNTS},
        "hashtags": {lang: clean_tags(f"hashtags.{lang}", hashtags.get(lang)) for lang in HASHTAGS},
    }


def write(conn: psycopg.Connection, value: dict) -> None:
    conn.execute(
        "INSERT INTO app.platform_setting (key, value, updated_at) VALUES (%s, %s, now())"
        " ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
        (KEY, Json(value)))
