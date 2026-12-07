// VNC Radio motion layer: code-made art + animation helpers.
// Everything here is decorative (aria-hidden) and switches off under prefers-reduced-motion.
import { useEffect, Fragment } from "react";

const ACID = "#C7FF3D";
const BRAIN = "#F08AB8";
const IVORY = "#F6F3E8";

// Reveal elements marked data-reveal as they scroll into view. Re-scans when `dep` changes.
export function useReveal(dep) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll("[data-reveal]:not([data-in])"));
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach(el => el.setAttribute("data-in", ""));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.setAttribute("data-in", ""); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
}

// Split a headline into words that rise in one after another.
export function StaggerWords({ text, start = 0, step = 70, className = "" }) {
  return text.split(" ").map((w, i) => (
    <Fragment key={i}>{i > 0 && " "}<span className={`word-rise ${className}`} style={{ "--d": `${start + i * step}ms` }}>{w}</span></Fragment>
  ));
}

// Hero background: broadcast rings radiating from a tower point + flowing sound waves.
export function SignalField() {
  const waves = [
    { amp: 26, len: 220, y: 62, color: ACID, op: 0.55, dur: 9 },
    { amp: 18, len: 160, y: 70, color: BRAIN, op: 0.45, dur: 13 },
    { amp: 34, len: 300, y: 78, color: IVORY, op: 0.12, dur: 17 },
  ];
  const wavePath = (amp, len, y) => {
    // Two periods wider than the viewbox so a translate loop is seamless.
    let d = `M -${len * 2} ${y}`;
    for (let x = -len * 2; x <= 1200 + len * 2; x += len / 2) {
      const up = Math.round((x / (len / 2))) % 2 === 0;
      d += ` Q ${x + len / 4} ${y + (up ? -amp : amp)} ${x + len / 2} ${y}`;
    }
    return d;
  };
  return (
    <div className="signal-field" aria-hidden="true">
      <svg viewBox="0 0 1200 100" preserveAspectRatio="none" className="signal-waves">
        {waves.map((w, i) => (
          <path key={i} d={wavePath(w.amp, w.len, w.y)} fill="none" stroke={w.color} strokeOpacity={w.op}
            strokeWidth={i === 2 ? 1 : 1.6} vectorEffect="non-scaling-stroke"
            style={{ "--wl": `${w.len}px`, animationDuration: `${w.dur}s` }} className="wave-line"/>
        ))}
      </svg>
      <div className="signal-rings">
        {[0, 1, 2, 3].map(i => <span key={i} style={{ "--i": i }}/>)}
        <b/>
      </div>
      <div className="signal-grain"/>
    </div>
  );
}

// Live equalizer bars (CSS-driven, no audio analysis needed).
export function EqBars({ bars = 5, playing = true, color = ACID, height = 16 }) {
  return (
    <span className={`eq ${playing ? "is-playing" : ""}`} style={{ height, color }} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => <i key={i} style={{ "--i": i }}/>)}
    </span>
  );
}

// Code-made genre art for each station (sits behind/over posters as an accent layer).
export function StationArt({ mount, accent = ACID }) {
  const a = accent, b = accent === ACID ? BRAIN : ACID;
  const common = { className: `station-art art-${mount}`, viewBox: "0 0 200 200", "aria-hidden": true, preserveAspectRatio: "xMidYMid slice" };
  switch (mount) {
    case "hiphop": // spinning vinyl grooves
      return (
        <svg {...common}>
          <g className="spin">
            {Array.from({ length: 11 }, (_, i) => <circle key={i} cx="150" cy="150" r={18 + i * 9} fill="none" stroke={a} strokeOpacity={0.08 + (i % 3) * 0.05} strokeWidth="1.2"/>)}
            <path d="M150 150 L150 62" stroke={b} strokeOpacity=".5" strokeWidth="2"/>
            <circle cx="150" cy="150" r="12" fill={a} fillOpacity=".35"/>
          </g>
        </svg>
      );
    case "trap": // 808 sine + hi-hat ticks
      return (
        <svg {...common}>
          <path className="drift" d="M-200 120 Q-175 96 -150 120 T-100 120 T-50 120 T0 120 T50 120 T100 120 T150 120 T200 120 T250 120 T300 120 T350 120 T400 120" fill="none" stroke={a} strokeOpacity=".4" strokeWidth="2"/>
          {Array.from({ length: 16 }, (_, i) => <rect key={i} className="tick" style={{ "--i": i }} x={6 + i * 12.2} y="170" width="4" height={i % 4 === 0 ? 18 : 9} fill={b} fillOpacity=".45"/>)}
        </svg>
      );
    case "rnb": // soft layered silk waves
      return (
        <svg {...common}>
          {[0, 1, 2, 3].map(i => (
            <path key={i} className="sway" style={{ "--i": i }} d={`M-20 ${90 + i * 22} C 40 ${60 + i * 22}, 120 ${130 + i * 22}, 220 ${88 + i * 22}`} fill="none" stroke={i % 2 ? b : a} strokeOpacity={0.18 + i * 0.07} strokeWidth="2.2"/>
          ))}
        </svg>
      );
    case "gospel": // rays of light
      return (
        <svg {...common}>
          <g className="spin slow">
            {Array.from({ length: 18 }, (_, i) => <rect key={i} x="99" y="-40" width="2" height="140" fill={a} fillOpacity={i % 2 ? 0.08 : 0.18} transform={`rotate(${i * 20} 100 100)`}/>)}
          </g>
          <circle cx="100" cy="100" r="22" fill={IVORY} fillOpacity=".12"/>
        </svg>
      );
    case "reggae": // rolling stripes
      return (
        <svg {...common}>
          <g className="roll">
            {Array.from({ length: 14 }, (_, i) => <rect key={i} x={-200 + i * 30} y="-20" width="12" height="260" fill={i % 2 ? a : b} fillOpacity=".14" transform="skewX(-20)"/>)}
          </g>
        </svg>
      );
    default: // oldschool: cassette reels
      return (
        <svg {...common}>
          <rect x="30" y="58" width="140" height="86" rx="10" fill="none" stroke={a} strokeOpacity=".35" strokeWidth="2"/>
          {[70, 130].map(cx => (
            <g key={cx} className="spin" style={{ transformOrigin: `${cx}px 100px` }}>
              <circle cx={cx} cy="100" r="16" fill="none" stroke={b} strokeOpacity=".5" strokeWidth="2"/>
              {[0, 60, 120].map(r => <rect key={r} x={cx - 1} y="86" width="2" height="28" fill={b} fillOpacity=".5" transform={`rotate(${r} ${cx} 100)`}/>)}
            </g>
          ))}
          <rect x="60" y="128" width="80" height="8" rx="4" fill={a} fillOpacity=".2"/>
        </svg>
      );
  }
}

// All motion styles, appended after the app's base CSS.
export const motionCss = `
/* ---------- shared timing ---------- */
:root{--ease-out:cubic-bezier(.22,1,.36,1);--ease-spring:cubic-bezier(.34,1.56,.64,1)}

/* ---------- press + hover feedback ---------- */
.btn{transition:transform .18s var(--ease-out),box-shadow .25s,background .2s,border-color .2s,color .2s;will-change:transform}
.btn:active{transform:scale(.96);transition-duration:0s}
.btn-red{position:relative;overflow:hidden;isolation:isolate}
.btn-red::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,#ffffff8c 50%,transparent 65%);transform:translateX(-120%);z-index:-1}
.btn-red:hover::after{animation:sheen .9s var(--ease-out)}
@keyframes sheen{to{transform:translateX(120%)}}

/* ---------- scroll reveals ---------- */
[data-reveal]{opacity:0;transform:translateY(22px);transition:opacity .7s var(--ease-out),transform .7s var(--ease-out);transition-delay:calc(var(--i,0) * 80ms)}
[data-reveal][data-in]{opacity:1;transform:none}

/* ---------- hero ---------- */
.hero-live{position:relative;overflow:hidden}
.word-rise{display:inline-block;opacity:0;transform:translateY(.55em) rotate(2deg);animation:wordRise .8s var(--ease-out) forwards;animation-delay:var(--d)}
@keyframes wordRise{to{opacity:1;transform:none}}
.signal-field{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}
.signal-waves{position:absolute;left:0;right:0;bottom:6%;width:100%;height:46%}
.wave-line{animation:waveFlow linear infinite}
@keyframes waveFlow{to{transform:translateX(var(--wl))}}
.signal-rings{position:absolute;right:18%;top:38%;width:0;height:0}
.signal-rings span{position:absolute;left:50%;top:50%;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;border:1.5px solid ${ACID};opacity:0;transform:scale(.08);animation:ring 4.8s var(--ease-out) infinite;animation-delay:calc(var(--i) * 1.2s)}
.signal-rings span:nth-child(even){border-color:${BRAIN}}
@media(max-width:650px){.signal-rings{right:6%;top:12%}.signal-rings span{width:300px;height:300px;margin:-150px 0 0 -150px}}
.signal-rings b{position:absolute;width:12px;height:12px;margin:-6px;border-radius:50%;background:${ACID};box-shadow:0 0 0 6px ${ACID}33,0 0 40px ${ACID}}
@keyframes ring{0%{opacity:.55;transform:scale(.08)}80%{opacity:.04}100%{opacity:0;transform:scale(1)}}
.signal-grain{position:absolute;inset:0;opacity:.07;background-image:radial-gradient(${IVORY} .6px,transparent .7px);background-size:3px 3px;mix-blend-mode:overlay}
.on-air{display:inline-flex;align-items:center;gap:8px;padding:6px 12px 6px 10px;border-radius:30px;border:1px solid ${ACID}55;background:#11111499;backdrop-filter:blur(6px);font-size:10px;font-weight:800;letter-spacing:2px;color:${ACID}}
.on-air i{width:8px;height:8px;border-radius:50%;background:${ACID};position:relative}
.on-air i::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid ${ACID};animation:ping 1.6s var(--ease-out) infinite}
@keyframes ping{0%{transform:scale(.4);opacity:.9}100%{transform:scale(1.8);opacity:0}}
.hero-art-float{animation:float 7s ease-in-out infinite}
@keyframes float{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-14px) rotate(-1deg)}}

/* ---------- marquee ticker ---------- */
.brand-ticker{display:flex;overflow:hidden}
.ticker-track{display:flex;flex:none;white-space:nowrap;animation:marquee 26s linear infinite}
.ticker-track>span{margin:0 26px}
@keyframes marquee{to{transform:translateX(-50%)}}

/* ---------- station preview + cards ---------- */
.station-preview{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
@media(max-width:760px){.station-preview{grid-template-columns:1fr;gap:14px}}
.station-preview>button{transition:transform .35s var(--ease-out),border-color .25s,box-shadow .35s!important}
.station-preview>button:hover{box-shadow:0 18px 50px -20px ${ACID}55}
.station-preview>button:active{transform:scale(.98)!important;transition-duration:0s!important}
.station-art{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;mix-blend-mode:screen}
.spin{transform-origin:150px 150px;animation:spin 14s linear infinite}
.art-gospel .spin{transform-origin:100px 100px}
.spin.slow{animation-duration:40s}
@keyframes spin{to{transform:rotate(360deg)}}
.drift{animation:drift 3.2s linear infinite}
@keyframes drift{to{transform:translateX(100px)}}
.tick{transform-box:fill-box;transform-origin:bottom;animation:tick .75s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -90ms)}
@keyframes tick{to{transform:scaleY(.35)}}
.sway{animation:sway 6s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -1.4s)}
@keyframes sway{to{transform:translateY(-10px)}}
.roll{animation:roll 8s linear infinite}
@keyframes roll{to{transform:translateX(60px)}}
.station-card{transition:transform .35s var(--ease-out),border-color .25s,box-shadow .35s}
.is-live-card{border-color:${ACID};box-shadow:0 0 0 1px ${ACID}55,0 20px 60px -24px ${ACID}88}
.is-live-card::after{content:"";position:absolute;inset:-1px;border-radius:inherit;pointer-events:none;background:conic-gradient(from var(--ang,0deg),transparent 0 70%,${ACID} 85%,transparent 100%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;padding:1.5px;animation:orbit 3s linear infinite}
@property --ang{syntax:"<angle>";inherits:false;initial-value:0deg}
@keyframes orbit{to{--ang:360deg}}

/* ---------- equalizer ---------- */
.eq{display:inline-flex;align-items:flex-end;gap:2px;vertical-align:middle}
.eq i{width:3px;height:30%;border-radius:2px;background:currentColor}
.eq.is-playing i{animation:eq .9s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -.23s)}
@keyframes eq{0%{height:25%}30%{height:95%}60%{height:45%}100%{height:75%}}

/* ---------- now-playing dock ---------- */
.np-dock{animation:dockIn .55s var(--ease-spring) both}
@keyframes dockIn{from{opacity:0;transform:translate(-50%,40px) scale(.94)}to{opacity:1;transform:translate(-50%,0) scale(1)}}

/* ---------- listener top bar on phones ---------- */
@media(max-width:650px){.lf-tagline,.lf-user{display:none}.btn-sm{white-space:nowrap;padding:8px 12px}}

/* ---------- artist steps ---------- */
.artist-steps span{transition:padding .3s var(--ease-out),color .2s}
.artist-steps span:hover{padding-left:8px}

@media(prefers-reduced-motion:reduce){
  [data-reveal]{opacity:1!important;transform:none!important}
  .word-rise{opacity:1!important;transform:none!important}
  .ticker-track,.wave-line,.signal-rings span,.spin,.drift,.tick,.sway,.roll,.hero-art-float,.eq i,.is-live-card::after,.on-air i::after{animation:none!important}
}
`;
