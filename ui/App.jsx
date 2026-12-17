import React, { useState, useEffect, useRef } from "react";

import StudentApp, { ContestScreen, ProfileScreen, ProfileStanding, SuspendedNotice }
  from "./StudentApp.jsx";
import CampusPlan from "./CampusPlan.jsx";
import AdminPanel from "./AdminPanel.jsx";
import CaseEditor from "./CaseEditor.jsx";
import Board from "./Board.jsx";
import About from "./About.jsx";
import { Avatar } from "./avatarArt.jsx";
import { AwardImage, awardSrc } from "./badgeArt.jsx";
import { ContestScene, SCENE_CSS, SCENE_TEXT, closingWords, timeLeft } from "./contestArt.jsx";
import { langHeaders, openingLang, pickLang, showLang } from "./language.js";
import { visitOnce } from "./apiClient.js";
import { arrivalNews, markNews, markPopped } from "./newsMarks.js";
import { newsIn } from "./newsText.js";
import { THEME_CSS, ThemeSwitch, THEME_PREFS } from "./theme.jsx";
import { darkness, sunPosition } from "./campusSky.js";
import { CREDITS } from "./credits.js";
import { openingKit } from "./opening.jsx";

/* ---------------------------------------------------------------------------
   The application.

   The shell that joins the screens into one system: a single URL, one
   session, and a bar that shows a person only what their role lets them open.

   Each screen is self-contained and handles its own data, so the shell decides
   which one is on screen and who is allowed to ask for it.
   --------------------------------------------------------------------------- */

/* Colours taken from the institution's own marks.
 *
 *   #E10613  the university seal's red, sampled from the crest
 *   #C00000  the centre's red, sampled from the AIARC wordmark
 *
 * The darker of the two is used for text, borders and filled buttons because
 * it clears 4.5:1 contrast on both the card and the page background. The seal
 * red is kept for the brighter accents: the badge, small highlights and the
 * crest itself. */
const PAPER = "var(--paper)", CARD = "var(--card)", LINE = "var(--line)";
const TEXT = "var(--text)", MUTED = "var(--muted)", ACCENT = "var(--accent)", BRAND = "var(--brand)";
const DISPLAY = "'Archivo', system-ui, sans-serif";
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

/* The marks, embedded so the shell is one file like every screen. */
const LOGO_AIARC = "data:image/png;base64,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";

const LOGO_SDU = "data:image/png;base64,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";

const TITLE = {
  tr: "SDÜ Yapay Zeka Okuryazarlığı - Kampüs İkizi Platformu",
  en: "SDÜ AI Literacy - Campus Twin Platform",
};

/* On a phone the bar carries one short line; the marks on either side say
   whose it is. */
const SHORT_TITLE = {
  tr: "Yapay Zeka Okuryazarlığı",
  en: "SDÜ AI Literacy",
};

const SUBTITLE = {
  tr: "Yapay Zeka Uygulama ve Araştırma Merkezi",
  en: "Artificial Intelligence Application and Research Center",
};

const ORG = {
  tr: {
    university: "Süleyman Demirel Üniversitesi",
    centre: "Yapay Zeka Uygulama ve Araştırma Merkezi",
    credits: CREDITS.tr.heading,
    people: CREDITS.tr.people,
  },
  en: {
    university: "Süleyman Demirel University",
    centre: "Artificial Intelligence Application and Research Center",
    credits: CREDITS.en.heading,
    people: CREDITS.en.people,
  },
};

/* The marks and the system's name above the bar. */
function Brand({ lang }) {
  return (
    <header style={S.brand}>
      <div style={S.brandInner} className="brand-inner">
        <img src={LOGO_AIARC} alt="SDÜ AIARC" style={S.brandWide} className="brand-logo" />
        <div style={S.brandText}>
          <div style={S.brandTitle}>
            <span className="brand-long">{TITLE[lang] ?? TITLE.tr}</span>
            <span className="brand-short">{SHORT_TITLE[lang] ?? SHORT_TITLE.tr}</span>
          </div>
          <div style={S.brandSub} className="brand-sub">{SUBTITLE[lang] ?? SUBTITLE.tr}</div>
        </div>
        <img src={LOGO_SDU} alt={(ORG[lang] ?? ORG.tr).university}
          style={S.brandSeal} className="brand-logo" />
      </div>
    </header>
  );
}

function LangSwitch({ lang, onLang, className = "nav-lang" }) {
  return (
    <div style={S.seg} className={className}>
      {["tr", "en"].map((l) => (
        <button key={l} onClick={() => onLang(l)} aria-pressed={lang === l}
          data-lang={l}
          style={{ ...S.segBtn, ...(lang === l ? S.segOn : null) }}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

/* The strip that carries the institution's name. Shown at the door and at the
   foot of every screen, so nobody has to wonder whose system this is. */
function Colophon({ lang, compact }) {
  const o = ORG[lang] ?? ORG.tr;
  return (
    <footer style={compact ? S.colophonCompact : S.colophon}>
      <div style={S.colophonMarks}>
        <img src={LOGO_AIARC} alt="SDÜ AIARC" style={S.markWide} />
        <img src={LOGO_SDU} alt={o.university} style={S.markSeal} />
      </div>
      <div style={S.colophonName}>
        {o.university}
        <span style={S.colophonSep}> · </span>
        {o.centre}
      </div>
      {!compact && (
        <div style={S.credits}>
          <div style={S.creditsCap}>{o.credits}</div>
          {o.people.map(([who, role]) => (
            <div key={who} style={S.creditRow}>
              <span style={S.creditName}>{who}</span>
              <span style={S.creditRole}>{role}</span>
            </div>
          ))}
        </div>
      )}
    </footer>
  );
}

/* `needs` is which permission the screen wants; `hash` is the address that
   reaches it.
 *
 * The management tab is in the bar only for those the server lets into the
 * panel. That is presentation only: every /admin endpoint checks the caller
 * server-side and answers 403 regardless of what the interface shows. */
const NAV = [
  // The person's own twin opens first; the cases are one tab along.
  { key: "twin", icon: "🌹", tr: "İkizim", en: "My twin", needs: null,
    hash: "" },
  { key: "cases", icon: "📅", tr: "Vakalar", en: "Cases", needs: null,
    hash: "vakalar" },
  { key: "map", icon: "🗺️", tr: "Kampüs", en: "Campus", needs: null,
    hash: "kampus" },
  { key: "board", icon: "🏅", tr: "Sıralama", en: "Ranking", needs: null,
    hash: "siralama" },
  // Shown while a contest is open to the person, about to open or just over.
  { key: "contest", icon: "🏆", tr: "Yarışma", en: "Contest", needs: "contests",
    hash: "yarisma" },
  // What a person earned, to share; staff earn nothing, so they do not see it.
  { key: "social", icon: "📤", tr: "Sosyal medya", en: "Social media", needs: "shares",
    hash: "sosyal-medya", short: { tr: "Sosyal", en: "Social" } },
  // A phone's bar shows the short name.
  { key: "write", icon: "✍️", tr: "Vaka Yazımı", en: "Write", needs: "author",
    hash: "vaka-yaz", short: { tr: "Yazım", en: "Write" } },
  // Open before signing in as well, from the sign-in page.
  { key: "about", icon: "🔬", tr: "Hakkında", en: "About", needs: null,
    hash: "hakkinda" },
  { key: "admin", icon: "🎛️", tr: "Yönetim", en: "Admin", needs: "admin",
    hash: "yonetim" },
  // Reached from the avatar at the right of the bar.
  { key: "profile", icon: "👤", tr: "Profilim", en: "Profile", needs: null,
    hash: "profil", unlisted: true },
];

/* A screen may carry more after its name: #vaka-yaz/12 opens draft 12 in the
   editor, so the panel can send a person straight to it, and #vaka/<case>
   opens a case on the cases screen, from the campus map or the twin. */
function screenForHash() {
  const h = (window.location.hash || "").replace(/^#/, "").toLowerCase().split("/")[0];
  if (h === "vaka") return "cases";
  return NAV.find((n) => n.hash && n.hash === h)?.key ?? null;
}

const FIRST = NAV[0].key;

/* The tabs a crowded bar lets go of (see CSS). */
const GIVE_WAY = { about: "nav-tab nav-about", profile: "nav-tab nav-profile" };

const T = {
  tr: { signOut: "Çıkış yap", loading: "Yükleniyor…",
        offline: "Sunucuya ulaşılamadı. Ekranlarda gezinebilirsin, ancak gördüğün veriler örnektir.",
        profile: "Profilin", waiting: "Onay bekleyen değişikliğin var",
        restricted: "Profilin onaylı değil",
        guide: "Kullanım rehberi",
        signIn: "Sisteme giriş", signInShort: "Giriş", toDoor: "Girişe dön" },
  en: { signOut: "Sign out", loading: "Loading…",
        offline: "No connection. You can look around, but the data is sample.",
        profile: "Your profile", waiting: "A change is waiting for approval",
        restricted: "Your profile is not approved",
        guide: "User guide",
        signIn: "Sign in", signInShort: "Sign in", toDoor: "Back to sign-in" },
};

/* What someone who has not signed in may look at, as /public/campus says it.
   Nothing until the server has said so. */
const CLOSED = { campus: false, twin: false, units: false, board: false };
/* The screens a visitor can open, each while its part is open; how the
   platform works can always be read. */
const VISITOR_TABS = { map: "campus", board: "board", about: null };

/* The demo's own words: its door and the strip across every screen in it. */
const D = {
  tr: {
    title: "Demo",
    lede: "Bu demo, platformun bir süredir kullanılan hâlini gösteriyor. Kişiler, sayılar ve cevaplar örnek olarak üretildi, hiçbiri gerçek bir kişiye ait değil.",
    since: "Açılış: {date}", people: "Kayıtlı kişi: {n}",
    password: "Demo parolası", passwordHint: "Parolayı platformun yöneticilerinden alabilirsin.",
    who: "Kimin gözünden bakmak istersin?",
    roles: { student: "Öğrenci", academic: "Akademisyen", admin_staff: "İdari personel",
             admin: "Yönetici" },
    about: { student: "Vakaları çözen ve dijital ikizi gelişen bir öğrenci.",
             academic: "Vakaları çözen ve sıralamada görünen bir akademisyen.",
             admin_staff: "Personele yönelik vakaları çözen bir çalışan.",
             admin: "Yönetim panelini ve Vaka Yazımı ekranını kullanan bir yönetici." },
    enter: "Demoya gir", entering: "Açılıyor…",
    wrong: "Parola yanlış.", tooMany: "Çok fazla deneme yapıldı. Bir saat sonra yeniden dene.",
    notReady: "Demo hazırlanıyor. Birkaç dakika sonra yeniden dene.",
    off: "Bu sunucuda demo açık değil.",
    strip: "Demo: Buradaki kişiler ve sayılar örnektir. Yaptığın değişiklikler gerçek platforma yansımaz.",
    switchRole: "Rol değiştir", leave: "Demodan çık",
  },
  en: {
    title: "Demo",
    lede: "This copy shows the platform after a stretch of use. The people, figures and answers are made up, and none of them belongs to a real person.",
    since: "Opened: {date}", people: "People registered: {n}",
    password: "Demo password", passwordHint: "The platform's administrators can give you the password.",
    who: "Whose eyes would you like to look through?",
    roles: { student: "Student", academic: "Academic", admin_staff: "Administrative staff",
             admin: "Administrator" },
    about: { student: "A student who solves cases and whose twin is growing.",
             academic: "An academic who solves cases and appears on the ranking.",
             admin_staff: "A member of staff who solves the cases meant for staff.",
             admin: "An administrator who uses the management panel and the case editor." },
    enter: "Enter the demo", entering: "Opening…",
    wrong: "Wrong password.", tooMany: "Too many tries. Try again in an hour.",
    notReady: "The demo is being prepared. Try again in a few minutes.",
    off: "The demo is not open on this server.",
    strip: "Demo: The people and figures here are made up. What you change does not reach the real platform.",
    switchRole: "Switch role", leave: "Leave the demo",
  },
};

/* Light or dark. Otomatik follows the sun over Isparta, so the page turns dark
   at the moment the campus map does; Açık and Koyu hold it. The choice is this
   browser's, not the account's, since a person may want different ones on a
   phone and a laptop. */
const THEME_KEY = "yazem.theme";

function storedTheme() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return THEME_PREFS.includes(v) ? v : "auto";
  } catch { return "auto"; }
}

function themeFor(pref, at = new Date()) {
  if (pref !== "auto") return pref;
  try { return darkness(sunPosition(at).altitude) > 0.5 ? "dark" : "light"; }
  catch { return "light"; }
}

/* The page and, on a phone, the browser's own bar around it. */
function paint(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#121417" : "#F3F4EF");
}

function useTheme() {
  const [pref, setPref] = useState(() => {
    const p = storedTheme();
    // Set before the first paint, so the page does not flash light at night.
    paint(themeFor(p));
    return p;
  });
  useEffect(() => {
    const apply = () => paint(themeFor(pref));
    apply();
    if (pref !== "auto") return undefined;
    const id = setInterval(apply, 60000);
    return () => clearInterval(id);
  }, [pref]);
  const choose = (next) => {
    try { localStorage.setItem(THEME_KEY, next); } catch { /* kept for this visit */ }
    setPref(next);
  };
  return [pref, choose];
}

/* Where this application is served from.
 *
 * With its own domain it is "/". Behind a path — http://SERVER_IP/yzokuryazarlik/
 * — it is "/yzokuryazarlik/", and every request has to carry that prefix or it
 * lands on whatever else is at the root of that host.
 *
 * Read from the page, so the same built bundle works wherever it is mounted.
 */
function appBase() {
  // <base href> when the deployment sets one, otherwise the directory the
  // page itself was served from.
  const tag = document.querySelector("base[href]");
  const from = tag ? tag.getAttribute("href") : window.location.pathname;
  const dir = from.endsWith("/") ? from : from.replace(/[^/]*$/, "");
  return dir === "/" ? "" : dir.replace(/\/$/, "");
}

const API = `${appBase()}/api`;

async function get(path) {
  const res = await fetch(`${API}${path}`, { credentials: "include", headers: langHeaders() });
  if (!res.ok) {
    let detail = null;
    try { detail = (await res.json())?.detail ?? null; } catch { /* no body */ }
    throw Object.assign(new Error(res.statusText), { status: res.status, detail });
  }
  return res.json();
}

/* Tells the account which language is on screen: a pick, or the browser's
   guess, which never replaces a pick. */
function tellLocale(locale, chosen) {
  fetch(`${API}/me/locale`, {
    method: "PUT", credentials: "include",
    headers: { ...langHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ locale, chosen }),
  }).catch(() => { /* the next visit tells it again */ });
}

/* The way back to the sign-in form from the screens open without signing in
   and from the demo's door, at the top of each. #giris has the door open at
   its form, which on a phone stands below the introduction. */
function ToDoor({ lang, href = "#giris", onClick, action }) {
  return (
    <a href={href} onClick={onClick} style={S.toDoor} data-action={action}>
      <span aria-hidden="true">←</span>{(T[lang] ?? T.tr).toDoor}
    </a>
  );
}

/* The demo's door. The password opens the demo for this browser as one of
   four made-up people; nothing here touches the real platform. */
function DemoDoor({ lang, status }) {
  const d = D[lang] ?? D.tr;
  const [password, setPassword] = useState("");
  const [persona, setPersona] = useState("student");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const ready = status.available && status.ready;
  const enter = async () => {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`${API}/demo/enter`, {
        method: "POST", credentials: "include",
        headers: { ...langHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ password, persona }),
      });
      if (res.ok) { window.location.reload(); return; }
      setError(res.status === 401 ? d.wrong : res.status === 429 ? d.tooMany
        : res.status === 503 ? d.notReady : d.off);
    } catch {
      setError(d.notReady);
    }
    setBusy(false);
  };
  const people = status.people != null
    ? status.people.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB") : null;
  const opened = status.launch
    ? new Date(`${status.launch}T12:00:00+03:00`).toLocaleDateString(
      lang === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "long", year: "numeric" })
    : null;
  return (
    <section style={S.demoDoor} data-screen="demo-door">
      <h1 style={S.demoTitle}>{d.title}</h1>
      <p style={S.demoLede}>{d.lede}</p>
      {ready && (opened || people) && (
        <p style={S.demoFacts}>
          {opened && <span>{d.since.replace("{date}", opened)}</span>}
          {people && <span>{d.people.replace("{n}", people)}</span>}
        </p>
      )}
      {!status.available && <div style={S.demoNote} role="alert">{d.off}</div>}
      {status.available && !status.ready && <div style={S.demoNote} role="alert">{d.notReady}</div>}
      {ready && (
        <form onSubmit={(e) => { e.preventDefault(); if (!busy && password) enter(); }}>
          <div style={S.demoLabel}>{d.who}</div>
          <div style={S.demoPeople} role="radiogroup" aria-label={d.who}>
            {status.personas.map((p) => {
              const on = persona === p.key;
              const title = p.title ? `${p.title[lang] ?? p.title.tr} ` : "";
              return (
                <button key={p.key} type="button" role="radio" aria-checked={on}
                  data-persona={p.key} onClick={() => setPersona(p.key)}
                  style={{ ...S.demoPerson, ...(on ? S.demoPersonOn : null) }}>
                  <Avatar code={p.avatar} label={`${p.given_name} ${p.family_name}`} size={40} />
                  <span style={S.demoPersonText}>
                    <span style={S.demoRole}>{d.roles[p.key]}</span>
                    <span style={S.demoName}>{title}{p.given_name} {p.family_name}</span>
                    <span style={S.demoUnit}>{p.unit?.[lang] ?? p.unit?.tr}</span>
                    <span style={S.demoAbout}>{d.about[p.key]}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <label style={S.demoLabel} htmlFor="demo-password">{d.password}</label>
          <input id="demo-password" type="password" value={password} autoComplete="off"
            onChange={(e) => setPassword(e.target.value)} style={S.demoInput} />
          <p style={S.demoHint}>{d.passwordHint}</p>
          {error && <div style={S.demoError} role="alert">{error}</div>}
          <button type="submit" disabled={busy || !password}
            style={{ ...S.demoEnter, ...(busy || !password ? S.demoEnterOff : null) }}>
            {busy ? d.entering : d.enter}
          </button>
        </form>
      )}
    </section>
  );
}

export default function App() {
  const [themePref, setThemePref] = useTheme();
  const [lang, setLang] = useState(() => openingLang(null));
  const [tab, setTab] = useState(() => screenForHash() ?? FIRST);
  const [who, setWho] = useState(undefined);   // undefined = still asking
  const [offline, setOffline] = useState(false);
  const [suspended, setSuspended] = useState(null);
  // Set when this copy is the demo (served under /demo/): what /demo/status says.
  const [demo, setDemo] = useState(null);
  // For someone who has not signed in: which parts of the campus are open.
  const [visitors, setVisitors] = useState(CLOSED);
  // For someone who has not signed in: the special openings meant for everyone.
  const [visitorOpenings, setVisitorOpenings] = useState(null);
  // The special openings come before anything else that greets a person.
  const [openingsDone, setOpeningsDone] = useState(false);
  const t = T[lang];
  // Before any screen below asks the server for anything.
  showLang(lang);

  useEffect(() => { document.title = TITLE[lang] ?? TITLE.tr; }, [lang]);

  // Each opening of the platform is one visit, sent with the page opened; the
  // sign-in page shows the count that comes back.
  useEffect(() => { visitOnce(); }, []);

  /* A language picked with the switch is the person's: this browser keeps it,
     and so does the account. */
  const chooseLang = (next) => {
    pickLang(next);
    setLang(next);
    if (who) tellLocale(next, true);
  };

  /* The bar shows the person's avatar and whether a change is waiting, so it
     is read again after the profile screen changes something. */
  const refreshMe = async () => {
    try {
      const fresh = await get("/me");
      setWho((w) => (w ? { ...w, ...fresh } : w));
    } catch { /* the bar keeps what it had */ }
  };

  /* One probe answers three questions at once: is there a server, is this
     person signed in, and what may they open. Everything downstream reads the
     result. */
  useEffect(() => {
    let stop = false;
    (async () => {
      let demoNow = false;
      try {
        const status = await get("/demo/status");
        demoNow = Boolean(status?.demo);
        if (!stop && status?.demo) setDemo(status);
      } catch { /* an older server, or none: not the demo */ }
      try {
        const me = await get("/me");
        if (stop) return;
        let roles = { author: false, admin: false };
        try {
          // Two probes that are allowed to fail: a student gets 403 from both
          // and simply does not see those tabs.
          await get("/authoring/drafts?mine=true");
          roles.author = true;
        } catch { /* not an author */ }
        try {
          await get("/admin/units/tree");
          roles.admin = true;
        } catch (err) {
          // An administrator whose session is too old for the panel still has
          // the panel, which asks for a new code.
          if (err.status === 403 && err.detail?.code === "admin_reauth") roles.admin = true;
        }
        let open = [];
        try {
          const r = await get("/contests");
          open = r?.contests ?? [];
          roles.contestsNow = r?.now ?? null;
        } catch { /* an older server, or none for this person */ }
        roles.contestList = open;
        roles.contests = open.length > 0;
        try {
          const r = await get("/announcements");
          roles.announcements = r?.announcements ?? [];
        } catch { roles.announcements = []; }
        try {
          const r = await get("/me/openings");
          roles.openings = r?.openings ?? [];
        } catch { roles.openings = []; }
        // The account's pick wins; without one the browser decides, and the
        // account follows it.
        // Signed in already: the way to the sign-in form leads nowhere.
        if (window.location.hash === "#giris") {
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
        }
        const shown = openingLang(me);
        setLang(shown);
        if (!me.locale_chosen && me.account_locale !== shown) tellLocale(shown, false);
        roles.shares = !me.staff;
        setWho({ ...me, ...roles });
      } catch (err) {
        if (stop) return;
        if (err.status === 403 && err.detail?.code === "suspended") {
          setSuspended(err.detail); setWho(null);
        } else if (err.status === 401) {
          // Signed out: what the campus shows to visitors, before the first
          // screen is drawn.
          try {
            const open = await get("/public/campus");
            if (!stop) setVisitors({ ...CLOSED, ...open });
          } catch { /* everything stays closed */ }
          // The special openings meant for everyone; none in the demo.
          if (!demoNow) {
            try {
              const r = await get("/public/openings");
              if (!stop) setVisitorOpenings(r?.openings ?? []);
            } catch { /* none shown */ }
          }
          if (!stop) setWho(null);
        } else { setOffline(true); setWho(null); }
      }
    })();
    return () => { stop = true; };
  }, []);

  /* A visitor's screen heard that a part closed: ask again what is open. */
  useEffect(() => {
    if (who !== null || demo) return undefined;
    const ask = () => get("/public/campus")
      .then((open) => setVisitors({ ...CLOSED, ...open }))
      .catch(() => setVisitors(CLOSED));
    window.addEventListener("yazem:visitors", ask);
    return () => window.removeEventListener("yazem:visitors", ask);
  }, [who, demo]);

  /* Typing an address, following a link such as the landing page's to About,
     or using the back button after having done so. Another screen opens at
     its top, not where the last one was left. */
  const tabNow = useRef(tab);
  tabNow.current = tab;
  useEffect(() => {
    const onHash = () => {
      const next = screenForHash() ?? FIRST;
      if (next !== tabNow.current) window.scrollTo(0, 0);
      setTab(next);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = (key) => {
    const entry = NAV.find((n) => n.key === key);
    // Keep the address in step, so a screen reached by typing can be
    // bookmarked and the back button behaves. Choosing a screen from the bar
    // opens it at its start, so the address loses anything after the name and
    // the screen hears about it.
    const next = entry?.hash ? `#${entry.hash}` : "";
    if ((window.location.hash || "") !== next) {
      if (next && key === tab) window.location.hash = entry.hash;
      else window.history.replaceState(null, "", next || window.location.pathname);
    }
    // Another screen opens at its top, not where the last one was left.
    if (key !== tab) window.scrollTo(0, 0);
    // A visitor moving between screens asks again what is open. The browser
    // may keep the campus's answers for a minute or two, so a part closed
    // meanwhile would otherwise go on showing from what it kept.
    if (who === null && !demo) window.dispatchEvent(new Event("yazem:visitors"));
    setTab(key);
  };

  /* A visitor back to the door, which opens at its form (#giris). */
  const toDoor = () => {
    window.history.replaceState(null, "", "#giris");
    window.scrollTo(0, 0);
    setTab(FIRST);
  };

  const signOut = async () => {
    try { await fetch(`${API}/auth/sign-out`, { method: "POST", credentials: "include" }); }
    catch { /* going anyway */ }
    window.location.reload();
  };
  /* Leaving the demo ends this browser's visit and goes back to the platform. */
  const leaveDemo = async () => {
    try { await fetch(`${API}/auth/sign-out`, { method: "POST", credentials: "include" }); }
    catch { /* going anyway */ }
    window.location.href = "../";
  };

  if (who === undefined) {
    return <div style={S.splash}><span style={S.splashText}>{t.loading}</span></div>;
  }

  if (suspended) {
    return (
      <>
        <style>{CSS}</style>
        <SuspendedNotice lang={lang} info={suspended} onSignOut={signOut} />
      </>
    );
  }

  // The demo's door: its password and the made-up person to be.
  if (who === null && demo) {
    return (
      <div style={S.root}>
        <style>{CSS}</style>
        <Brand lang={lang} />
        <div style={S.doorBar}>
          {/* The platform itself is one level up from the demo. */}
          <ToDoor lang={lang} href="../#giris" action="demo-back" />
          <span style={S.switches}>
            <ThemeSwitch pref={themePref} onPref={setThemePref} lang={lang} />
            <LangSwitch lang={lang} onLang={chooseLang} className="door-lang" />
          </span>
        </div>
        <main style={S.main}><DemoDoor lang={lang} status={demo} /></main>
        <div style={S.footWrap}><Colophon lang={lang} /></div>
      </div>
    );
  }

  // Signed out, or no server. The campus, and the ranking while it is open,
  // can be looked at without signing in, as far as the administrators leave
  // them open, and how the platform works can always be read. Everything else
  // starts at the door, which the student screen owns.
  if (who === null) {
    const seen = Object.entries(VISITOR_TABS)
      .filter(([, part]) => part === null || visitors[part]).map(([key]) => key);
    if (seen.includes(tab)) {
      const tabs = NAV.filter((n) => seen.includes(n.key));
      return (
        <div style={S.root}>
          <style>{CSS}</style>
          {offline && <div style={S.offline}>{t.offline}</div>}
          <Brand lang={lang} />
          <nav style={S.bar} data-panel="visitor-bar">
            <div style={S.barInner} className="bar-inner">
              <div style={S.tabs} className="nav-tabs">
                {tabs.map((n) => (
                  <button key={n.key} onClick={() => go(n.key)} className="nav-tab"
                    data-tab={n.key}
                    style={{ ...S.tab, ...(tab === n.key ? S.tabOn : null) }}>
                    <span style={S.tabIcon}>{n.icon}</span>
                    <span style={S.tabLabel} className="nav-label">{n[lang]}</span>
                  </button>
                ))}
                {/* On a phone the way in is a tab of its own. */}
                <button onClick={toDoor} className="nav-tab nav-signin-tab"
                  data-action="visitor-sign-in-tab" style={S.tab}>
                  <span style={S.tabIcon}>🔑</span>
                  <span style={S.tabLabel} className="nav-label">{t.signInShort}</span>
                </button>
              </div>
              <div style={S.barRight}>
                <ThemeSwitch pref={themePref} onPref={setThemePref} lang={lang}
                  className="nav-theme" />
                <LangSwitch lang={lang} onLang={chooseLang} />
                <button onClick={toDoor} style={S.signIn} className="nav-signin"
                  data-action="visitor-sign-in">{t.signIn}</button>
              </div>
            </div>
          </nav>
          <div style={S.visitorTools} className="visitor-tools">
            <ToDoor lang={lang} action="visitor-back"
              onClick={(e) => { e.preventDefault(); toDoor(); }} />
            <span style={S.switches}>
              <ThemeSwitch pref={themePref} onPref={setThemePref} lang={lang} />
              <LangSwitch lang={lang} onLang={chooseLang} className="door-lang" />
            </span>
          </div>
          <main style={S.main}>
            {tab === "map" && (
              <CampusPlan key={lang} lang={lang} onLang={chooseLang} embedded
                themePref={themePref} visitor={visitors} />
            )}
            {tab === "board" && (
              <Board key={lang} lang={lang} onLang={chooseLang} embedded visitor
                onSignIn={toDoor} />
            )}
            {tab === "about" && <About key={lang} lang={lang} standalone />}
          </main>
          <div style={S.footWrap}><Colophon lang={lang} /></div>
          {visitorOpenings && <Openings lang={lang} list={visitorOpenings} visitor />}
        </div>
      );
    }
    return (
      <>
        <style>{CSS}</style>
        {offline && <div style={S.offline}>{t.offline}</div>}
        <StudentApp lang={lang} onLang={chooseLang} themePref={themePref} onTheme={setThemePref} />
        {visitorOpenings && <Openings lang={lang} list={visitorOpenings} visitor />}
      </>
    );
  }

  const allowed = NAV.filter((n) => !n.needs || who[n.needs]);
  // A profile never approved: the bar says so on every screen, beside the
  // avatar that opens the profile. Administrators and editors are never on
  // the ranking, so an unapproved profile holds nothing back from them.
  const restricted = Boolean(!who.staff && who.profile?.standing
                             && who.profile.standing !== "approved");
  const current = allowed.some((n) => n.key === tab) ? tab : FIRST;
  /* An unlisted screen appears in the bar while it is open, so a person who
     typed its address can see where they are and find their way back. */
  const visible = allowed.filter((n) => !n.unlisted || n.key === current);
  /* Seven tabs or more are a crowded bar, which lets some go (see CSS); so
     are six when one of them is Social media, the longest name of all. */
  const crowded = visible.length >= 7
    || (visible.length >= 6 && visible.some((n) => n.key === "social"));

  return (
    <div style={S.root}>
      <style>{CSS}</style>

      {demo && (
        <div style={S.demoStrip} data-panel="demo-strip" role="note">
          <span style={S.demoText}>{(D[lang] ?? D.tr).strip}</span>
          <span style={S.demoActions}>
            <button onClick={signOut} style={S.demoBtn} data-action="demo-switch">
              {(D[lang] ?? D.tr).switchRole}</button>
            <button onClick={leaveDemo} style={S.demoBtn} data-action="demo-leave">
              {(D[lang] ?? D.tr).leave}</button>
          </span>
        </div>
      )}

      {/* The brand header sits above the tab row, so the tabs keep their full
          width on a phone. */}
      <Brand lang={lang} />

      <nav style={S.bar} data-crowded={crowded ? "1" : undefined}>
        <div style={S.barInner} className="bar-inner">
          <div style={S.tabs} className="nav-tabs">
            {visible.map((n) => (
              <button key={n.key} onClick={() => go(n.key)} data-tab={n.key}
                className={GIVE_WAY[n.key] ?? "nav-tab"}
                aria-label={n.short ? n[lang] : undefined}
                style={{ ...S.tab, ...(current === n.key ? S.tabOn : null) }}>
                <span style={S.tabIcon}>{n.icon}</span>
                <span style={S.tabLabel} className="nav-label">
                  {n.short ? (
                    <><span className="nav-long">{n[lang]}</span>
                      <span className="nav-short">{n.short[lang]}</span></>
                  ) : n[lang]}
                </span>
              </button>
            ))}
          </div>
          <div style={S.barRight}>
            <button onClick={() => go("profile")} style={S.me} data-action="profile"
              title={restricted ? t.restricted : t.profile}
              aria-label={restricted ? `${t.profile}: ${t.restricted}` : t.profile}>
              <Avatar code={who.profile?.avatar}
                label={[who.profile?.given_name, who.profile?.family_name].filter(Boolean).join(" ")
                       || who.profile?.username || "?"} size={30} />
              {restricted ? <span style={S.meAlert} data-alert="profile" aria-hidden="true">!</span>
                : who.profile?.waiting && <span style={S.meDot} title={t.waiting} />}
            </button>
            <a href="#hakkinda/rehber" style={S.help} className="nav-help" data-action="guide"
              title={t.guide} aria-label={t.guide}>?</a>
            <ThemeSwitch pref={themePref} onPref={setThemePref} lang={lang} className="nav-theme" />
            <LangSwitch lang={lang} onLang={chooseLang} />
            <button onClick={signOut} style={S.signOut} className="nav-signout">{t.signOut}</button>
          </div>
        </div>
      </nav>

      <ProfileStanding lang={lang} profile={who.profile} hidden={current === "profile"}
        staff={Boolean(who.staff)} onOpen={() => go("profile")} onChanged={refreshMe} />

      <main style={S.main}>
        {/* Each screen mounts only while selected and loads its own data on
            mount, so returning to a screen shows fresh numbers. */}
        {current === "twin" && (
          <StudentApp lang={lang} onLang={chooseLang} embedded section="twin" />
        )}
        {current === "cases" && (
          <StudentApp lang={lang} onLang={chooseLang} embedded section="cases" />
        )}
        {current === "social" && (
          <StudentApp lang={lang} onLang={chooseLang} embedded section="social" />
        )}
        {/* The map and the board name places and units in the language on
            screen, so they are read again when it changes. */}
        {current === "map" && (
          <CampusPlan key={lang} lang={lang} onLang={chooseLang} embedded themePref={themePref} />
        )}
        {current === "board" && <Board key={lang} lang={lang} onLang={chooseLang} embedded />}
        {current === "contest" && (
          <ContestScreen key={lang} lang={lang}
            name={[who.profile?.given_name, who.profile?.family_name].filter(Boolean).join(" ") || null} />
        )}
        {current === "profile" && (
          <ProfileScreen lang={lang} onLang={chooseLang} onChanged={refreshMe} onSignOut={signOut}
            themePref={themePref} onTheme={setThemePref} />
        )}
        {current === "write" && <CaseEditor lang={lang} embedded />}
        {current === "about" && <About key={lang} lang={lang} />}
        {current === "admin" && <AdminPanel lang={lang} onLang={chooseLang} embedded />}
      </main>

      {/* Carried once, by the shell, for every screen. */}
      <div style={S.footWrap}><Colophon lang={lang} /></div>

      <Openings lang={lang} list={who.openings ?? []} onDone={() => setOpeningsDone(true)} />
      {openingsDone && current !== "contest" && (
        <ContestGreeting lang={lang} list={who.contestList} serverNow={who.contestsNow}
          news={who.announcements}
          onOpen={(id) => { window.location.hash = `yarisma/${id}`; window.scrollTo(0, 0); }} />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Special openings: the windows the panel sets for a special day or a matter
   everyone should know about. They come before anything else that greets a
   person, the notices to confirm first, each as often as the panel says. The
   server decides what a person signed in is due; a visitor's browser keeps
   what it has shown them. Whatever the setting, an opening comes once in a
   visit.
   --------------------------------------------------------------------------- */

const { OpeningWindow } = openingKit(React);
const OPENINGS_VISIT = "yazem.openings.visit";        // shown in this visit: [id]
const OPENINGS_SEEN = "yazem.openings.seen";          // a visitor's: { id: day last shown }
const OPENINGS_CONFIRMED = "yazem.openings.confirmed"; // a visitor's: [id]

function stored(store, key, empty) {
  try { return JSON.parse(store.getItem(key) || "null") ?? empty; } catch { return empty; }
}

function keep(store, key, value) {
  try { store.setItem(key, JSON.stringify(value)); } catch { /* shown again next time */ }
}

/* Today in Türkiye, as 2026-12-17. */
function istanbulDay() {
  try { return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" }); }
  catch { return new Date().toISOString().slice(0, 10); }
}

function openingsDue(list, visitor) {
  const visit = stored(sessionStorage, OPENINGS_VISIT, []);
  const seen = visitor ? stored(localStorage, OPENINGS_SEEN, {}) : {};
  const confirmed = visitor ? stored(localStorage, OPENINGS_CONFIRMED, []) : [];
  return (list ?? []).filter((o) => {
    if (visit.includes(o.id)) return false;
    if (!visitor) return true;
    if (o.must_confirm) return !confirmed.includes(o.id);
    if (o.repeat === "once") return !(String(o.id) in seen);
    if (o.repeat === "daily") return seen[String(o.id)] !== istanbulDay();
    return true;
  });
}

function postSeen(path, body) {
  fetch(`${API}${path}`, {
    method: "POST", credentials: "include",
    headers: { ...langHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  }).catch(() => { /* counted next time */ });
}

function Openings({ lang, list, visitor = false, onDone }) {
  const [queue] = useState(() => openingsDue(list, visitor));
  const [at, setAt] = useState(0);
  const item = queue[at] ?? null;
  useEffect(() => {
    if (!item) { onDone?.(); return; }
    keep(sessionStorage, OPENINGS_VISIT,
         [...new Set([...stored(sessionStorage, OPENINGS_VISIT, []), item.id])].slice(-50));
    if (visitor) {
      const seen = stored(localStorage, OPENINGS_SEEN, {});
      seen[String(item.id)] = istanbulDay();
      keep(localStorage, OPENINGS_SEEN, Object.fromEntries(Object.entries(seen).slice(-50)));
      postSeen(`/public/openings/${item.id}/seen`);
    } else {
      postSeen(`/me/openings/${item.id}/seen`, { confirmed: false });
    }
  }, [item?.id]);
  if (!item) return null;
  const next = () => setAt((k) => k + 1);
  const confirm = () => {
    if (visitor) {
      keep(localStorage, OPENINGS_CONFIRMED,
           [...new Set([...stored(localStorage, OPENINGS_CONFIRMED, []), item.id])].slice(-50));
    } else {
      postSeen(`/me/openings/${item.id}/seen`, { confirmed: true });
    }
    next();
  };
  const image = item.image
    ? `${API}${visitor ? "/public" : ""}/openings/${item.id}/image?v=${encodeURIComponent(item.image)}`
    : null;
  return (
    <OpeningWindow key={item.id} item={item} lang={lang} image={image}
      count={queue.length > 1 ? { i: at + 1, n: queue.length } : null}
      onClose={next} onConfirm={confirm}
      onGo={() => { if (!item.must_confirm) next(); }} />
  );
}

/* ---------------------------------------------------------------------------
   The window a running contest greets a person with when they arrive: its
   scene, the time left, the tries and the badge. It comes once in a visit for
   each contest; this browser's session keeps which ones it has shown.
   --------------------------------------------------------------------------- */

const G = {
  tr: { head: "Yarışma sürüyor", go: "Yarışmaya git", later: "Daha sonra",
        left: "Bitmesine", day: "gün",
        rules: "{cases} vaka · Her vaka için {tries} deneme hakkı · Tam çözüm {points} puan",
        team: "Birim yarışması", solo: "Bireysel yarışma", badge: "Rozet",
        note: "Yarışmadaki cevapların dijital ikizini ve platform puanını etkilemez.",
        closed: "Yarışma bitti", still: "Yarışma sürüyor", lesson: "Bu yarışmanın mesajı",
        results: "Sonuçları gör", close: "Kapat",
        news: "Duyuru", newsRead: "Okudum", newsLater: "Sonra okurum", newsLink: "Bağlantıyı aç",
        newsWhere: "Yer", newsWhen: "Zaman",
        newsMore: "Okunmamış {n} duyuru daha var. Hepsi İkizim sekmesinin üstünde duruyor." },
  en: { head: "A contest is running", go: "Go to the contest", later: "Later",
        left: "Ends in", day: "d",
        rules: "{cases} cases · {tries} tries per case · A full solve is worth {points} points",
        team: "Unit contest", solo: "Individual contest", badge: "Badge",
        note: "Your answers in a contest do not change your digital twin or your platform points.",
        closed: "The contest is over", still: "The contest goes on",
        lesson: "What this contest is about", results: "See the results", close: "Close",
        news: "Announcement", newsRead: "I have read it", newsLater: "Read it later",
        newsLink: "Open the link", newsWhere: "Where", newsWhen: "When",
        newsMore: "{n} more unread announcements wait at the top of My twin.",
        newsMoreOne: "{n} more unread announcement waits at the top of My twin." },
};

const SEEN_KEY = "yazem.contest.greeted";

function greeted() {
  try { return JSON.parse(sessionStorage.getItem(SEEN_KEY) || "[]"); } catch { return []; }
}

function markGreeted(id) {
  try { sessionStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...greeted(), id])])); }
  catch { /* the window may come again */ }
}

/* How a contest ended for this person is told once, in this browser; the
   window may come again on another device. */
const CLOSED_KEY = "yazem.contest.closing";

function closingsSeen() {
  try { return JSON.parse(localStorage.getItem(CLOSED_KEY) || "[]"); } catch { return []; }
}

function markClosingSeen(tag) {
  try {
    localStorage.setItem(CLOSED_KEY, JSON.stringify([...new Set([...closingsSeen(), tag])].slice(-60)));
  } catch { /* the window may come again */ }
}

/* The windows a person meets on arrival, one after another: first how the
   contests they took part in went (their scene complete, or the contest over),
   then the contest running now, then the newest announcement not read yet. */
function ContestGreeting({ lang, list, serverNow, news, onOpen }) {
  const [queue, setQueue] = useState(() => {
    const seen = greeted();
    const told = closingsSeen();
    const closings = (list ?? []).filter((c) => c.result && !told.includes(`${c.id}:${c.result}`));
    const open = (list ?? []).find((c) => c.phase === "open" && c.popup && !seen.includes(c.id)
      && !closings.some((x) => x.id === c.id));
    const unread = arrivalNews(news);
    return [...closings.map((c) => ({ kind: "closing", c })),
            ...(open ? [{ kind: "open", c: open }] : []),
            ...(unread ? [{ kind: "news", n: unread.item, others: unread.others }] : [])];
  });
  const item = queue[0] ?? null;
  const next = () => {
    if (item?.kind === "open") markGreeted(item.c.id);
    if (item?.kind === "closing") markClosingSeen(`${item.c.id}:${item.c.result}`);
    if (item?.kind === "news") markPopped(item.n.id);
    setQueue((q) => q.slice(1));
  };
  if (!item) return null;
  if (item.kind === "news") {
    return <NewsWindow key={`n${item.n.id}`} lang={lang} shown={item.n} others={item.others}
      onRead={() => { markNews(item.n.id, "read"); next(); }} onClose={next} />;
  }
  return item.kind === "closing"
    ? <ContestClosingWindow key={`c${item.c.id}`} lang={lang} shown={item.c} onClose={next}
        onOpen={onOpen} />
    : <ContestOpenWindow key={`o${item.c.id}`} lang={lang} shown={item.c} serverNow={serverNow}
        onClose={next} onOpen={onOpen} />;
}

/* An announcement not read yet, in a small window. Read, it leaves the list of
   unread ones on the home screen; put off, it stays there and this window does
   not open for it again. */
function NewsWindow({ lang, shown, others, onRead, onClose }) {
  const w = G[lang] ?? G.tr;
  useEscape(onClose);
  const locale = lang === "tr" ? "tr-TR" : "en-GB";
  const day = (iso, withTime) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(locale, withTime
      ? { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }
      : { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });
  };
  const link = typeof shown.link === "string" && /^https:\/\//i.test(shown.link) ? shown.link : null;
  const words = newsIn(shown, lang);
  const more = others > 0
    ? ((others === 1 && w.newsMoreOne) || w.newsMore).replace("{n}", others) : null;
  return (
    <div style={S.greetBack} role="presentation" onClick={onClose} data-panel="news-greeting"
      data-announcement={shown.id}>
      <div style={{ ...S.greet, width: "min(100%, 420px)" }} role="dialog" aria-modal="true"
        aria-labelledby="news-greet-title" onClick={(e) => e.stopPropagation()}>
        <div style={S.greetBody}>
          <div style={S.greetCap}>{w.news} · {day(shown.starts_at, false)}</div>
          <h2 id="news-greet-title" style={S.greetTitle} data-user-content
            lang={words.lang}>{words.title}</h2>
          {(shown.place_name || shown.event_at) && (
            <p style={S.greetRules}>
              {shown.place_name && <><b>{w.newsWhere}:</b> {shown.place_name[lang] ?? shown.place_name.tr}</>}
              {shown.place_name && shown.event_at && " · "}
              {shown.event_at && <><b>{w.newsWhen}:</b> {day(shown.event_at, true)}</>}
            </p>
          )}
          <p style={S.newsGreetBody} data-user-content lang={words.lang}>{words.body}</p>
          {link && (
            <p style={{ margin: "0 0 12px" }}>
              <a href={link} target="_blank" rel="noopener noreferrer" style={S.newsGreetLink}>
                {w.newsLink}</a>
            </p>
          )}
          {more && <p style={S.greetNote}>{more}</p>}
          <div style={S.greetActions}>
            <button type="button" style={S.greetGo} data-action="news-greet-read" autoFocus
              onClick={onRead}>{w.newsRead}</button>
            <button type="button" style={S.greetLater} data-action="news-greet-later"
              onClick={onClose}>{w.newsLater}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* A plain contest's ring carries its badge. */
const ringCentre = (c) => (c.scene === "plain" && c.award
  ? { centre: awardSrc(c.award), centreDim: !c.award.held } : {});

function useEscape(close) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);
}

function ContestClosingWindow({ lang, shown, onClose, onOpen }) {
  const w = G[lang] ?? G.tr;
  useEscape(onClose);
  const words = closingWords(shown.scene, shown.result, lang, shown.words);
  const win = shown.result === "win";
  return (
    <div style={S.greetBack} role="presentation" onClick={onClose} data-panel="contest-greeting"
      data-kind="closing" data-result={shown.result}>
      <style>{SCENE_CSS}</style>
      <div style={S.greet} role="dialog" aria-modal="true" aria-labelledby="closing-title"
        onClick={(e) => e.stopPropagation()}>
        <ContestScene scene={shown.scene} progress={shown.stage?.progress ?? 0}
          pulse={win ? 1 : shown.stage?.pulse ?? 1} team={shown.mode === "team"} id="closing"
          label={words.head} lang={lang} style={{ borderRadius: "14px 14px 0 0" }}
          {...ringCentre(shown)} />
        <div style={S.greetBody}>
          <div style={S.greetCap}>{shown.phase === "ended" ? w.closed : w.still} · {shown.title}</div>
          <h2 id="closing-title" style={{ ...S.greetTitle, color: win ? "var(--good-text)" : TEXT }}>
            {words.head}</h2>
          <p style={S.greetStory}>{words.body}</p>
          {words.lesson && (
            <div style={S.greetLesson}>
              <div style={S.greetLessonCap}>{w.lesson}</div>
              <p style={S.greetLessonText}>{words.lesson}</p>
            </div>
          )}
          <div style={S.greetActions}>
            <button type="button" style={S.greetGo} data-action="closing-go" autoFocus
              onClick={() => { onClose(); onOpen(shown.id); }}>{w.results}</button>
            <button type="button" style={S.greetLater} data-action="closing-close"
              onClick={onClose}>{w.close}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ContestOpenWindow({ lang, shown, serverNow, onClose, onOpen }) {
  const w = G[lang] ?? G.tr;
  const offset = serverNow ? Date.parse(serverNow) - Date.now() : 0;
  const [now, setNow] = useState(() => Date.now() + offset);
  const close = onClose;
  useEscape(onClose);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(id);
  }, []);
  const left = timeLeft(Date.parse(shown.ends_at) - now);
  const two = (n) => String(n).padStart(2, "0");
  const clock = `${left.d > 0 ? `${left.d} ${w.day} ` : ""}${two(left.h)}:${two(left.m)}:${two(left.s)}`;
  const words = (SCENE_TEXT[lang] ?? SCENE_TEXT.tr)[shown.scene];
  const rules = w.rules.replace("{cases}", shown.cases).replace("{tries}", shown.tries)
    .replace("{points}", shown.points);
  return (
    <div style={S.greetBack} role="presentation" onClick={close} data-panel="contest-greeting">
      <style>{SCENE_CSS}</style>
      <div style={S.greet} role="dialog" aria-modal="true" aria-labelledby="greet-title"
        onClick={(e) => e.stopPropagation()}>
        <ContestScene scene={shown.scene} progress={shown.stage?.progress ?? 0}
          pulse={shown.stage?.pulse ?? 1} team={shown.mode === "team"} id="greet"
          label={words?.name} lang={lang} style={{ borderRadius: "14px 14px 0 0" }}
          {...ringCentre(shown)} />
        <div style={S.greetBody}>
          <div style={S.greetCap}>{w.head} · {shown.mode === "team" ? w.team : w.solo}</div>
          <h2 id="greet-title" style={S.greetTitle}>{shown.title}</h2>
          <div style={S.greetClock} role="timer" data-countdown>
            <span style={{ color: MUTED }}>{w.left}</span>
            <strong style={S.greetDigits}>{clock}</strong>
          </div>
          <p style={S.greetStory}>{shown.story}</p>
          <p style={S.greetRules}>{rules}</p>
          {shown.award && (
            <div style={S.greetBadge}>
              <AwardImage award={shown.award} size={40} alt="" />
              <span><span style={{ color: MUTED }}>{w.badge}: </span>{shown.award.name}</span>
            </div>
          )}
          <p style={S.greetNote}>{w.note}</p>
          <div style={S.greetActions}>
            <button type="button" style={S.greetGo} data-action="greet-go" autoFocus
              onClick={() => { close(); onOpen(shown.id); }}>{w.go}</button>
            <button type="button" style={S.greetLater} data-action="greet-later"
              onClick={close}>{w.later}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const CSS = `${THEME_CSS}
* { box-sizing: border-box; }
html, body { margin: 0; background: ${PAPER}; font-family: ${DISPLAY}; color: ${TEXT}; }
button { font-family: inherit; }
button:focus-visible { outline: 2px solid ${ACCENT}; outline-offset: 2px; }
.brand-short { display: none; }
/* The way in for visitors: a button at the right of the bar, or on a phone a
   tab of its own, with the way back to the sign-in form and the switches in a
   row under the bar. */
.nav-signin-tab, .visitor-tools { display: none !important; }
.nav-short { display: none; }
/* On a phone the bar carries a single short line, the tabs share the width
   with the label under the icon, and the language and signing out move to the
   profile screen, so every tab fits beside the avatar. */
@media (max-width: 720px) {
  .brand-inner { padding: 8px 12px !important; gap: 10px !important; }
  .brand-logo { height: 24px !important; }
  .brand-long, .brand-sub { display: none; }
  .brand-short { display: block; white-space: nowrap; overflow: hidden;
                 text-overflow: ellipsis; font-size: 15px; }
  .bar-inner { padding: 0 8px !important; gap: 6px !important; }
  .nav-tabs { flex: 1; min-width: 0; }
  .nav-tab { flex: 1 1 0; min-width: 0; flex-direction: column; gap: 3px !important;
             padding: 7px 3px 6px !important; min-height: 54px !important; }
  .nav-label { font-size: 11px; white-space: nowrap; }
  .nav-lang, .nav-signout, .nav-theme, .nav-signin, .nav-help { display: none !important; }
  .nav-signin-tab { display: flex !important; }
  .visitor-tools { display: flex !important; }
  .nav-long { display: none; }
  .nav-short { display: inline; }
}
/* Between a phone and a laptop each icon stands over its name, so that the
   tabs fit beside the switches; a crowded bar needs this up to a laptop's
   full width. */
@media (min-width: 721px) and (max-width: 1040px) {
  .nav-tab { flex-direction: column; gap: 3px !important; padding: 7px 9px 6px !important;
             min-height: 54px !important; }
  .nav-label { font-size: 12px; white-space: nowrap; }
}
@media (min-width: 721px) and (max-width: 1180px) {
  nav[data-crowded] .nav-tab { flex-direction: column; gap: 3px !important;
                               padding: 7px 9px 6px !important; min-height: 54px !important; }
  nav[data-crowded] .nav-label { font-size: 12px; white-space: nowrap; }
}
/* A crowded bar lets the profile's tab go, as the avatar beside it is the
   profile's own button. Up to a laptop's width a long name gives way to its
   short one and the About tab goes too, even while open: the question mark,
   or on a phone the profile screen, leads there. */
nav[data-crowded] .nav-profile { display: none !important; }
@media (max-width: 1180px) {
  nav[data-crowded] .nav-long { display: none; }
  nav[data-crowded] .nav-short { display: inline; }
  nav[data-crowded] .nav-about { display: none !important; }
}
`;

const S = {
  greetBack: { position: "fixed", inset: 0, zIndex: 60, background: "rgba(16,18,22,.55)",
               display: "grid", placeItems: "center", padding: 16, overflowY: "auto" },
  greet: { width: "min(100%, 460px)", background: CARD, color: TEXT, borderRadius: 16,
           boxShadow: "0 24px 60px rgba(0,0,0,.35)", overflow: "hidden" },
  greetBody: { padding: "14px 18px 18px" },
  greetCap: { fontSize: 11.5, fontWeight: 700, letterSpacing: ".05em", textTransform: "uppercase",
              color: ACCENT },
  greetTitle: { margin: "6px 0 8px", fontSize: 21, fontWeight: 700, letterSpacing: "-.015em",
                lineHeight: 1.25 },
  greetClock: { display: "flex", alignItems: "baseline", gap: 8, fontSize: 14, marginBottom: 8 },
  greetDigits: { fontFamily: "'IBM Plex Mono', ui-monospace, monospace", fontSize: 17,
                 fontVariantNumeric: "tabular-nums" },
  greetStory: { fontSize: 14, lineHeight: 1.55, margin: "0 0 8px" },
  greetRules: { fontSize: 12.5, lineHeight: 1.5, color: MUTED, margin: "0 0 10px" },
  greetBadge: { display: "flex", alignItems: "center", gap: 10, fontSize: 13.5,
                border: `1px solid ${LINE}`, borderRadius: 10, padding: "8px 10px",
                margin: "0 0 10px" },
  greetNote: { fontSize: 12, color: MUTED, margin: "0 0 14px", lineHeight: 1.5 },
  newsGreetBody: { fontSize: 14, lineHeight: 1.55, margin: "0 0 12px", whiteSpace: "pre-line",
                   maxHeight: "45vh", overflowY: "auto", overflowWrap: "anywhere" },
  newsGreetLink: { color: ACCENT, fontWeight: 600, fontSize: 14 },
  greetLesson: { background: "var(--soft)", border: "1px solid var(--line)",
                 borderLeft: `3px solid ${ACCENT}`, borderRadius: 10, padding: "9px 11px",
                 margin: "4px 0 14px" },
  greetLessonCap: { fontSize: 11, fontWeight: 700, letterSpacing: ".05em",
                    textTransform: "uppercase", color: MUTED },
  greetLessonText: { fontSize: 13.5, lineHeight: 1.55, margin: "3px 0 0", color: "var(--text-2)" },
  greetActions: { display: "grid", gap: 8 },
  greetGo: { minHeight: 46, borderRadius: 11, border: "none", background: ACCENT,
             color: "var(--on-accent)", fontWeight: 700, fontSize: 15, cursor: "pointer",
             fontFamily: "inherit" },
  greetLater: { minHeight: 42, borderRadius: 11, border: `1px solid ${LINE}`, background: CARD,
                color: TEXT, fontWeight: 600, fontSize: 14, cursor: "pointer",
                fontFamily: "inherit" },
  /* Quiet on purpose: the marks identify the system and stay in the
     background of every screen they sit on. */
  colophon: { display: "grid", gap: 7, justifyItems: "center", textAlign: "center",
              marginTop: 24, paddingTop: 16, borderTop: `1px solid ${LINE}`,
              opacity: 0.78 },
  colophonCompact: { display: "grid", gap: 6, justifyItems: "center",
                     textAlign: "center", marginTop: 16, paddingTop: 12,
                     borderTop: `1px solid ${LINE}`, opacity: 0.7 },
  colophonMarks: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
                   justifyContent: "center" },
  markWide: { height: 22, width: "auto" },
  markSeal: { height: 22, width: "auto" },
  colophonName: { fontSize: 10.5, color: MUTED, lineHeight: 1.45, maxWidth: "52ch" },
  colophonSep: { color: LINE },
  credits: { display: "grid", gap: 1, marginTop: 2 },
  creditsCap: { fontSize: 11, fontWeight: 600, color: MUTED, marginBottom: 2 },
  creditRow: { display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap",
               alignItems: "baseline" },
  creditName: { fontSize: 11, fontWeight: 600, color: MUTED },
  creditRole: { fontSize: 10.5, color: MUTED },
  root: { minHeight: "100vh", background: PAPER },
  splash: { minHeight: "100vh", display: "grid", placeItems: "center",
            background: PAPER, fontFamily: DISPLAY, color: MUTED, fontSize: 13 },
  splashText: { opacity: 0.8 },
  offline: { fontFamily: DISPLAY, fontSize: 13, color: "var(--warn-text)", background: "var(--warn-soft)",
             borderBottom: "1px solid var(--warn)", padding: "10px 18px", textAlign: "center" },

  brand: { background: CARD, borderBottom: `1px solid ${LINE}` },
  brandInner: { maxWidth: 1180, margin: "0 auto", padding: "12px 14px",
                display: "flex", alignItems: "center", gap: 14 },
  brandWide: { height: 30, width: "auto", flexShrink: 0 },
  brandText: { flex: 1, minWidth: 0 },
  brandTitle: { fontSize: 16, fontWeight: 700, letterSpacing: "-.01em",
                color: TEXT, lineHeight: 1.2 },
  brandSub: { fontSize: 11.5, color: MUTED, lineHeight: 1.35, marginTop: 1 },
  brandSeal: { height: 30, width: "auto", flexShrink: 0 },

  bar: { position: "sticky", top: 0, zIndex: 20, background: CARD,
         borderBottom: `1px solid ${LINE}` },
  barInner: { maxWidth: 1180, margin: "0 auto", padding: "0 14px", display: "flex",
              alignItems: "center", justifyContent: "space-between", gap: 12 },
  tabs: { display: "flex", gap: 2, overflowX: "auto" },
  tab: { display: "flex", alignItems: "center", gap: 7, padding: "13px 14px",
         minHeight: 50, background: "none", border: "none",
         borderBottom: "2px solid transparent", color: MUTED, fontSize: 14,
         // Repeated as a longhand so that leaving the "on" style resets it.
         borderBottomColor: "transparent",
         cursor: "pointer", whiteSpace: "nowrap", fontFamily: DISPLAY },
  tabOn: { color: TEXT, borderBottomColor: ACCENT, fontWeight: 600 },
  tabIcon: { fontFamily: EMOJI, fontSize: 16, lineHeight: 1 },
  tabLabel: {},
  barRight: { display: "flex", alignItems: "center", gap: 8, flexShrink: 0 },
  seg: { display: "flex", border: `1px solid ${LINE}`, borderRadius: 7, overflow: "hidden" },
  segBtn: { padding: "6px 10px", minHeight: 34, background: "none", border: "none",
            color: MUTED, fontFamily: DISPLAY, fontSize: 12, fontWeight: 600, cursor: "pointer" },
  segOn: { background: "var(--fill)", color: TEXT },
  me: { position: "relative", display: "inline-flex", alignItems: "center", padding: 2,
        minHeight: 34, border: "none", background: "none", borderRadius: 99, cursor: "pointer" },
  meDot: { position: "absolute", top: 1, right: 0, width: 9, height: 9, borderRadius: 99,
           background: "var(--amber)", border: `2px solid ${CARD}` },
  meAlert: { position: "absolute", top: -2, right: -3, minWidth: 15, height: 15, borderRadius: 99,
             background: ACCENT, color: "var(--on-accent)", border: `2px solid ${CARD}`,
             fontSize: 10, fontWeight: 800, lineHeight: "11px", textAlign: "center",
             fontFamily: DISPLAY, boxSizing: "border-box" },
  help: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 32,
          height: 32, borderRadius: 99, border: `1px solid ${LINE}`, color: TEXT,
          fontSize: 15, fontWeight: 700, textDecoration: "none", flexShrink: 0 },
  signOut: { padding: "7px 12px", minHeight: 34, borderRadius: 7,
             border: `1px solid ${LINE}`, background: CARD, color: MUTED,
             fontSize: 12.5, cursor: "pointer", fontFamily: DISPLAY },

  main: { minHeight: "calc(100vh - 51px)" },

  demoStrip: { display: "flex", alignItems: "center", justifyContent: "center", gap: 12,
               flexWrap: "wrap", padding: "8px 14px", background: "var(--strip)", color: "var(--on-strip)",
               fontFamily: DISPLAY, fontSize: 13 },
  demoText: { lineHeight: 1.45, textAlign: "center" },
  demoActions: { display: "inline-flex", gap: 8, flexWrap: "wrap" },
  demoBtn: { padding: "5px 11px", minHeight: 30, borderRadius: 6, border: "1px solid #FFFFFF66",
             background: "transparent", color: "#FFFFFF", fontSize: 12.5, cursor: "pointer",
             fontFamily: DISPLAY },
  demoDoor: { maxWidth: 760, margin: "0 auto", padding: "18px 16px 8px", fontFamily: DISPLAY },
  demoTitle: { fontSize: 30, fontWeight: 800, letterSpacing: "-.02em", margin: "6px 0 8px",
               color: TEXT },
  demoLede: { fontSize: 15.5, lineHeight: 1.55, color: TEXT, margin: "0 0 10px", maxWidth: "62ch" },
  demoFacts: { display: "flex", gap: "4px 18px", flexWrap: "wrap", fontSize: 13, color: MUTED,
               margin: "0 0 18px" },
  demoNote: { padding: "12px 14px", borderRadius: 8, background: "var(--warn-soft)",
              border: "1px solid var(--warn)", color: "var(--warn-text)", fontSize: 14, margin: "10px 0" },
  demoLabel: { display: "block", fontSize: 13.5, fontWeight: 600, color: TEXT, margin: "16px 0 8px" },
  demoPeople: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 },
  demoPerson: { display: "flex", alignItems: "flex-start", gap: 12, textAlign: "left", padding: 12,
                borderRadius: 10, border: `1px solid ${LINE}`, background: CARD, cursor: "pointer",
                fontFamily: DISPLAY, color: TEXT },
  demoPersonOn: { borderColor: ACCENT, boxShadow: `0 0 0 2px color-mix(in srgb, ${ACCENT} 20%, transparent)` },
  demoPersonText: { display: "grid", gap: 2, minWidth: 0 },
  demoRole: { fontSize: 11.5, fontWeight: 700, color: ACCENT, textTransform: "uppercase",
              letterSpacing: ".04em" },
  demoName: { fontSize: 15, fontWeight: 700 },
  demoUnit: { fontSize: 12.5, color: MUTED },
  demoAbout: { fontSize: 12.5, color: TEXT, lineHeight: 1.45, marginTop: 4 },
  demoInput: { width: "100%", maxWidth: 360, padding: "11px 12px", fontSize: 16, borderRadius: 8,
               border: `1px solid ${LINE}`, background: CARD, fontFamily: DISPLAY },
  demoHint: { fontSize: 12.5, color: MUTED, margin: "6px 0 10px" },
  demoError: { padding: "10px 12px", borderRadius: 8, background: "var(--accent-soft)",
               border: `1px solid ${ACCENT}`, color: ACCENT, fontSize: 13.5, margin: "6px 0 10px",
               maxWidth: 360 },
  demoEnter: { padding: "12px 22px", minHeight: 46, borderRadius: 8, border: "none",
               background: ACCENT, color: "var(--on-accent)", fontSize: 15, fontWeight: 700,
               cursor: "pointer", fontFamily: DISPLAY },
  demoEnterOff: { opacity: 0.45, cursor: "default" },
  doorBar: { maxWidth: 820, margin: "0 auto", padding: "12px 16px 0", display: "flex",
             alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  switches: { display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" },
  toDoor: { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px",
            minHeight: 38, borderRadius: 999, border: `1.5px solid ${ACCENT}`, background: CARD,
            color: ACCENT, fontFamily: DISPLAY, fontSize: 14, fontWeight: 700,
            textDecoration: "none", whiteSpace: "nowrap" },
  signIn: { padding: "7px 14px", minHeight: 34, borderRadius: 7, border: "none",
            background: ACCENT, color: "var(--on-accent)", fontSize: 13, fontWeight: 700,
            cursor: "pointer", fontFamily: DISPLAY, whiteSpace: "nowrap" },
  /* On a phone the bar has room for the tabs only; the switches sit below it. */
  visitorTools: { maxWidth: 1180, margin: "0 auto", padding: "10px 12px 0", alignItems: "center",
                  justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  footWrap: { maxWidth: 1180, margin: "0 auto", padding: "0 14px 28px" },
};
