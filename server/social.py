"""What the text of a shared card says, and which accounts and tags it names.

An administrator sets these in the panel:

* the university's and the centre's accounts on X and Instagram, where a user
  name written in a post becomes a mention by itself. LinkedIn and Facebook
  turn a name written in the text into nothing, so no account is kept for
  them;
* the tags under every post, in each language, and the tags added only on one
  platform (LinkedIn, X, Instagram, Facebook);
* the sentences of the text: what was earned, the twin's level and its
  strongest area, and the line naming the centre and the platform. A sentence
  left empty is the platform's own.

The text of a card made after a change says what the panel says then. An
account left empty is left out of the text.
"""

from __future__ import annotations

import re
from urllib.parse import urlsplit

import psycopg
from psycopg.types.json import Json

# The key in app.platform_setting.
KEY = "social_accounts"
ACCOUNTS = ("sdu", "yazem")
# The platforms where an account is named in the text.
PLATFORMS = ("x", "instagram")
# The platforms a text is written for, beside the one for anywhere.
TAG_PLATFORMS = ("linkedin", "x", "instagram", "facebook")
LANGS = ("tr", "en")

# The tags under a post, until the panel sets others.
HASHTAGS = {"tr": "#YapayZekaOkuryazarlığı #SDÜ #YAZEM", "en": "#AILiteracy #SDU #AIARC"}
TAGS_MAX = 6
TAG_MAX = 60

# The sentences of the text, and the words in braces each may use. The share
# window fills them in: {n} the level's number, {name} the level's or the
# award's name, {area} an area, {tier} the area's level, {group} a medal's
# group.
TEXT_KEYS = {
    "level": ("n", "name"),
    "tier": ("area", "tier"),
    "mark": ("name",),
    "medal": ("group", "name"),
    "contest": ("name",),
    "twin": ("n", "name"),
    "twin_best": ("area",),
    "source": (),
    "source_x": (),
}
TEXT_MAX = 240
TEXTS = {
    "tr": {
        "level": "Yapay zekâ okuryazarlığında {n}. seviyeye ulaştım: {name}.",
        "tier": "{area} alanında {tier} seviyesine ulaştım.",
        "mark": "Nadir işaret kazandım: “{name}”.",
        "medal": "{group} kazandım: “{name}”.",
        "contest": "Yarışma rozeti kazandım: “{name}”.",
        "twin": "Yapay zekâ okuryazarlığı dijital ikizim {n}. seviyede: {name}.",
        "twin_best": "En güçlü alanım: {area}.",
        "source": "SDÜ Yapay Zeka Uygulama ve Araştırma Merkezi (YAZEM) · SDÜ Yapay Zeka"
                  " Okuryazarlığı - Kampüs İkizi Platformu",
        "source_x": "SDÜ YAZEM · SDÜ Yapay Zeka Okuryazarlığı - Kampüs İkizi Platformu",
    },
    "en": {
        "level": "I reached level {n} in AI literacy: {name}.",
        "tier": "I reached the {tier} level in {area}.",
        "mark": "I earned a rare mark: “{name}”.",
        "medal": "I earned a {group}: “{name}”.",
        "contest": "I earned a contest badge: “{name}”.",
        "twin": "My AI literacy digital twin is at level {n}: {name}.",
        "twin_best": "My strongest area: {area}.",
        "source": "SDÜ Artificial Intelligence Application and Research Center (AIARC) · SDÜ AI"
                  " Literacy - Campus Twin Platform",
        "source_x": "SDU AIARC · SDÜ AI Literacy - Campus Twin Platform",
    },
}

# A user name as each platform allows it.
_USER = {
    "x": re.compile(r"[A-Za-z0-9_]{1,15}"),
    "instagram": re.compile(r"[A-Za-z0-9._]{1,30}"),
}
_TAG = re.compile(r"\w{1,%d}" % TAG_MAX, re.UNICODE)
_BRACED = re.compile(r"\{([^{}]*)\}")
_CONTROL = re.compile(r"[\x00-\x1f\x7f]")
# Where a pasted link to an account points.
_HOSTS = {"x": ("x.com", "twitter.com"), "instagram": ("instagram.com",)}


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
            "hashtags": dict(HASHTAGS),
            "platform_tags": {p: "" for p in TAG_PLATFORMS},
            "texts": {lang: {k: "" for k in TEXT_KEYS} for lang in LANGS}}


def read(conn: psycopg.Connection) -> dict:
    """What the panel set: the accounts, the tags (the platform's own where
    none were set), the sentences (empty where the platform's own is used),
    the platform's own sentences, and when this was last changed. Accounts
    kept for LinkedIn and Facebook before they were dropped are not read."""
    out = defaults()
    row = conn.execute("SELECT value, updated_at FROM app.platform_setting WHERE key = %s",
                       (KEY,)).fetchone()
    stored = row[0] if row is not None and isinstance(row[0], dict) else {}

    def text_at(*path):
        value = stored
        for key in path:
            value = value.get(key) if isinstance(value, dict) else None
        return value if isinstance(value, str) else None

    for a in ACCOUNTS:
        for p in PLATFORMS:
            value = text_at("accounts", a, p)
            if value is not None:
                out["accounts"][a][p] = value
    for lang in LANGS:
        value = text_at("hashtags", lang)
        if value is not None:
            out["hashtags"][lang] = value
        for k in TEXT_KEYS:
            value = text_at("texts", lang, k)
            if value is not None:
                out["texts"][lang][k] = value
    for p in TAG_PLATFORMS:
        value = text_at("platform_tags", p)
        if value is not None:
            out["platform_tags"][p] = value
    out["text_defaults"] = {lang: dict(TEXTS[lang]) for lang in LANGS}
    out["updated_at"] = row[1].isoformat() if row is not None else None
    return out


def in_use(conn: psycopg.Connection) -> dict:
    """What a share window needs: the accounts, the tags, and each sentence
    as it is said now, the platform's own where the panel set none."""
    out = read(conn)
    return {"accounts": out["accounts"], "hashtags": out["hashtags"],
            "platform_tags": out["platform_tags"],
            "texts": {lang: {k: out["texts"][lang][k] or TEXTS[lang][k] for k in TEXT_KEYS}
                      for lang in LANGS}}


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


def clean_text(key: str, field: str, text: str | None) -> str:
    """One sentence of the text, on one line, using only the words in braces
    it may use; '' for the platform's own."""
    text = " ".join(_CONTROL.sub(" ", text or "").split())
    if not text:
        return ""
    if len(text) > TEXT_MAX:
        raise Refused(field, f"Bir paylaşım cümlesi en çok {TEXT_MAX} karakter olabilir.",
                      f"A sentence of the text can be at most {TEXT_MAX} characters long.")
    allowed = TEXT_KEYS[key]
    for word in _BRACED.findall(text):
        if word not in allowed:
            if allowed:
                listed = ", ".join("{" + w + "}" for w in allowed)
                raise Refused(field, f"“{{{word}}}” bu cümlede kullanılamaz. Kullanılabilenler:"
                                     f" {listed}",
                              f"“{{{word}}}” cannot be used in this sentence. These can: {listed}")
            raise Refused(field, f"“{{{word}}}” bu cümlede kullanılamaz. Bu cümle süslü parantez"
                                 " içinde bir ad almaz.",
                          f"“{{{word}}}” cannot be used in this sentence. It takes no word in"
                          " braces.")
    return text


def clean(body: dict) -> dict:
    """What the panel sent, as it is kept. Refused names the first field that
    cannot be kept."""
    accounts = body.get("accounts") or {}
    hashtags = body.get("hashtags") or {}
    platform_tags = body.get("platform_tags") or {}
    texts = body.get("texts") or {}
    return {
        "accounts": {a: {p: clean_account(p, f"{a}.{p}", (accounts.get(a) or {}).get(p))
                         for p in PLATFORMS} for a in ACCOUNTS},
        "hashtags": {lang: clean_tags(f"hashtags.{lang}", hashtags.get(lang)) for lang in LANGS},
        "platform_tags": {p: clean_tags(f"platform_tags.{p}", platform_tags.get(p))
                          for p in TAG_PLATFORMS},
        "texts": {lang: {k: clean_text(k, f"texts.{lang}.{k}", (texts.get(lang) or {}).get(k))
                         for k in TEXT_KEYS} for lang in LANGS},
    }


def write(conn: psycopg.Connection, value: dict) -> None:
    conn.execute(
        "INSERT INTO app.platform_setting (key, value, updated_at) VALUES (%s, %s, now())"
        " ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
        (KEY, Json(value)))
