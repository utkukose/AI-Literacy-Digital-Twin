/* ---------------------------------------------------------------------------
   Special openings.

   A window that greets people as they open the platform, for a special day or
   for a matter everyone should know about: an animation over the screen, the
   picture the panel set inside it, a title, a text, a button with a link if
   there is one, and a way to close it, or to confirm reading it when the
   notice asks for that.

   This file imports nothing, so a screen built as a single file can carry it:
   the screen that uses it hands over its React, and everything else stays
   inside openingKit so that no name meets one of the screen's own.
   --------------------------------------------------------------------------- */

export function openingKit(React) {
const { useEffect, useMemo, useRef } = React;

const OPENING_TEXT = {
  tr: { close: "Kapat", confirm: "Okudum", of: "{i} / {n}", preview: "Önizleme",
        confirmNote: "Bu bildirimi okuduğunu onaylaman bekleniyor." },
  en: { close: "Close", confirm: "I have read it", of: "{i} of {n}", preview: "Preview",
        confirmNote: "You are asked to confirm that you have read this notice." },
};
const textOf = (lang) => OPENING_TEXT[lang] ?? OPENING_TEXT.tr;

const ANIMATIONS = ["confetti", "fireworks", "petals", "snow", "light", "remembrance", "alert"];
/* The animations drawn in the colours the panel picks; snow is white, and a
   day of remembrance and a critical notice keep their own sober colours. */
const COLOURED = ["confetti", "fireworks", "petals", "light"];
const PALETTES = {
  festive: ["#E63946", "#F4A261", "#2A9D8F", "#4C8BD6", "#E9C46A", "#9B5DE5"],
  flag: ["#E30A17", "#FFFFFF", "#E30A17", "#F4F4F4", "#C8102E"],
  brand: ["#C00000", "#E8A9A2", "#F2C14E", "#9E0000", "#F4E1DE"],
  gold: ["#D4AF37", "#F5E6A8", "#B8860B", "#FFF3C4", "#E6C200"],
};

/* What an opening says in the language on screen: the English version when
   there is one, otherwise the Turkish. */
function openingWords(item, lang) {
  const en = lang === "en" && Boolean(item.title_en);
  return {
    lang: en ? "en" : "tr",
    title: (en ? item.title_en : item.title_tr) ?? "",
    body: (en ? item.body_en : item.body_tr) ?? "",
    button: en ? (item.button_en || item.button_tr) : item.button_tr,
    alt: (en ? (item.image_alt_en || item.image_alt_tr) : item.image_alt_tr) ?? "",
  };
}

/* The same pieces for the same opening each time it is drawn. */
function seeded(seed) {
  let x = (Number(seed) || 1) * 9301 + 49297;
  return () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
}

function pieces(animation, colours, seed) {
  const rnd = seeded(seed);
  const pick = () => colours[Math.floor(rnd() * colours.length) % colours.length];
  const n = { confetti: 64, petals: 30, snow: 56, light: 22, fireworks: 7 }[animation] ?? 0;
  return Array.from({ length: n }, (_, k) => ({
    k, x: rnd() * 100, y: 8 + rnd() * 52, delay: rnd() * (animation === "snow" ? 9 : 5),
    dur: animation === "snow" ? 8 + rnd() * 7 : animation === "petals" ? 6 + rnd() * 5
      : animation === "light" ? 2.2 + rnd() * 2.4 : 3.6 + rnd() * 2.8,
    size: rnd(), r: Math.floor(rnd() * 360), dx: (rnd() - 0.5) * 24, spin: 240 + rnd() * 540,
    colour: pick(), sway: 14 + rnd() * 26,
  }));
}

const CSS = `
@keyframes op-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes op-rise { from { transform: translateY(22px) scale(.97); opacity: 0 }
                     to { transform: none; opacity: 1 } }
@keyframes op-pop { 0% { transform: scale(.6); opacity: 0 } 65% { transform: scale(1.04); opacity: 1 }
                    100% { transform: scale(1) } }
@keyframes op-drop { 0% { transform: translate3d(0, -40px, 0) rotateZ(var(--r)) rotateX(0deg); opacity: 0 }
                     6% { opacity: 1 }
                     100% { transform: translate3d(var(--dx), var(--fall), 0)
                                       rotateZ(calc(var(--r) + var(--spin))) rotateX(900deg); opacity: .9 } }
@keyframes op-down { 0% { transform: translate3d(0, -40px, 0); opacity: 0 } 8% { opacity: 1 }
                     100% { transform: translate3d(0, var(--fall), 0); opacity: .9 } }
@keyframes op-sway { from { transform: translateX(calc(var(--sway) * -1)) rotate(-18deg) }
                     to { transform: translateX(var(--sway)) rotate(22deg) } }
@keyframes op-spark { 0% { transform: rotate(var(--a)) translateY(0) scaleY(1.8); opacity: 0 }
                      10% { opacity: 1 } 62% { opacity: 1 }
                      100% { transform: rotate(var(--a)) translateY(calc(var(--R) * -1)) scaleY(.5);
                             opacity: 0 } }
@keyframes op-flash { 0% { transform: translate(-50%, -50%) scale(.1); opacity: 0 }
                      12% { opacity: .95 } 100% { transform: translate(-50%, -50%) scale(1.8); opacity: 0 } }
@keyframes op-twinkle { 0%, 100% { transform: scale(.15) rotate(0deg); opacity: 0 }
                        50% { transform: scale(1) rotate(45deg); opacity: 1 } }
@keyframes op-turn { to { transform: translate(-50%, -50%) rotate(360deg) } }
@keyframes op-breathe { 0%, 100% { opacity: .38; transform: translate(-50%, -50%) scale(.94) }
                        50% { opacity: .75; transform: translate(-50%, -50%) scale(1.04) } }
@keyframes op-alarm { 0%, 100% { box-shadow: 0 0 0 0 rgba(198,40,40,.45), 0 24px 60px rgba(0,0,0,.35) }
                      50% { box-shadow: 0 0 0 10px rgba(198,40,40,0), 0 24px 60px rgba(0,0,0,.35) } }
@keyframes op-ring { 0% { transform: translate(-50%, -50%) scale(.8); opacity: .75 }
                     100% { transform: translate(-50%, -50%) scale(1.5); opacity: 0 } }

.op-root { animation: op-fade .3s ease both }
.op-root.op-remembrance { animation-duration: 1.4s }
.op-sky { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0 }
.op-card { animation: op-rise .5s cubic-bezier(.2,.8,.2,1) both }
.op-remembrance .op-card { animation: op-fade 1.8s .3s ease both }
.op-alert .op-card { animation: op-rise .45s cubic-bezier(.2,.8,.2,1) both,
                                op-alarm 2.4s .6s ease-in-out infinite }
.op-art { animation: op-pop .8s .2s cubic-bezier(.2,.8,.2,1) both }
.op-remembrance .op-art { animation: op-fade 2.2s .6s ease both }

.op-c { position: absolute; top: 0; display: block; border-radius: 2px;
        animation-name: op-drop; animation-timing-function: linear;
        animation-iteration-count: infinite; animation-fill-mode: backwards; will-change: transform }
.op-f { position: absolute; top: 0; display: block; animation-name: op-down;
        animation-timing-function: linear; animation-iteration-count: infinite;
        animation-fill-mode: backwards; will-change: transform }
.op-s { display: block; animation: op-sway 2.6s ease-in-out infinite alternate }
.op-petal { display: block; width: 15px; height: 19px; border-radius: 75% 0 75% 0;
            box-shadow: inset -2px -3px 5px rgba(0,0,0,.16) }
.op-flake { display: block; border-radius: 50%; background: #fff;
            box-shadow: 0 0 6px rgba(255,255,255,.8) }
.op-fw { position: absolute; width: 0; height: 0 }
.op-k { position: absolute; left: -2px; top: -5px; width: 4px; height: 10px; border-radius: 2px;
        transform-origin: 2px 5px; animation: op-spark 2.8s cubic-bezier(.15,.7,.3,1) infinite backwards;
        opacity: 0 }
.op-flash { position: absolute; left: 0; top: 0; width: 30px; height: 30px; border-radius: 50%;
            animation: op-flash 2.8s ease-out infinite backwards; opacity: 0 }
.op-t { position: absolute; display: block; animation: op-twinkle ease-in-out infinite backwards;
        clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%) }

.op-stage { position: relative; display: grid; place-items: center; margin: 4px auto 14px;
            min-height: 120px }
.op-light .op-stage { min-height: 336px; margin: -8px auto 6px }
.op-halo { position: absolute; left: 50%; top: 50%; width: 330px; height: 330px; border-radius: 50%;
           transform: translate(-50%, -50%); pointer-events: none;
           background: radial-gradient(circle, var(--glow) 0, transparent 66%);
           animation: op-breathe 3.6s ease-in-out infinite }
.op-turning { position: absolute; left: 50%; top: 50%; width: 330px; height: 330px; border-radius: 50%;
              transform: translate(-50%, -50%); pointer-events: none;
              background: conic-gradient(from 0deg, var(--c1), transparent 25%, var(--c2) 50%,
                                         transparent 75%, var(--c1));
              -webkit-mask-image: radial-gradient(circle, transparent 57%, #000 59%, #000 66%, transparent 69%);
              mask-image: radial-gradient(circle, transparent 57%, #000 59%, #000 66%, transparent 69%);
              animation: op-turn 7s linear infinite }
.op-rays { position: absolute; left: 50%; top: 50%; width: 360px; height: 360px; border-radius: 50%;
           transform: translate(-50%, -50%); pointer-events: none;
           background: repeating-conic-gradient(from 0deg, var(--ray) 0deg 8deg, transparent 8deg 22.5deg);
           -webkit-mask-image: radial-gradient(circle, #000 22%, transparent 66%);
           mask-image: radial-gradient(circle, #000 22%, transparent 66%);
           animation: op-turn 26s linear infinite }
.op-pulse { position: absolute; left: 50%; top: 50%; width: 96px; height: 96px; border-radius: 50%;
            border: 3px solid #C62828; transform: translate(-50%, -50%);
            animation: op-ring 1.8s ease-out infinite }

@media (prefers-reduced-motion: reduce) {
  .op-sky { display: none }
  .op-card, .op-art, .op-remembrance .op-card, .op-remembrance .op-art { animation: op-fade .3s both }
  .op-alert .op-card { animation: op-fade .3s both }
  .op-halo, .op-turning, .op-rays, .op-pulse { animation: none }
}
`;

/* What falls, bursts or twinkles over the screen. */
function Sky({ animation, colours, seed }) {
  const list = useMemo(() => pieces(animation, colours, seed), [animation, colours, seed]);
  if (animation === "confetti") {
    return list.map((p) => (
      <i key={p.k} className="op-c" style={{
        left: `${p.x}%`, width: 7 + p.size * 5, height: 11 + p.size * 7, background: p.colour,
        animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`, "--r": `${p.r}deg`,
        "--dx": `${p.dx}vw`, "--spin": `${p.spin}deg`,
        boxShadow: p.colour.toUpperCase() === "#FFFFFF" ? "0 0 0 1px rgba(0,0,0,.08)" : "none" }} />
    ));
  }
  if (animation === "petals" || animation === "snow") {
    return list.map((p) => (
      <span key={p.k} className="op-f" style={{
        left: `${p.x}%`, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }}>
        <span className="op-s" style={{ "--sway": `${p.sway}px`,
                                         animationDuration: `${2 + p.size * 2.4}s` }}>
          {animation === "petals" ? (
            <i className="op-petal" style={{
              transform: `rotate(${p.r}deg) scale(${0.75 + p.size * 0.6})`,
              background: `radial-gradient(circle at 70% 75%, ${p.colour}, ${p.colour} 55%, rgba(255,255,255,.35))` }} />
          ) : (
            <i className="op-flake" style={{ width: 3 + p.size * 7, height: 3 + p.size * 7,
                                             opacity: 0.55 + p.size * 0.4,
                                             filter: p.size > 0.7 ? "blur(1px)" : "none" }} />
          )}
        </span>
      </span>
    ));
  }
  if (animation === "fireworks") {
    return list.map((p) => (
      <span key={p.k} className="op-fw" style={{ left: `${10 + p.x * 0.8}%`, top: `${p.y}%`,
                                                 animationDelay: `${(p.k * 0.43) % 2.8}s` }}>
        <span className="op-flash" style={{
          background: `radial-gradient(circle, #fff, ${p.colour} 40%, transparent 70%)`,
          animationDelay: `${(p.k * 0.43) % 2.8}s` }} />
        {Array.from({ length: 16 }, (_, j) => (
          <i key={j} className="op-k" style={{
            "--a": `${j * 22.5 + p.r % 22}deg`, "--R": `${70 + p.size * 70}px`,
            background: j % 3 === 0 ? "#fff" : p.colour, boxShadow: `0 0 7px ${p.colour}`,
            animationDelay: `${(p.k * 0.43) % 2.8}s` }} />
        ))}
      </span>
    ));
  }
  if (animation === "light") {
    return list.map((p) => (
      <i key={p.k} className="op-t" style={{
        left: `${p.x}%`, top: `${4 + p.y * 1.6}%`, width: 10 + p.size * 16, height: 10 + p.size * 16,
        background: p.colour, filter: `drop-shadow(0 0 6px ${p.colour})`,
        animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }} />
    ));
  }
  return null;
}

/* Behind the picture: a turning ring of light, a burst of rays, a soft glow,
   or a warning's pulse. */
function Stage({ animation, colours, image, alt }) {
  const c1 = colours[0], c2 = colours[2] ?? colours[1];
  const glow = {
    remembrance: "rgba(255,196,120,.32)", alert: "rgba(198,40,40,.18)", snow: "rgba(190,220,255,.4)",
  }[animation] ?? `${c1}55`;
  if (!image && animation !== "alert") return null;
  return (
    <div className="op-stage" style={{ "--glow": glow, "--c1": c1, "--c2": c2, "--ray": `${c1}22` }}
      data-stage={animation}>
      {animation !== "alert" && <div className="op-halo" aria-hidden="true" />}
      {animation === "light" && <div className="op-turning" aria-hidden="true" />}
      {(animation === "confetti" || animation === "fireworks" || animation === "petals") && (
        <div className="op-rays" aria-hidden="true" />
      )}
      {animation === "alert" && !image && <div className="op-pulse" aria-hidden="true" />}
      {image ? (
        <img className="op-art" src={image} alt={alt} style={{
          position: "relative", zIndex: 1, display: "block",
          // Within the ring of light, the picture is drawn smaller so the ring shows round it.
          maxWidth: animation === "light" ? "min(100%, 250px)" : "min(100%, 340px)",
          maxHeight: animation === "light" ? 180 : 230, width: "auto", height: "auto",
          borderRadius: 14, objectFit: "contain",
          boxShadow: animation === "remembrance" ? "0 0 0 1px rgba(255,255,255,.14)"
            : "0 10px 30px rgba(0,0,0,.22)" }} />
      ) : (
        <div style={{ position: "relative", zIndex: 1, width: 72, height: 72, borderRadius: "50%",
                      background: "#C62828", color: "#fff", display: "grid", placeItems: "center",
                      fontSize: 40, fontWeight: 800, fontFamily: FONT }} aria-hidden="true">!</div>
      )}
    </div>
  );
}

const FONT = "'Archivo', system-ui, sans-serif";

const LOOK = {
  confetti: { back: "rgba(20,16,14,.58)" },
  fireworks: { back: "radial-gradient(ellipse at 50% 30%, rgba(34,38,84,.94), rgba(6,8,22,.96))" },
  petals: { back: "rgba(42,10,16,.55)" },
  snow: { back: "linear-gradient(180deg, rgba(14,30,58,.9), rgba(30,56,92,.84))" },
  light: { back: "radial-gradient(circle at 50% 40%, rgba(64,44,12,.8), rgba(10,8,6,.93))" },
  remembrance: { back: "rgba(5,5,7,.93)",
                 card: { background: "#17171A", color: "#ECECEC", border: "1px solid #34343A" },
                 muted: "#B9B9BF", primary: { background: "#ECECEC", color: "#17171A" } },
  alert: { back: "rgba(30,6,6,.74)",
           card: { borderTop: "6px solid #C62828" },
           title: "#B71C1C", primary: { background: "#C62828", color: "#fff" } },
};

/* One opening. In the panel's preview it stands inside a box (contained)
   rather than over the whole screen. */
function OpeningWindow({ item, lang, image = null, count = null, contained = false, height = 520,
                         preview = false, onClose, onConfirm, onGo }) {
  const s = textOf(lang);
  const w = openingWords(item, lang);
  const animation = ANIMATIONS.includes(item.animation) ? item.animation : "confetti";
  const colours = animation === "snow" ? ["#FFFFFF"]
    : COLOURED.includes(animation) ? (PALETTES[item.palette] ?? PALETTES.festive)
      : animation === "remembrance" ? ["#E8C9A0"] : ["#C62828"];
  const look = LOOK[animation];
  const confirm = Boolean(item.must_confirm);
  const goRef = useRef(null);
  useEffect(() => { if (!contained) goRef.current?.focus(); }, [item.id, contained]);
  const link = typeof item.link === "string" && /^(https:\/\/\S+|#[a-z0-9][a-z0-9/_-]*)$/i.test(item.link)
    ? item.link : null;
  const outside = link?.startsWith("https://");
  const titleId = `op-title-${item.id ?? "new"}${contained ? "-p" : ""}`;
  const muted = look.muted ?? "var(--muted)";
  const primary = { ...BTN, border: "none", background: "var(--accent)", color: "#fff",
                    ...(look.primary ?? null) };
  const ghost = { ...BTN, border: `1px solid ${animation === "remembrance" ? "#4A4A52" : "var(--line)"}`,
                  background: "none", color: look.card?.color ?? "var(--text)" };
  const long = w.body.length > 220;

  return (
    <div className={`op-root op-${animation}`} role="dialog" aria-modal={contained ? undefined : "true"}
      aria-labelledby={titleId} data-panel="opening" data-opening={item.id ?? "new"}
      data-animation={animation} data-confirm={confirm ? "1" : undefined}
      onKeyDown={(e) => { if (e.key === "Escape" && !confirm) { e.stopPropagation(); onClose?.(); } }}
      style={{ position: contained ? "absolute" : "fixed", inset: 0, zIndex: contained ? 1 : 100,
               display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
               background: look.back, "--fall": contained ? `${height + 60}px` : "110vh",
               overflow: "hidden" }}>
      <style>{CSS}</style>
      <div className="op-sky" aria-hidden="true">
        <Sky animation={animation} colours={colours} seed={item.id ?? 7} />
      </div>
      <div className="op-card" style={{
        position: "relative", zIndex: 1, width: "min(460px, 100%)",
        maxHeight: contained ? "calc(100% - 8px)" : "92vh", overflow: "hidden auto",
        background: "var(--card)", color: "var(--text)", borderRadius: 20,
        padding: "24px 24px 20px", textAlign: "center", border: "1px solid var(--line)",
        boxShadow: "0 24px 60px rgba(0,0,0,.35)", fontFamily: FONT, ...(look.card ?? null) }}>
        {preview && (
          <div style={{ position: "absolute", left: 12, top: 10, fontSize: 11, fontWeight: 700,
                        letterSpacing: ".1em", textTransform: "uppercase", color: muted }}
            data-preview-badge>{s.preview}</div>
        )}
        <Stage animation={animation} colours={colours} image={image} alt={w.alt} />
        <h2 id={titleId} lang={w.lang} data-user-content style={{
          margin: "4px 0 8px", fontSize: 23, lineHeight: 1.25, fontWeight: 700,
          color: look.title ?? "inherit", overflowWrap: "anywhere" }}>{w.title}</h2>
        {w.body && (
          <p lang={w.lang} data-user-content data-field="opening-body" style={{
            margin: "0 0 6px", fontSize: 15, lineHeight: 1.55, whiteSpace: "pre-line",
            textAlign: long ? "left" : "center", color: animation === "remembrance" ? "#DADADF" : "inherit",
            overflowWrap: "anywhere" }}>{w.body}</p>
        )}
        {confirm && (
          <p style={{ margin: "10px 0 0", fontSize: 13, color: muted, fontWeight: 600 }}
            data-note="opening-confirm">{s.confirmNote}</p>
        )}
        {count && (
          <div style={{ fontSize: 12.5, color: muted, marginTop: 10 }} data-count>
            {s.of.replace("{i}", count.i).replace("{n}", count.n)}</div>
        )}
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap",
                      marginTop: 16 }}>
          {link && w.button && (
            <a href={link} target={outside ? "_blank" : undefined}
              rel={outside ? "noopener noreferrer" : undefined}
              style={confirm ? ghost : primary} data-action="opening-go" lang={w.lang}
              onClick={(e) => { if (preview) e.preventDefault(); onGo?.(link); }}>{w.button}</a>
          )}
          {confirm ? (
            <button ref={goRef} type="button" style={primary} data-action="opening-confirm"
              onClick={() => onConfirm?.()}>{s.confirm}</button>
          ) : (
            <button ref={goRef} type="button" style={link && w.button ? ghost : primary}
              data-action="opening-close" onClick={() => onClose?.()}>{s.close}</button>
          )}
        </div>
      </div>
    </div>
  );
}

const BTN = { minHeight: 44, padding: "0 20px", borderRadius: 10, fontSize: 14.5, fontWeight: 600,
              cursor: "pointer", fontFamily: FONT, display: "inline-flex", alignItems: "center",
              justifyContent: "center", textDecoration: "none" };

return { OpeningWindow, OPENING_TEXT, ANIMATIONS, COLOURED, PALETTES, openingWords };
}
