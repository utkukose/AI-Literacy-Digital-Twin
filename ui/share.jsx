/* ---------------------------------------------------------------------------
   Celebrations and share cards.

   Something earned is celebrated once on the person's screen, and anything
   earned, as well as the person's digital twin, can be shared as a picture.
   The picture is drawn here, in the browser, and goes nowhere unless the
   person shares it: the platform keeps no copy and opens no page about the
   person. Each card names the centre and the platform and gives the
   platform's address.

   This file imports nothing, so a screen built as a single file can carry it:
   the screen that uses it hands over its React, and everything else stays
   inside shareKit so that no name meets one of the screen's own.
   --------------------------------------------------------------------------- */

export function shareKit(React, { loadSocial = null } = {}) {
const { useEffect, useMemo, useRef, useState } = React;

/* The centre's wordmark and the university's seal, as on every screen. */
const LOGO_AIARC = "data:image/png;base64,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";
const LOGO_SDU = "data:image/png;base64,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";

const SHARE_TEXT = {
  tr: {
    shareHead: "Paylaş", close: "Kapat", making: "Kart hazırlanıyor…",
    preview: "Paylaşım kartı",
    lede: "Kart tarayıcında hazırlanır. Platform kartı saklamaz ve hiçbir yere göndermez.",
    showName: "Adım ve soyadım kartta yazsın",
    nativeShare: "Paylaş…", download: "Görseli indir", copy: "Metni kopyala",
    copied: "Metin kopyalandı.", copyFail: "Kopyalanamadı. Metni seçip kopyalayabilirsin.",
    linkHint: "Bu platformlar paylaşım bağlantısıyla görsel almaz. Bilgisayarda düğmeye bastığında görsel panoya kopyalanır, açılan gönderiye Ctrl+V (Mac'te ⌘+V) ile yapıştırabilirsin. Telefonda düğmeler telefonun paylaşım listesini açar ve görsel uygulamaya metinle birlikte gider.",
    siteCopied: "{site} açıldı ve görsel panoya kopyalandı. Görseli gönderine Ctrl+V (Mac'te ⌘+V) ile yapıştırabilirsin. Yapıştırılamazsa “Görseli indir” ile indirip ekleyebilirsin.",
    siteDownloaded: "{site} açıldı ve görsel indirildi. İndirilen görseli gönderine ekleyebilirsin.",
    facebookText: "Facebook gönderiye metin aktarmadığı için metni de “Metni kopyala” ile alıp yapıştırabilirsin.",
    instagramOpen: "Instagram açıldı. Görsel indirildi ve metin kopyalandı: Instagram'da Oluştur'u seçip indirilen görseli ekleyebilir, metni açıklamaya yapıştırabilirsin.",
    instagramNoText: "Instagram açıldı ve görsel indirildi. Metni “Metni kopyala” ile alıp açıklamaya yapıştırabilirsin.",
    phonePick: "Açılan listeden {site} uygulamasını seçebilirsin.",
    phoneText: "Metin de kopyalandı, gönderine yapıştırabilirsin.",
    blocked: "Tarayıcı yeni sekmeyi engelledi. Gönderiyi açmak için bağlantıya tıklayabilirsin:",
    pictureCopied: "Görsel panoya kopyalandı.", pictureDownloaded: "Görsel indirildi.",
    pictureAndText: "Görsel indirildi ve metin kopyalandı.",
    textCap: "Gönderinin metni",
    platform: "SDÜ Yapay Zeka Okuryazarlığı - Kampüs İkizi Platformu",
    center: "SDÜ Yapay Zeka Uygulama ve Araştırma Merkezi (YAZEM)",
    hashtags: "#YapayZekaOkuryazarlığı #SDÜ #YAZEM",
    textFor: "Metin", platforms: { general: "Genel", linkedin: "LinkedIn", x: "X",
                                   instagram: "Instagram", facebook: "Facebook" },
    instagramHint: "Instagram gönderiye metin aktarmaz. Instagram düğmesi bu metni kopyalar, metni gönderinin açıklamasına yapıştırabilirsin.",
    shareOn: "Paylaş:",
    twinCaption: "DİJİTAL İKİZ", twinTitle: "Yapay zekâ okuryazarlığı dijital ikizim",
    levelLine: "Seviye {n} · {name}", areaNone: "henüz yok",
    texts: {
      level: "Yapay zekâ okuryazarlığında {n}. seviyeye ulaştım: {name}.",
      tier: "{area} alanında {tier} seviyesine ulaştım.",
      mark: "Nadir işaret kazandım: “{name}”.",
      medal: "{group} kazandım: “{name}”.",
      contest: "Yarışma rozeti kazandım: “{name}”.",
      twin: "Yapay zekâ okuryazarlığı dijital ikizim {n}. seviyede: {name}.",
      twin_best: "En güçlü alanım: {area}.",
      source: "SDÜ Yapay Zeka Uygulama ve Araştırma Merkezi (YAZEM) · SDÜ Yapay Zeka Okuryazarlığı - Kampüs İkizi Platformu",
      source_x: "SDÜ YAZEM · SDÜ Yapay Zeka Okuryazarlığı - Kampüs İkizi Platformu",
    },
    celebrate: "Tebrikler!", next: "Sonraki", done: "Devam et", share: "Paylaş",
    of: "{i} / {n}",
    percent: (p) => `%${p}`,
  },
  en: {
    shareHead: "Share", close: "Close", making: "Making the card…",
    preview: "Share card",
    lede: "The card is made in your browser. The platform keeps no copy and sends it nowhere.",
    showName: "Show my name on the card",
    nativeShare: "Share…", download: "Download the image", copy: "Copy the text",
    copied: "Text copied.", copyFail: "Could not copy. Select the text and copy it.",
    linkHint: "These platforms take no picture through a share link. On a computer, a button copies the picture to the clipboard and opens the post, where you paste it with Ctrl+V (⌘+V on a Mac). On a phone, the buttons open the phone's share list and the picture goes to the app with the text.",
    siteCopied: "{site} is open and the picture is on the clipboard. Paste it into your post with Ctrl+V (⌘+V on a Mac). If it does not paste, use “Download the image” and add it.",
    siteDownloaded: "{site} is open and the picture was downloaded. Add the downloaded picture to your post.",
    facebookText: "Facebook takes no text from a link, so copy the text with “Copy the text” and paste it too.",
    instagramOpen: "Instagram is open. The picture was downloaded and the text copied: Choose Create on Instagram, add the downloaded picture and paste the text as its caption.",
    instagramNoText: "Instagram is open and the picture was downloaded. Copy the text with “Copy the text” and paste it as the caption.",
    phonePick: "Choose {site} in the list that opens.",
    phoneText: "The text was copied too, so you can paste it into your post.",
    blocked: "The browser blocked the new tab. To open the post, follow this link:",
    pictureCopied: "The picture is on the clipboard.", pictureDownloaded: "The picture was downloaded.",
    pictureAndText: "The picture was downloaded and the text copied.",
    textCap: "The text of the post",
    platform: "SDÜ AI Literacy - Campus Twin Platform",
    center: "SDÜ Artificial Intelligence Application and Research Center (AIARC)",
    hashtags: "#AILiteracy #SDU #AIARC",
    textFor: "Text", platforms: { general: "General", linkedin: "LinkedIn", x: "X",
                                  instagram: "Instagram", facebook: "Facebook" },
    instagramHint: "Instagram takes no text from outside. The Instagram button copies this text for you to paste as the caption.",
    shareOn: "Share on:",
    twinCaption: "DIGITAL TWIN", twinTitle: "My AI literacy digital twin",
    levelLine: "Level {n} · {name}", areaNone: "not yet",
    texts: {
      level: "I reached level {n} in AI literacy: {name}.",
      tier: "I reached the {tier} level in {area}.",
      mark: "I earned a rare mark: “{name}”.",
      medal: "I earned a {group}: “{name}”.",
      contest: "I earned a contest badge: “{name}”.",
      twin: "My AI literacy digital twin is at level {n}: {name}.",
      twin_best: "My strongest area: {area}.",
      source: "SDÜ Artificial Intelligence Application and Research Center (AIARC) · SDÜ AI Literacy - Campus Twin Platform",
      source_x: "SDU AIARC · SDÜ AI Literacy - Campus Twin Platform",
    },
    celebrate: "Congratulations!", next: "Next", done: "Continue", share: "Share",
    of: "{i} of {n}",
    percent: (p) => `${p}%`,
  },
};

const textOf = (lang) => SHARE_TEXT[lang] ?? SHARE_TEXT.tr;
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

/* The platform's own address, the one a reader of the post can open: the
   folder the page was served from, and the platform's rather than the
   demo's. */
function platformUrl() {
  try {
    return new URL(".", window.location.href).href.replace(/demo\/$/, "");
  } catch {
    return "";
  }
}

/* The platforms a post's text is written for. */
const TEXT_PLATFORMS = ["general", "linkedin", "x", "instagram", "facebook"];
/* Where a user name written in a post becomes a mention by itself. LinkedIn
   and Facebook make nothing of a name in the text, so a post there carries
   tags alone. */
const HANDLE_PLATFORMS = ["x", "instagram"];

/* The accounts named on one platform, the university's first. */
function handlesOn(social, platform) {
  if (!social?.accounts || !HANDLE_PLATFORMS.includes(platform)) return "";
  return ["sdu", "yazem"].map((a) => social.accounts[a]?.[platform] ?? "")
    .filter(Boolean).join(" ");
}

/* The tags under a post: those of its language, then those the panel adds on
   the platform it is written for, each once. */
function tagsOn(social, lang, platform) {
  const common = social?.hashtags ? (social.hashtags[lang] ?? "") : textOf(lang).hashtags;
  const extra = platform === "general" ? "" : (social?.platform_tags?.[platform] ?? "");
  const seen = new Set();
  return `${common} ${extra}`.split(/\s+/).filter((tag) => {
    const key = tag.toLocaleLowerCase(lang === "tr" ? "tr-TR" : "en-GB");
    if (!tag || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).join(" ");
}

/* A sentence of the text as the panel sets it, the platform's own where it
   sets none. */
function sentence(social, lang, key) {
  return social?.texts?.[lang]?.[key] || textOf(lang).texts[key];
}

/* What the post says: what was earned, or the twin's level and its strongest
   area, then the centre and the platform, their accounts on X and Instagram,
   the platform's address and the tags. X counts characters, so its post names
   the centre briefly; the card carries the full name. */
function shareText(spec, lang, url, social = null, platform = "general") {
  let head = spec.kind ? fill(sentence(social, lang, spec.kind), spec.vars ?? {})
    : (spec.shareLine ?? "");
  if (spec.type === "twin") {
    head = fill(sentence(social, lang, "twin"), { n: spec.level, name: spec.levelName });
    const best = [...spec.areas].filter((a) => a.n > 0).sort((a, b) => b.p - a.p)[0];
    if (best) head += ` ${fill(sentence(social, lang, "twin_best"), { area: best.label })}`;
  }
  const lines = [head, "", sentence(social, lang, platform === "x" ? "source_x" : "source")];
  const handles = handlesOn(social, platform);
  if (handles) lines.push(handles);
  if (url) lines.push(url);
  const tags = tagsOn(social, lang, platform);
  if (tags) lines.push(tags);
  return lines.join("\n");
}

/* ------------------------------- the picture ------------------------------ */

const W = 1200, H = 630;
const INK = "#1E1A17", MUTE = "#6B625B", RED = "#B5121B", PAPER = "#FBF8F3";
const BAND = "#F2EBE3", LINE = "#E2D7CB";
const FONT = "'Archivo', system-ui, sans-serif";

/* From an unopened bud to the seal red, as the rose on the twin screen. */
const RAMP = [[0, "#F4E1DE"], [0.3, "#EFC3BE"], [0.5, "#E8A9A2"], [0.65, "#D65F58"],
              [0.8, "#C00000"], [1, "#9E0000"]];
const clamp01 = (x) => Math.max(0, Math.min(1, x));
function rampAt(p, alpha = 1) {
  const x = clamp01(p);
  let i = 1;
  while (i < RAMP.length - 1 && RAMP[i][0] < x) i++;
  const [p0, c0] = RAMP[i - 1], [p1, c1] = RAMP[i];
  const k = p1 === p0 ? 0 : (x - p0) / (p1 - p0);
  const ch = (c, at) => parseInt(c.slice(at, at + 2), 16);
  const mix = (at) => Math.round(ch(c0, at) + (ch(c1, at) - ch(c0, at)) * clamp01(k));
  return `rgba(${mix(1)},${mix(3)},${mix(5)},${alpha})`;
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) { resolve(null); return; }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function fontsReady() {
  try {
    await Promise.all(["400 20px", "600 20px", "700 40px"]
      .map((w) => document.fonts.load(`${w} ${FONT}`)));
  } catch { /* the system font stands in */ }
}

/* Words in lines that fit `width`, at most `max`; a line cut short ends in an
   ellipsis. */
function wrap(ctx, text, width, max) {
  const words = String(text ?? "").split(/\s+/).filter(Boolean);
  const lines = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last != null && ctx.measureText(`${last} ${w}`).width <= width) {
      lines[lines.length - 1] = `${last} ${w}`;
    } else {
      lines.push(w);
    }
  }
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let tail = kept[max - 1];
  while (tail.length > 1 && ctx.measureText(`${tail}…`).width > width) tail = tail.slice(0, -1);
  kept[max - 1] = `${tail.replace(/\s+$/, "")}…`;
  return kept;
}

function spaced(ctx, px) {
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${px}px`;
}

/* What every card carries: the centre's wordmark and the university's seal,
   and at the foot the platform, the centre and the platform's address. */
async function frame(ctx, s, url) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W - 140, 40, 10, W - 140, 40, 460);
  glow.addColorStop(0, "rgba(192,0,0,0.09)");
  glow.addColorStop(1, "rgba(192,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = RED;
  ctx.fillRect(0, 0, 12, H);

  const [mark, seal] = await Promise.all([loadImage(LOGO_AIARC), loadImage(LOGO_SDU)]);
  if (mark) {
    const h = 56;
    ctx.drawImage(mark, 52, 34, (mark.width * h) / mark.height, h);
  }
  if (seal) ctx.drawImage(seal, W - 52 - 66, 30, 66, 66);

  ctx.fillStyle = BAND;
  ctx.fillRect(12, H - 98, W - 12, 98);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(s.platform, 52, H - 58);
  ctx.fillStyle = MUTE;
  ctx.font = `400 18px ${FONT}`;
  ctx.fillText(s.center, 52, H - 28);
  if (url) {
    const shown = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const room = W - 52 - Math.max(
      (ctx.font = `700 22px ${FONT}`, ctx.measureText(s.platform).width),
      (ctx.font = `400 18px ${FONT}`, ctx.measureText(s.center).width)) - 52 - 40;
    let size = 21;
    ctx.font = `600 ${size}px ${FONT}`;
    while (size > 13 && ctx.measureText(shown).width > room) {
      size -= 1;
      ctx.font = `600 ${size}px ${FONT}`;
    }
    ctx.fillStyle = RED;
    ctx.textAlign = "right";
    ctx.fillText(shown, W - 52, H - 42);
    ctx.textAlign = "left";
  }
}

function nameLine(ctx, name, x, y) {
  ctx.fillStyle = RED;
  ctx.fillRect(x, y - 19, 4, 24);
  ctx.fillStyle = INK;
  ctx.font = `600 26px ${FONT}`;
  ctx.fillText(name, x + 16, y);
}

/* Something earned: its picture in a glow, what it is, its name, and the
   person's name when they want it there. */
async function drawAchievement(canvas, spec, { lang, url, name }) {
  const s = textOf(lang);
  await fontsReady();
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  await frame(ctx, s, url);

  const cx = 300, cy = 312;
  const glow = ctx.createRadialGradient(cx, cy, 30, cx, cy, 210);
  glow.addColorStop(0, "rgba(255,214,140,0.65)");
  glow.addColorStop(0.55, "rgba(232,169,162,0.28)");
  glow.addColorStop(1, "rgba(232,169,162,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 210, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "rgba(192,0,0,0.07)";
  for (let i = 0; i < 16; i += 1) {
    ctx.rotate(Math.PI / 8);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-20, -205);
    ctx.lineTo(20, -205);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const art = await loadImage(spec.art);
  if (art) ctx.drawImage(art, cx - 135, cy - 135, 270, 270);

  const x = 560, width = W - x - 60;
  let y = 196;
  ctx.fillStyle = RED;
  ctx.font = `700 21px ${FONT}`;
  spaced(ctx, 2.5);
  ctx.fillText(String(spec.caption ?? "").toLocaleUpperCase(lang === "en" ? "en" : "tr"), x, y);
  spaced(ctx, 0);
  y += 62;
  ctx.fillStyle = INK;
  ctx.font = `700 54px ${FONT}`;
  for (const line of wrap(ctx, spec.title, width, 2)) {
    ctx.fillText(line, x, y);
    y += 62;
  }
  if (spec.sub) {
    ctx.fillStyle = MUTE;
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText(spec.sub, x, y - 8);
    y += 36;
  }
  if (spec.what) {
    ctx.fillStyle = MUTE;
    ctx.font = `400 21px ${FONT}`;
    for (const line of wrap(ctx, spec.what, width, name ? 2 : 3)) {
      ctx.fillText(line, x, y);
      y += 30;
    }
  }
  if (name) nameLine(ctx, name, x, H - 132);
}

/* The twin: the seven petals as on the twin screen, the person at the centre,
   the level and each area's share and level. */
async function drawTwin(canvas, spec, { lang, url, name }) {
  const s = textOf(lang);
  await fontsReady();
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  await frame(ctx, s, url);

  const cx = 300, cy = 318, core = 46, max = 178;
  const n = spec.areas.length;
  const sector = (Math.PI * 2) / n, gap = 0.035;
  const radius = (p) => core + clamp01(p) * (max - core);

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([2, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, radius(0.5), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(cx, cy, max, 0, Math.PI * 2);
  ctx.stroke();

  spec.areas.forEach((a, i) => {
    const mid = -Math.PI / 2 + i * sector;
    const a0 = mid - sector / 2 + gap, a1 = mid + sector / 2 - gap;
    const known = a.n > 0;
    const r = radius(known ? a.p : 0.5);
    const petal = new Path2D();
    petal.arc(cx, cy, r, a0, a1);
    petal.arc(cx, cy, core, a1, a0, true);
    petal.closePath();
    if (known) {
      const fillGrad = ctx.createRadialGradient(cx, cy, core, cx, cy, max);
      fillGrad.addColorStop(0, rampAt(a.p, 0.5));
      fillGrad.addColorStop(1, rampAt(a.p, 1));
      ctx.fillStyle = fillGrad;
      ctx.fill(petal);
      ctx.strokeStyle = rampAt(a.p, 1);
      ctx.lineWidth = 1.5;
      ctx.stroke(petal);
    } else {
      ctx.fillStyle = "#F1ECE6";
      ctx.fill(petal);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#CDBFB2";
      ctx.lineWidth = 1.2;
      ctx.stroke(petal);
      ctx.setLineDash([]);
    }
    const lx = cx + Math.cos(mid) * (max + 22), ly = cy + Math.sin(mid) * (max + 22);
    ctx.fillStyle = MUTE;
    ctx.font = `600 15px ${FONT}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = Math.cos(mid) > 0.25 ? "left" : Math.cos(mid) < -0.25 ? "right" : "center";
    ctx.fillText(a.short, lx, ly);
  });
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // The person at the centre: the avatar they picked, or their initials.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, core - 4, 0, Math.PI * 2);
  ctx.fillStyle = spec.tone ?? "#E8A9A2";
  ctx.fill();
  ctx.clip();
  const face = await loadImage(spec.avatar);
  if (face) {
    ctx.drawImage(face, cx - (core - 4), cy - (core - 4), 2 * (core - 4), 2 * (core - 4));
  } else if (spec.initials) {
    ctx.fillStyle = "#fff";
    ctx.font = `700 30px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(spec.initials, cx, cy + 1);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
  ctx.restore();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, core - 3, 0, Math.PI * 2);
  ctx.stroke();

  const x = 560;
  // The person's name on one line, or the card's title on up to two, with
  // the rows drawn closer when the title takes two.
  ctx.font = `700 36px ${FONT}`;
  const title = wrap(ctx, name || s.twinTitle, W - x - 60, name ? 1 : 2);
  const two = title.length > 1;
  let y = two ? 146 : 172;
  ctx.fillStyle = RED;
  ctx.font = `700 21px ${FONT}`;
  spaced(ctx, 2.5);
  ctx.fillText(s.twinCaption, x, y);
  spaced(ctx, 0);
  ctx.fillStyle = INK;
  ctx.font = `700 36px ${FONT}`;
  for (const line of title) {
    y += 46;
    ctx.fillText(line, x, y);
  }

  const levelArt = await loadImage(spec.levelArt);
  y += 20;
  if (levelArt) ctx.drawImage(levelArt, x, y, 52, 52);
  ctx.fillStyle = INK;
  ctx.font = `600 26px ${FONT}`;
  ctx.fillText(fill(s.levelLine, { n: spec.level, name: spec.levelName }), x + (levelArt ? 66 : 0), y + 35);

  y += two ? 86 : 92;
  const step = two ? 26 : 29;
  spec.areas.forEach((a, i) => {
    const row = y + i * step;
    ctx.fillStyle = INK;
    ctx.font = `400 20px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillText(a.label, x, row);
    ctx.textAlign = "right";
    ctx.font = `600 20px ${FONT}`;
    ctx.fillStyle = a.n > 0 ? INK : MUTE;
    ctx.fillText(a.n > 0 ? s.percent(Math.round(a.p * 100)) : "—", x + 400, row);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillStyle = a.tierName ? RED : MUTE;
    ctx.fillText(a.tierName ?? s.areaNone, W - 60, row);
  });
  ctx.textAlign = "left";
}

/* ------------------------------- the dialog ------------------------------- */

/* Where a post can be opened from here, and the text written for each. No
   share address takes a picture: on a computer the card goes onto the
   clipboard on the way, to be pasted into the post. Facebook takes no text
   and Instagram has no address that opens a post, so both open at their own
   page. */
const SHARE_SITES = [
  ["linkedin", "LinkedIn", "linkedin",
   (text) => `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`],
  ["x", "X", "x", (text) => `https://x.com/intent/post?text=${encodeURIComponent(text)}`],
  ["facebook", "Facebook", "facebook", () => "https://www.facebook.com/"],
  ["whatsapp", "WhatsApp", "general", (text) => `https://wa.me/?text=${encodeURIComponent(text)}`],
  ["instagram", "Instagram", "instagram", () => "https://www.instagram.com/"],
];
/* The sites that take no text from outside: their text is copied. */
const TEXTLESS = ["facebook", "instagram"];

/* A phone or a tablet, where the apps are reached through the share list. */
function onPhone() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return navigator.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod/i.test(ua)
    || (navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua));
}

/* Whether this browser can put a picture on the clipboard. */
function picturesCopy() {
  if (typeof window === "undefined" || typeof window.ClipboardItem !== "function") return false;
  if (!navigator.clipboard?.write) return false;
  try {
    return typeof window.ClipboardItem.supports === "function"
      ? window.ClipboardItem.supports("image/png") : true;
  } catch { return false; }
}

/* A promise's outcome, or false once it has taken too long. */
function settled(promise, ms = 1500) {
  return new Promise((done) => {
    const late = setTimeout(() => done(false), ms);
    Promise.resolve(promise).then(() => { clearTimeout(late); done(true); },
                                  () => { clearTimeout(late); done(false); });
  });
}

/* A site in a new tab, cut off from this page; false when the browser
   blocked the tab. */
function openTab(href) {
  try {
    const tab = window.open(href, "_blank");
    if (!tab) return false;
    try { tab.opener = null; } catch { /* the site is already loading */ }
    return true;
  } catch { return false; }
}

/* A card to share: its picture, the person's name on it if they want, the
   text of the post, and the ways to share it. On a phone the phone's own
   sharing takes the picture and the text together. On a computer each site
   opens with its text and the picture goes onto the clipboard, or is
   downloaded where the browser cannot copy a picture. */
function ShareDialog({ spec, lang, name, onClose, social: given = null }) {
  const s = textOf(lang);
  // The name goes on the card only when the person asks for it.
  const [withName, setWithName] = useState(false);
  const [png, setPng] = useState(null);
  const [blob, setBlob] = useState(null);
  const [note, setNote] = useState(null);
  // The accounts, tags and sentences the panel sets, read when the dialog
  // opens; the panel's preview hands over what is being typed.
  const [loaded, setLoaded] = useState(null);
  const social = given ?? loaded;
  const [platform, setPlatform] = useState("general");
  const url = useMemo(() => platformUrl(), []);
  const textOn = (on) => shareText(spec, lang, url, social, on);
  const text = textOn(platform);
  useEffect(() => {
    let stop = false;
    if (loadSocial && !given) {
      Promise.resolve().then(loadSocial)
        .then((x) => { if (!stop && x?.accounts) setLoaded(x); })
        .catch(() => {});
    }
    return () => { stop = true; };
  }, []);
  const fileName = spec.type === "twin" ? "dijital-ikizim.png" : "yazem-basarim.png";
  const closeRef = useRef(null);

  useEffect(() => {
    let stop = false;
    setPng(null);
    (async () => {
      const canvas = document.createElement("canvas");
      const opts = { lang, url, name: withName ? name : null };
      try {
        if (spec.type === "twin") await drawTwin(canvas, spec, opts);
        else await drawAchievement(canvas, spec, opts);
      } catch { /* a card half drawn is still shown */ }
      if (stop) return;
      setPng(canvas.toDataURL("image/png"));
      canvas.toBlob((b) => { if (!stop) setBlob(b); }, "image/png");
    })();
    return () => { stop = true; };
  }, [spec, lang, withName, name, url]);
  useEffect(() => { closeRef.current?.focus(); }, []);

  const file = useMemo(() => {
    if (!blob) return null;
    try { return new File([blob], fileName, { type: "image/png" }); } catch { return null; }
  }, [blob, fileName]);
  const canNative = Boolean(file && typeof navigator !== "undefined" && navigator.canShare
                            && navigator.canShare({ files: [file] }));
  const phone = useMemo(() => onPhone(), []);

  const nativeShare = async () => {
    try { await navigator.share({ files: [file], text, title: s.platform }); }
    catch { /* the person cancelled */ }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setNote({ text: s.copied, kind: "copied" }); }
    catch { setNote({ text: s.copyFail, kind: "copy-failed" }); }
  };
  const download = () => {
    if (!png) return false;
    const a = document.createElement("a");
    a.href = png; a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    return true;
  };
  // A site that opens in a new tab; when the browser blocks the tab, what
  // was done with the picture and the text, and a link to the site.
  const opened = (href, label, kind, said, done) => {
    if (openTab(href)) setNote({ text: said, kind });
    else setNote({ text: `${done} ${s.blocked}`, kind: "blocked", href, label });
  };
  const openSite = (event, key, label, on, href) => {
    setPlatform(on);
    const postText = textOn(on);
    const textless = TEXTLESS.includes(key);
    if (phone && canNative) {
      // The share list takes the picture and the text to the app; an app
      // that takes no text finds it on the clipboard.
      event.preventDefault();
      if (textless) navigator.clipboard?.writeText(postText).catch(() => {});
      navigator.share({ files: [file], text: postText, title: s.platform }).catch(() => {});
      setNote({ text: [fill(s.phonePick, { site: label }), textless ? s.phoneText : ""]
                .filter(Boolean).join(" "), kind: "phone" });
      return;
    }
    if (key === "instagram") {
      // Instagram opens no post from a link: the picture is downloaded for
      // the post and the text copied for its caption.
      event.preventDefault();
      download();
      const copied = navigator.clipboard?.writeText(postText) ?? Promise.reject();
      settled(copied).then((ok) => opened(href, label, "instagram",
                                          ok ? s.instagramOpen : s.instagramNoText,
                                          ok ? s.pictureAndText : s.pictureDownloaded));
      return;
    }
    const extra = key === "facebook" ? ` ${s.facebookText}` : "";
    if (blob && picturesCopy()) {
      event.preventDefault();
      let copying;
      try { copying = navigator.clipboard.write([new window.ClipboardItem({ "image/png": blob })]); }
      catch (e) { copying = Promise.reject(e); }
      settled(copying).then((ok) => {
        if (!ok) download();
        opened(href, label, ok ? "clipboard" : "downloaded",
               fill(ok ? s.siteCopied : s.siteDownloaded, { site: label }) + extra,
               ok ? s.pictureCopied : s.pictureDownloaded);
      });
      return;
    }
    // No picture on the clipboard here: the card is downloaded and the link
    // opens the post as it is.
    download();
    setNote({ text: fill(s.siteDownloaded, { site: label }) + extra, kind: "downloaded" });
  };

  return (
    <div style={D.back} role="dialog" aria-modal="true" aria-label={s.shareHead}
      data-panel="share" data-share={spec.type}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
      <div style={D.card}>
        <div style={D.head}>
          <h2 style={D.h2}>{s.shareHead}</h2>
          <button ref={closeRef} type="button" onClick={onClose} style={D.x} aria-label={s.close}
            data-action="share-close">✕</button>
        </div>
        {png ? (
          <img src={png} alt={s.preview} data-share-card={spec.type} style={D.preview} />
        ) : (
          <div style={D.placeholder} data-share-card="making">{s.making}</div>
        )}
        {name && (
          <label style={D.check}>
            <input type="checkbox" checked={withName} data-field="share-name"
              onChange={(e) => setWithName(e.target.checked)} />
            <span>{s.showName}</span>
          </label>
        )}
        <div style={D.textCap} id="share-text-cap">{s.textCap}</div>
        <div style={D.chips} role="radiogroup" aria-label={s.textFor} data-field="share-platform">
          {TEXT_PLATFORMS.map((on) => (
            <button key={on} type="button" role="radio" aria-checked={platform === on}
              data-platform={on} onClick={() => { setPlatform(on); setNote(null); }}
              style={{ ...D.chip, ...(platform === on ? D.chipOn : null) }}>
              {s.platforms[on]}
            </button>
          ))}
        </div>
        <textarea readOnly value={text} rows={6} style={D.text} data-field="share-text"
          data-text-for={platform} aria-labelledby="share-text-cap"
          onFocus={(e) => e.target.select()} />
        {platform === "instagram" && <p style={D.hint} data-note="instagram">{s.instagramHint}</p>}
        <div style={D.row}>
          {canNative && (
            <button type="button" style={D.primary} onClick={nativeShare}
              data-action="share-native">{s.nativeShare}</button>
          )}
          <a href={png ?? undefined} download={fileName} data-action="share-download"
            style={{ ...(canNative ? D.ghost : D.primary), ...(png ? null : D.off) }}>{s.download}</a>
          <button type="button" style={D.ghost} onClick={copy} data-action="share-copy">{s.copy}</button>
        </div>
        <div style={D.sites}>
          <span style={D.sitesCap}>{s.shareOn}</span>
          {SHARE_SITES.map(([key, label, on, href]) => {
            const to = href(textOn(on), url);
            return (
              <a key={key} href={to} target="_blank" rel="noopener noreferrer"
                style={{ ...D.site, ...(png ? null : D.off) }} data-share-site={key}
                onClick={(e) => openSite(e, key, label, on, to)}>{label}</a>
            );
          })}
        </div>
        {note && (
          <p style={D.note} role="status" data-share-note={note.kind}>
            {note.text}
            {note.href && (
              <> <a href={note.href} target="_blank" rel="noopener noreferrer" style={D.noteLink}
                data-action="share-open">{note.label}</a></>
            )}
          </p>
        )}
        <p style={D.hint}>{s.linkHint}</p>
        <p style={D.hint}>{s.lede}</p>
      </div>
    </div>
  );
}

/* ----------------------------- the celebration ---------------------------- */

const CELEBRATE_CSS = `
@keyframes cel-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes cel-rise { from { transform: translateY(18px) scale(.96); opacity: 0 }
                      to { transform: none; opacity: 1 } }
@keyframes cel-pop { 0% { transform: scale(.35) rotate(-10deg); opacity: 0 }
                     60% { transform: scale(1.12) rotate(3deg); opacity: 1 }
                     100% { transform: scale(1) rotate(0) } }
@keyframes cel-spin { to { transform: translate(-50%, -50%) rotate(360deg) } }
@keyframes cel-glow { 0%, 100% { opacity: .55 } 50% { opacity: 1 } }
@keyframes cel-fall { 0% { transform: translate3d(0, -10vh, 0) rotate(var(--r)); opacity: 0 }
                      8% { opacity: 1 }
                      100% { transform: translate3d(var(--dx), 108vh, 0) rotate(calc(var(--r) + 560deg));
                             opacity: .85 } }
.cel-back { animation: cel-fade .25s ease both }
.cel-petals { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 0 }
.cel-petal { position: absolute; top: 0; width: 13px; height: 17px; opacity: 0;
             border-radius: 70% 0 70% 0; animation-name: cel-fall;
             animation-timing-function: linear; animation-iteration-count: infinite }
.cel-p0 { background: #C00000 } .cel-p1 { background: #E8A9A2 } .cel-p2 { background: #F2C14E }
.cel-card { animation: cel-rise .45s cubic-bezier(.2,.8,.2,1) both }
.cel-burst { position: absolute; left: 50%; top: 106px; width: 380px; height: 380px;
             transform: translate(-50%, -50%); border-radius: 50%;
             background: repeating-conic-gradient(from 0deg, rgba(192,0,0,.10) 0deg 9deg,
                                                  transparent 9deg 22.5deg);
             -webkit-mask-image: radial-gradient(circle, #000 28%, transparent 68%);
             mask-image: radial-gradient(circle, #000 28%, transparent 68%);
             animation: cel-spin 22s linear infinite; pointer-events: none }
.cel-halo { position: absolute; left: 50%; top: 106px; width: 210px; height: 210px;
            transform: translate(-50%, -50%); border-radius: 50%; pointer-events: none;
            background: radial-gradient(circle, rgba(255,214,140,.75), rgba(255,214,140,0) 68%);
            animation: cel-glow 2.4s ease-in-out infinite }
.cel-art { position: relative; z-index: 1; display: block; margin: 10px auto 14px;
           animation: cel-pop .8s .15s cubic-bezier(.2,.8,.2,1) both }
@media (prefers-reduced-motion: reduce) {
  .cel-petals { display: none }
  .cel-card, .cel-art { animation: cel-fade .3s both }
  .cel-burst, .cel-halo { animation: none }
}
`;

/* Something earned, celebrated: a rain of petals, the picture in a turning
   burst, what it is, and a way to share it. Several are shown one after
   another. */
function Celebration({ items, lang, name, onClose }) {
  const s = textOf(lang);
  const [i, setI] = useState(0);
  const [sharing, setSharing] = useState(null);
  const item = items[Math.min(i, items.length - 1)];
  const last = i >= items.length - 1;
  const goRef = useRef(null);
  useEffect(() => { if (!sharing) goRef.current?.focus(); }, [i, sharing]);
  const petals = useMemo(() => Array.from({ length: 28 }, (_, k) => ({
    left: (k * 37 + 11) % 100, delay: (k % 9) * 0.38, dur: 3.4 + (k % 5) * 0.6,
    rot: (k * 47) % 360, dx: ((k % 7) - 3) * 3, tint: k % 3,
  })), []);
  if (!item) return null;
  return (
    <div className="cel-back" style={C.back} role="dialog" aria-modal="true"
      aria-label={s.celebrate} data-panel="celebration" data-items={items.length}
      onKeyDown={(e) => { if (e.key === "Escape" && !sharing) onClose(); }}>
      <style>{CELEBRATE_CSS}</style>
      <div className="cel-petals" aria-hidden="true">
        {petals.map((p, k) => (
          <span key={k} className={`cel-petal cel-p${p.tint}`}
            style={{ left: `${p.left}%`, animationDelay: `${p.delay}s`,
                     animationDuration: `${p.dur}s`, "--r": `${p.rot}deg`, "--dx": `${p.dx}vw` }} />
        ))}
      </div>
      <div key={item.key} className="cel-card" style={C.card} data-celebrate={item.key}>
        <div className="cel-burst" aria-hidden="true" />
        <div className="cel-halo" aria-hidden="true" />
        {item.art && <img className="cel-art" src={item.art} alt="" width="132" height="132" />}
        <div style={C.hooray}>{s.celebrate}</div>
        <div style={C.cap}>{item.caption}</div>
        <h2 style={C.title}>{item.title}</h2>
        {item.sub && <div style={C.sub}>{item.sub}</div>}
        {item.what && <p style={C.what}>{item.what}</p>}
        {items.length > 1 && (
          <div style={C.count} data-count>{fill(s.of, { i: i + 1, n: items.length })}</div>
        )}
        <div style={C.actions}>
          {item.spec && (
            <button type="button" style={C.ghost} data-action="celebrate-share"
              onClick={() => setSharing(item.spec)}>{s.share}</button>
          )}
          <button ref={goRef} type="button" style={C.primary}
            data-action={last ? "celebrate-done" : "celebrate-next"}
            onClick={() => (last ? onClose() : setI(i + 1))}>{last ? s.done : s.next}</button>
        </div>
      </div>
      {sharing && (
        <ShareDialog spec={sharing} lang={lang} name={name} onClose={() => setSharing(null)} />
      )}
    </div>
  );
}

/* ---------------------------------- looks --------------------------------- */

const BTN = { minHeight: 44, padding: "0 18px", borderRadius: 10, fontSize: 14.5,
              fontWeight: 600, cursor: "pointer", fontFamily: FONT, display: "inline-flex",
              alignItems: "center", justifyContent: "center", textDecoration: "none" };

const C = {
  back: { position: "fixed", inset: 0, zIndex: 80, background: "rgba(20,16,14,.58)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 16 },
  card: { position: "relative", zIndex: 1, width: "min(440px, 100%)", maxHeight: "92vh",
          overflow: "hidden auto", background: "var(--card)", color: "var(--text)",
          borderRadius: 20, padding: "26px 24px 22px", textAlign: "center",
          boxShadow: "0 24px 60px rgba(0,0,0,.28)", border: "1px solid var(--line)" },
  hooray: { position: "relative", zIndex: 1, fontFamily: FONT, fontWeight: 700, fontSize: 15,
            color: "var(--accent)", letterSpacing: ".04em" },
  cap: { position: "relative", zIndex: 1, fontSize: 12.5, fontWeight: 700, letterSpacing: ".12em",
         textTransform: "uppercase", color: "var(--muted)", marginTop: 6 },
  title: { position: "relative", zIndex: 1, margin: "6px 0 4px", fontSize: 24, lineHeight: 1.2,
           fontFamily: FONT },
  sub: { position: "relative", zIndex: 1, fontSize: 14.5, color: "var(--muted)", fontWeight: 600 },
  what: { position: "relative", zIndex: 1, fontSize: 14, lineHeight: 1.5, color: "var(--muted)",
          margin: "10px 0 0" },
  count: { position: "relative", zIndex: 1, fontSize: 12.5, color: "var(--muted)", marginTop: 12 },
  actions: { position: "relative", zIndex: 1, display: "flex", gap: 10, justifyContent: "center",
             flexWrap: "wrap", marginTop: 18 },
  primary: { ...BTN, border: "none", background: "var(--accent)", color: "#fff" },
  ghost: { ...BTN, border: "1px solid var(--line)", background: "none", color: "var(--text)" },
};

const D = {
  back: { position: "fixed", inset: 0, zIndex: 90, background: "rgba(20,16,14,.55)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 16 },
  card: { width: "min(620px, 100%)", maxHeight: "94vh", overflow: "auto", background: "var(--card)",
          color: "var(--text)", borderRadius: 16, padding: "18px 18px 16px",
          border: "1px solid var(--line)", boxShadow: "0 24px 60px rgba(0,0,0,.25)",
          textAlign: "left" },
  head: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
          marginBottom: 10 },
  h2: { margin: 0, fontSize: 19, fontFamily: FONT },
  x: { background: "none", border: "none", color: "var(--muted)", fontSize: 16, cursor: "pointer",
       minWidth: 40, minHeight: 40 },
  preview: { display: "block", width: "100%", height: "auto", borderRadius: 10,
             border: "1px solid var(--line)" },
  placeholder: { aspectRatio: "1200 / 630", borderRadius: 10, border: "1px dashed var(--line)",
                 display: "flex", alignItems: "center", justifyContent: "center",
                 color: "var(--muted)", fontSize: 14 },
  check: { display: "flex", alignItems: "center", gap: 8, fontSize: 14, margin: "12px 0 0",
           cursor: "pointer" },
  textCap: { display: "grid", gap: 4, fontSize: 12.5, fontWeight: 600, color: "var(--muted)",
             margin: "12px 0 0" },
  text: { width: "100%", minHeight: 96, padding: "8px 10px", borderRadius: 8,
          border: "1px solid var(--line)", background: "var(--soft)", color: "var(--text)",
          fontFamily: FONT, fontSize: 13.5, lineHeight: 1.45, resize: "vertical" },
  row: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 },
  primary: { ...BTN, border: "none", background: "var(--accent)", color: "#fff" },
  ghost: { ...BTN, border: "1px solid var(--line)", background: "none", color: "var(--text)" },
  off: { opacity: 0.5, pointerEvents: "none" },
  sites: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10 },
  sitesCap: { fontSize: 12.5, fontWeight: 600, color: "var(--muted)" },
  chips: { display: "flex", gap: 6, flexWrap: "wrap", margin: "6px 0 8px" },
  chip: { minHeight: 34, padding: "0 12px", borderRadius: 99, border: "1px solid var(--line)",
          background: "none", color: "var(--text)", fontSize: 13, fontWeight: 600, cursor: "pointer",
          fontFamily: FONT },
  chipOn: { background: "var(--accent)", borderColor: "var(--accent)", color: "var(--on-accent, #fff)" },
  site: { ...BTN, minHeight: 38, padding: "0 14px", fontSize: 13.5, border: "1px solid var(--line)",
          color: "var(--text)", background: "var(--soft)" },
  hint: { fontSize: 12.5, lineHeight: 1.5, color: "var(--muted)", margin: "10px 0 0" },
  note: { fontSize: 13, lineHeight: 1.5, color: "var(--good, #2E7D4F)", margin: "10px 0 0" },
  noteLink: { color: "var(--accent)", fontWeight: 700 },
};

return { Celebration, ShareDialog, drawAchievement, drawTwin, platformUrl, shareText, SHARE_TEXT,
         TEXT_PLATFORMS, HANDLE_PLATFORMS };
}
