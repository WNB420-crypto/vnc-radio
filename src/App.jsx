import { useState, useEffect, useRef, useCallback, useMemo, Fragment } from "react";
import { useReveal, useSpotlight, useScrollVars, StaggerWords, SignalField, EqBars, StationArt, motionCss } from "./motion.jsx";
import { supabase } from "./supabase.js";
const LOGO = "/vnc-radio-logo.png";
const LOGO_GIF = "https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_125220_8598851b-0b6b-4b6c-9b38-916724ac8f50.gif";
const HERO_3D  = "https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_125220_bf7b41a0-5a00-4a28-9bb6-41459b607653.png";
// Higgsfield key art (Dec 2026 redesign) — no logos in these; brand logos above are unchanged.
const HERO_BG  = "https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261207_014003_9a249246-c2ae-41b1-92f0-64a6de95f557.png";
const STATION_ART = {
  hiphop: "https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261207_014003_3e5d5191-1f4c-41c3-9623-b32779c45e7b.png",
  trap:   "https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261207_014004_7bb9f9f7-5020-4228-8b6b-96412b501faf.png",
  rnb:    "https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261207_014004_ab2ec1f2-5214-497a-b748-17109fe88f83.png",
  gospel: "https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261207_014004_3a15fc36-6c10-49d4-ab41-dc69b3c01287.png",
};
const BG_TEX   = "https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_125221_af94d147-c335-4b95-9f41-43fd7b7786e0.png";


// Brand Kit: Ink / Acid / Brain / Ivory
const T = {
  black: "#111114",      // INK
  slate: "#1A1A1E",      // card bg
  slateLight: "#222226", // elevated card
  border: "#2A2A30",     // subtle border
  acid: "#C7FF3D",       // ACID green — primary accent
  acidDim: "#8FB82A",    // dimmed acid
  brain: "#F08AB8",      // BRAIN pink
  ivory: "#F6F3E8",      // IVORY — primary text
  chrome: "#9A9A9E",     // secondary text
  white: "#F6F3E8",      // alias for ivory
  // kept for semantic use in status tags
  green: "#C7FF3D",      // map green → acid
  red: "#C7FF3D",        // map red → acid (primary CTA)
  amber: "#F08AB8",      // map amber → brain pink
  blue: "#C7FF3D",       // map blue → acid
  purple: "#F08AB8",     // map purple → brain pink
};

const css = `
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:${T.black};color:${T.ivory};font-family:'Inter',sans-serif;min-height:100vh}
  ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:${T.slate}}::-webkit-scrollbar-thumb{background:${T.acid};border-radius:3px}
  .barlow{font-family:'Barlow Condensed',sans-serif;font-weight:800;letter-spacing:1px;text-transform:uppercase}
  .bebas{font-family:'Barlow Condensed',sans-serif;font-weight:800;letter-spacing:2px;text-transform:uppercase}
  .mono{font-family:'JetBrains Mono',monospace}
  .tag{display:inline-block;padding:2px 8px;border-radius:3px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px}
  .tag-live{background:${T.acid};color:${T.black}}
  .tag-on{background:${T.acid}22;color:${T.acid};border:1px solid ${T.acid}55}
  .tag-off{background:#ffffff11;color:${T.chrome};border:1px solid ${T.border}}
  .tag-sub{background:${T.brain}22;color:${T.brain};border:1px solid ${T.brain}55}
  .tag-fm{background:${T.acid}22;color:${T.acid};border:1px solid ${T.acid}44}
  .card{background:${T.slate};border:1px solid ${T.border};border-radius:10px;padding:16px}
  .card-hover:hover{border-color:${T.acid}55;transform:translateY(-1px);transition:all .2s}
  .btn{padding:8px 18px;border-radius:6px;font-size:13px;font-weight:700;cursor:pointer;border:none;transition:all .2s;letter-spacing:.5px;text-transform:uppercase;font-family:'Barlow Condensed',sans-serif;font-size:14px}
  .btn-red{background:${T.acid};color:${T.black}}.btn-red:hover{background:#d9ff4d;box-shadow:0 0 20px ${T.acid}55}
  .btn-ghost{background:transparent;color:${T.chrome};border:1px solid ${T.border}}.btn-ghost:hover{border-color:${T.acid};color:${T.acid}}
  .btn-amber{background:${T.brain};color:${T.black}}.btn-amber:hover{background:#f5a0c8}
  .btn-sm{padding:5px 12px;font-size:12px}
  input,select,textarea{background:${T.slateLight};border:1px solid ${T.border};color:${T.ivory};border-radius:6px;padding:9px 12px;font-size:13px;font-family:'Inter',sans-serif;width:100%;outline:none;transition:border .2s}
  input:focus,select:focus,textarea:focus{border-color:${T.acid}88;box-shadow:0 0 0 2px ${T.acid}15}
  label{font-size:12px;color:${T.chrome};display:block;margin-bottom:4px;font-weight:500}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
  .grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
  .flex{display:flex;align-items:center}.gap4{gap:4px}.gap8{gap:8px}.gap12{gap:12px}.gap16{gap:16px}
  .sb{justify-content:space-between}.wrap{flex-wrap:wrap}
  .mt4{margin-top:4px}.mt8{margin-top:8px}.mt12{margin-top:12px}.mt16{margin-top:16px}.mt24{margin-top:24px}
  .mb4{margin-bottom:4px}.mb8{margin-bottom:8px}.mb12{margin-bottom:12px}.mb16{margin-bottom:16px}.mb24{margin-bottom:24px}
  .stat-num{font-family:'Barlow Condensed',sans-serif;font-size:34px;font-weight:800;line-height:1;letter-spacing:1px}
  .stat-label{font-size:11px;color:${T.chrome};margin-top:4px;text-transform:uppercase;letter-spacing:1px}
  .section-title{font-family:'Barlow Condensed',sans-serif;font-weight:800;font-size:18px;letter-spacing:3px;color:${T.acid};margin-bottom:12px;text-transform:uppercase}
  .waveform-bar{display:inline-block;background:${T.acid};border-radius:2px;animation:wave var(--d,.6s) ease-in-out infinite alternate;transform-origin:bottom}
  @keyframes wave{from{height:var(--min,4px)}to{height:var(--max,20px)}}
  .pulse{animation:pulse 2s ease-in-out infinite}@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
  .fade-in{animation:fadeIn .3s ease}@keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
  .sidebar-item{padding:10px 14px;border-radius:7px;cursor:pointer;font-size:13px;font-weight:600;display:flex;align-items:center;gap:10px;transition:all .15s;color:${T.chrome};margin-bottom:2px;text-transform:uppercase;letter-spacing:.5px;font-family:'Barlow Condensed',sans-serif;font-size:15px}
  .sidebar-item:hover{background:${T.slateLight};color:${T.ivory}}
  .sidebar-item.active{background:${T.acid}18;color:${T.acid};border-left:3px solid ${T.acid}}
  .progress-bar{height:4px;background:${T.border};border-radius:2px;overflow:hidden}
  .progress-fill{height:100%;border-radius:2px;transition:width .5s}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{text-align:left;padding:8px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:${T.acid};border-bottom:1px solid ${T.border};font-weight:700}
  td{padding:10px 12px;border-bottom:1px solid ${T.border}22;vertical-align:middle}
  tr:hover td{background:${T.slateLight}88}
  .switch{position:relative;display:inline-block;width:40px;height:22px}
  .switch input{opacity:0;width:0;height:0}
  .slider{position:absolute;cursor:pointer;inset:0;background:${T.border};border-radius:22px;transition:.3s}
  .slider:before{content:"";position:absolute;height:16px;width:16px;left:3px;bottom:3px;background:white;border-radius:50%;transition:.3s}
  input:checked + .slider{background:${T.acid}}
  input:checked + .slider:before{transform:translateX(18px)}
  .ai-msg{padding:12px 14px;border-radius:8px;font-size:13px;line-height:1.5;margin-bottom:8px}
  .ai-msg.assistant{background:${T.slateLight};border-left:3px solid ${T.acid}}
  .ai-msg.user{background:${T.acid}14;border-left:3px solid ${T.brain}}
  .station-card{background:${T.slate};border:1px solid ${T.border};border-radius:12px;padding:20px;position:relative;overflow:hidden;cursor:pointer;transition:all .2s}
  .station-card:hover{border-color:${T.acid};transform:translateY(-2px);box-shadow:0 4px 24px ${T.acid}18}
  .station-card.favorited{border-color:${T.brain}}
  .station-card::before{content:"";position:absolute;top:0;left:0;right:0;height:3px}
  .station-card.red::before{background:${T.acid}}.station-card.amber::before{background:${T.brain}}
  .station-card.blue::before{background:${T.acid}}.station-card.green::before{background:${T.acid}}
  .station-card.purple::before{background:${T.brain}}
  .modal-overlay{position:fixed;inset:0;background:#000000dd;display:flex;align-items:center;justify-content:center;z-index:200;padding:20px}
  .modal-box{background:${T.slate};border-radius:16px;padding:28px;width:100%;max-width:480px;max-height:90vh;overflow-y:auto;border:1px solid ${T.border}}
  .notification{position:fixed;top:20px;right:20px;z-index:999;background:${T.black};border:1px solid ${T.acid};border-radius:8px;padding:12px 18px;font-size:13px;font-weight:600;color:${T.acid};animation:slideIn .3s ease;font-family:'Barlow Condensed',sans-serif;font-size:15px;letter-spacing:.5px;text-transform:uppercase}
  @keyframes slideIn{from{transform:translateX(100%);opacity:0}to{transform:translateX(0);opacity:1}}
  .sub-banner{background:linear-gradient(135deg,${T.brain}18,${T.brain}0a);border:1px solid ${T.brain}44;border-radius:10px;padding:14px 18px;margin-bottom:16px}
  .error-msg{color:#ff6b6b;font-size:12px;margin-top:6px}
  .success-msg{color:${T.acid};font-size:12px;margin-top:6px}
  .acid-glow{box-shadow:0 0 30px ${T.acid}30}
  .brain-glow{box-shadow:0 0 20px ${T.brain}30}
  @media(max-width:768px){.grid2,.grid3,.grid4{grid-template-columns:1fr}}
:root{color-scheme:dark}html{scroll-behavior:smooth}body{overflow-x:hidden}button,a,input,select{touch-action:manipulation}button:focus-visible,a:focus-visible{outline:3px solid #F08AB8;outline-offset:4px}a{color:inherit;text-decoration:none}button{font-family:inherit}.demo-strip{padding:8px 24px;background:#23251b;color:#c7ff3d;font-size:10px;font-weight:800;letter-spacing:1.5px;text-align:center}.demo-strip span{font-weight:400;letter-spacing:.2px;color:#c8cbbd;margin-left:16px}.brand-home{max-width:1600px;margin:auto;background:#111114}.brand-nav{height:100px;margin:0 5%;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #343438}.brand-word{display:flex;align-items:center;font-family:'Barlow Condensed',Impact,sans-serif;font-size:31px;font-weight:900;font-style:italic;letter-spacing:-.5px}.brand-word img{width:65px;height:65px;object-fit:contain;margin-right:12px}.brand-dot{font-size:16px;color:#c7ff3d;align-self:flex-start;margin-top:10px;margin-left:4px}.brand-nav nav{display:flex;gap:32px;align-items:center;font-size:13px;font-weight:600}.btn{border-radius:50px;padding:13px 24px;font-size:17px;letter-spacing:.3px;min-height:44px}.btn-sm{padding:9px 16px;font-size:14px}.btn-ghost{color:#f6f3e8;border-color:#505056}.brand-hero{display:grid;grid-template-columns:1.1fr 1fr;align-items:center;min-height:660px;padding:65px 5% 70px;overflow:hidden;position:relative}.eyebrow{font-size:10px;letter-spacing:2px;font-weight:700;color:#c7ff3d;line-height:1.6}.hero-copy .eyebrow{display:flex;align-items:center;gap:10px}.eyebrow>span{width:6px;height:6px;background:#c7ff3d;border-radius:100%}h1{font-family:'Barlow Condensed',Impact,sans-serif;font-size:clamp(64px,7.8vw,116px);font-weight:900;line-height:.88;letter-spacing:-2px;margin:26px 0}em{font-style:italic;color:#f08ab8}h1 em{display:inline-block}p{line-height:1.7}.hero-copy>p{font-size:14px;max-width:390px;color:#b0b0b5;margin:25px 0}.hero-actions{display:flex;gap:12px}.hero-actions .btn{min-width:160px}.hero-actions .btn span{margin-left:30px}.hero-foot{font-size:10px;letter-spacing:2px;margin-top:40px;color:#aaaab0;display:flex;gap:18px}.hero-foot span{color:#f08ab8}.hero-art{position:relative;display:flex;align-items:center;justify-content:center;min-height:500px}.hero-art>img{width:100%;max-width:510px;position:relative;z-index:1;transform:rotate(-7deg);filter:drop-shadow(0 20px 30px #0008)}.signal-orbit{position:absolute;width:90%;aspect-ratio:1;border:2px solid #c7ff3d42;border-radius:100%;transform:rotate(-20deg) scaleY(.85)}.orbit-two{width:112%;border-color:#c7ff3d29}.orbit-three{width:132%;border-color:#c7ff3d19}.art-label{position:absolute;right:8px;top:0;font-size:9px;letter-spacing:3px;color:#a9a9ad}.art-sticker{position:absolute;bottom:0;right:0;z-index:2;background:#c7ff3d;color:#111114;font-family:'Barlow Condensed',Impact,sans-serif;font-size:26px;font-weight:900;line-height:.95;padding:20px 25px;border-radius:50%;transform:rotate(12deg)}.brand-ticker{background:#c7ff3d;color:#111114;padding:14px 0;white-space:nowrap;overflow:hidden;font-family:'Barlow Condensed',Impact,sans-serif;font-size:25px;font-weight:800;letter-spacing:1px;transform:rotate(-1deg);width:100%}.brand-ticker span{margin:0 25px}.brand-section{padding:75px 5%}.section-heading{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:28px;gap:20px}h2{font-family:'Barlow Condensed',Impact,sans-serif;font-size:clamp(34px,3.5vw,54px);font-weight:900;line-height:1;letter-spacing:-.7px;margin-top:10px}h2>span{color:#f08ab8}.text-link{background:none;color:#f6f3e8;border:0;padding:10px 0;font-size:12px;cursor:pointer;border-bottom:1px solid #68686c}.frequency-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}.frequency-card{text-align:left;background:#1b1b1e;color:#f6f3e8;padding:22px;border:1px solid #333338;border-radius:16px;overflow:hidden;cursor:pointer;transition:.2s}.frequency-card:hover{border-color:#c7ff3d;transform:translateY(-4px)}.frequency-top{display:flex;justify-content:space-between;font-size:10px;letter-spacing:1.5px;color:#b1b1b5}.frequency-top>span:last-child{color:#c7ff3d;font-size:22px}.frequency-art{height:155px;position:relative;overflow:hidden;margin:12px 0 22px}.frequency-number{font-family:'Barlow Condensed',Impact,sans-serif;font-size:150px;font-weight:900;line-height:1;color:#c7ff3d;position:relative;z-index:1;font-style:italic}.frequency-1 .frequency-number{color:#f08ab8}.frequency-2 .frequency-number{color:#f6f3e8}.record-groove{height:250px;width:250px;border-radius:50%;border:1px solid #c7ff3d44;position:absolute;left:38%;top:0;background:repeating-radial-gradient(circle,transparent 0 10px,#c7ff3d25 11px 12px)}.frequency-1 .record-groove{filter:hue-rotate(180deg)}.frequency-card h3{font-family:'Barlow Condensed',Impact,sans-serif;font-size:32px;font-weight:800;margin:4px 0}.frequency-card p{font-size:12px;color:#aaaab0}.artist-feature{margin:0 5% 80px;border:1px solid #3b3038;border-radius:24px;background:#1e1a1e;display:grid;grid-template-columns:.8fr 1fr;overflow:hidden}.artist-poster{max-height:660px;overflow:hidden}.artist-poster img{width:100%;height:100%;object-fit:cover}.artist-copy{padding:50px}.artist-copy h2{font-size:clamp(45px,5.3vw,80px);line-height:.94}.artist-copy>p{font-size:13px;color:#bab4bb;max-width:400px;margin:20px 0}.artist-steps{display:grid;gap:0;margin:24px 0}.artist-steps span{display:flex;gap:20px;color:#f08ab8;font-size:12px;padding:13px 0;border-bottom:1px solid #ffffff12}.artist-steps b{color:#f6f3e8;font-weight:500}.artist-copy>.text-link{margin-left:18px}.brand-footer{padding:25px 5% 35px;border-top:1px solid #333338;display:flex;align-items:center;justify-content:space-between;gap:20px}.brand-footer p{font-size:10px;color:#99999f;letter-spacing:2px}.console-sidebar{position:sticky;top:0;height:100vh;background:#17171b!important}.sidebar-logo{width:150px;display:block;margin:0 auto}.sidebar-item{border:0;background:none;text-align:left;width:100%;min-height:48px;border-radius:10px;font-size:16px}.sidebar-item.active{border-left:0;background:#c7ff3d;color:#111114}.console-content{min-width:0}.console-banner{position:relative;display:flex;align-items:center;justify-content:space-between;padding:24px 32px;background:radial-gradient(ellipse at right,#f08ab81c,transparent 65%),#1e1e22;border:1px solid #3b3b40;border-radius:20px;margin-bottom:28px;overflow:hidden}.console-banner h2{font-size:44px;margin:8px 0}.console-banner p{color:#aaaab0;font-size:12px}.console-banner img{width:165px;transform:rotate(8deg);margin:-15px 0}.console-content .card{border-radius:16px;padding:22px;background:#1a1a1f}.console-content .stat-num{font-size:43px}.console-content .section-title{font-size:20px;letter-spacing:1.3px}.console-content .grid4{gap:16px}.tag{border-radius:30px;padding:5px 10px;font-size:9px;white-space:nowrap}input,select,textarea{min-height:44px;border-radius:10px}table{display:block;overflow-x:auto;white-space:normal}.grid2,.grid3,.grid4{min-width:0}.grid2>*{min-width:0}.station-card{border-radius:18px;padding:25px}.section-title{letter-spacing:1.5px}.modal-box{border-radius:22px}.notification{max-width:calc(100vw - 30px)}
@media(min-width:1600px){h1{font-size:116px}}
@media(max-width:1000px){.brand-hero{min-height:550px;padding-top:45px}.hero-art{min-height:380px}.hero-actions{flex-wrap:wrap}.console-sidebar{width:76px!important}.console-sidebar .sidebar-item{justify-content:center;padding:12px}.console-sidebar .sidebar-item span:nth-child(2){display:none}.sidebar-logo{width:48px}.console-sidebar>div:first-child{padding:14px 8px!important}.console-sidebar>div:first-child div[style]{font-size:0!important}.console-content .grid4{grid-template-columns:repeat(2,1fr)}.artist-copy{padding:30px}.brand-nav nav{gap:18px}}
@media(max-width:650px){.demo-strip{font-size:9px;padding:8px 12px;line-height:1.6}.demo-strip span{display:block;margin-left:0;font-size:9px}.brand-nav{height:80px}.brand-word{font-size:25px}.brand-word img{width:48px;height:48px;margin-right:7px}.brand-nav nav>a{display:none}.brand-nav .btn{font-size:14px;padding:9px 18px}.brand-hero{grid-template-columns:1fr;padding:34px 6% 35px;gap:15px}.hero-copy .eyebrow{font-size:8px;letter-spacing:1.5px}h1{font-size:64px;margin:24px 0;letter-spacing:-1px}.hero-copy>p{font-size:13px;margin:18px 0}.hero-actions{flex-wrap:nowrap;gap:8px}.hero-actions .btn{min-width:0;padding:12px 18px;font-size:15px}.hero-actions .btn span{margin-left:10px}.hero-foot{margin-top:25px;font-size:9px;gap:14px}.hero-art{min-height:350px;margin-top:20px}.hero-art>img{max-width:320px;width:87%}.art-label{top:0}.art-sticker{font-size:21px;padding:15px 20px;right:6px}.brand-ticker{font-size:20px}.brand-section{padding:45px 6%}.section-heading{display:block}.section-heading .text-link{margin-top:10px}h2{font-size:36px}.frequency-grid{grid-template-columns:1fr;gap:14px}.frequency-art{height:110px}.frequency-number{font-size:115px}.frequency-card{padding:20px}.frequency-card h3{font-size:30px}.artist-feature{grid-template-columns:1fr;margin:0 6% 40px}.artist-poster{max-height:350px}.artist-poster img{object-position:center 39%}.artist-copy{padding:28px}.artist-copy h2{font-size:62px}.artist-copy>.text-link{margin-left:10px}.brand-footer{flex-wrap:wrap;padding:25px 6%}.brand-footer p{width:100%;order:3;font-size:8px}.console-shell{display:block!important}.console-sidebar{position:relative;width:100%!important;height:auto;display:block!important;border-right:0!important}.console-sidebar>div:first-child{display:none}.console-sidebar>div:nth-child(2){display:flex;gap:4px;overflow-x:auto;padding:10px!important}.console-sidebar .sidebar-item{min-width:52px;width:52px;flex-shrink:0}.console-sidebar>div:last-child{display:flex;justify-content:flex-end;padding:2px 10px!important}.console-sidebar>div:last-child .sidebar-item:last-child{display:none}.console-sidebar>div:last-child .sidebar-item{width:auto;min-height:32px;font-size:11px}.console-content>div{padding:16px!important}.console-banner{padding:22px 18px;margin-bottom:20px}.console-banner h2{font-size:31px}.console-banner .eyebrow{font-size:8px}.console-banner p{font-size:10px}.console-banner img{width:90px;margin:0 -8px 0 5px}.console-content .card{padding:16px}.console-content .stat-num{font-size:32px}.console-content .stat-label{font-size:9px}.console-content .grid4{gap:10px}.console-content .grid2{grid-template-columns:1fr}.console-content .section-title{font-size:18px}.console-content .grid4 .card .flex>div:last-child:not(:first-child){display:none}.flex.sb{gap:12px;flex-wrap:wrap}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}

`;

// ============================================================
// STREAM URLS & STATION DEFINITIONS
// ============================================================
// ─── STREAM URLS ─────────────────────────────────────────────
// Replace these with your actual Icecast mountpoint URLs.
// Format for self-hosted Railway Icecast: http://your-icecast.up.railway.app/hiphop
// Format for Zeno.fm:  https://stream.zeno.fm/YOUR_STREAM_ID
// Format for Shoutcast: http://your-host:PORT/stream
// Icecast server: https://vnc-icecast-production.up.railway.app
// Each mountpoint must be created by connecting a source (e.g. BUTT) on that path
const STREAM_URLS = {
  1: "https://vnc-icecast-production.up.railway.app/hiphop",   // VNC Hot 97
  2: "https://vnc-icecast-production.up.railway.app/trap",     // VNC Trap City
  3: "https://vnc-icecast-production.up.railway.app/rnb",      // VNC R&B Vibes
  4: "https://vnc-icecast-production.up.railway.app/gospel",   // VNC Gospel Hour
  5: "https://vnc-icecast-production.up.railway.app/reggae",   // VNC Reggae Wave
  6: "https://vnc-icecast-production.up.railway.app/oldschool",// VNC Old School
};

// Real station definitions — no fake listener counts
const STATIONS = [
  { id:1, name:"VNC Hip-Hop",   genre:"Hip-Hop",        mount:"hiphop",    color:"red",   desc:"The hottest Hip-Hop hits",    poster:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_044805_24fbf1b1-fca5-4779-8ef7-17cf92faf70b.png", avatar:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_125221_0061a3cd-c823-4836-9a46-8193e2f31dc4.png" },
  { id:2, name:"VNC Trap City", genre:"Trap",            mount:"trap",      color:"amber", desc:"Pure trap, all day",          poster:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_044809_f0a9adc6-ec3f-4aa0-9cea-7c25a05079a6.png", avatar:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_125221_085754e4-860e-4f8a-a84f-02fecf17ba58.png" },
  { id:3, name:"VNC R&B Vibes", genre:"R&B / Soul",      mount:"rnb",       color:"blue",  desc:"Smooth R&B for the culture",  poster:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_044814_76a85692-8e04-48c0-9d20-7550051b32f0.png", avatar:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_125219_c7234f10-6eec-42f4-a084-229d2e996446.png" },
  { id:4, name:"VNC Gospel",    genre:"Gospel / Praise", mount:"gospel",    color:"green", desc:"Lift every voice",            poster:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_044819_79bfebf2-c25e-4f8b-9a1e-4782a0a9c3e2.png", avatar:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_125219_f667210c-1494-4f63-861b-2c47200bb22e.png" },
  { id:5, name:"VNC Reggae",    genre:"Reggae",          mount:"reggae",    color:"purple",desc:"One love, all vibes",         poster:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_044824_1f07d9bd-0d80-4052-8857-7ab4b6a1e817.png", avatar:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_125220_ec9d069d-a981-4040-b5e4-ebaa25c0f0cf.png" },
  { id:6, name:"VNC Old School",genre:"Old School",      mount:"oldschool", color:"red",   desc:"90s & 2000s classics",        poster:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_044830_4f73458b-8e99-400d-b4bf-84d99eee24ba.png", avatar:"https://d8j0ntlcm91z4.cloudfront.net/user_3JQfpSXI6PJEecC1VRyCoyO60tj/hf_20261128_125222_1f96172b-327b-4cce-b77a-d32536d04e9f.png" },
];

// ============================================================
// NOW PLAYING STORY CARD GENERATOR
// Draws a 9:16 canvas card suitable for Instagram Stories / TikTok
// ============================================================
async function generateNowPlayingCard({ station, nowPlaying, logoUrl }) {
  const W = 1080, H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Helper: load an image cross-origin
  const loadImg = (src) => new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = () => res(null); // fail silently — keep drawing without it
    img.src = src;
  });

  // ── Background: station poster blurred, then dark overlay ──
  const posterImg = station?.poster ? await loadImg(station.poster) : null;
  if (posterImg) {
    ctx.filter = "blur(60px) brightness(0.35)";
    // scale to cover
    const scale = Math.max(W / posterImg.width, H / posterImg.height);
    const sw = posterImg.width * scale, sh = posterImg.height * scale;
    ctx.drawImage(posterImg, (W - sw) / 2, (H - sh) / 2, sw, sh);
    ctx.filter = "none";
  } else {
    ctx.fillStyle = "#111114";
    ctx.fillRect(0, 0, W, H);
  }

  // Dark gradient overlay top + bottom
  const topGrad = ctx.createLinearGradient(0, 0, 0, H * 0.5);
  topGrad.addColorStop(0, "rgba(0,0,0,0.85)");
  topGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topGrad; ctx.fillRect(0, 0, W, H);

  const botGrad = ctx.createLinearGradient(0, H * 0.5, 0, H);
  botGrad.addColorStop(0, "rgba(0,0,0,0)");
  botGrad.addColorStop(1, "rgba(0,0,0,0.92)");
  ctx.fillStyle = botGrad; ctx.fillRect(0, 0, W, H);

  // ── Station avatar / poster centered ──
  const avatarImg = station?.avatar ? await loadImg(station.avatar) : posterImg;
  if (avatarImg) {
    const r = 320;
    const cx = W / 2, cy = H * 0.42;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatarImg, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    // Acid green ring
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = "#C7FF3D";
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  // ── VNC Radio logo top-left ──
  const logoImg = logoUrl ? await loadImg(logoUrl) : null;
  if (logoImg) {
    const lh = 90;
    const lw = logoImg.width * (lh / logoImg.height);
    ctx.drawImage(logoImg, 60, 70, lw, lh);
  }

  // ── "NOW PLAYING" label ──
  ctx.fillStyle = "#C7FF3D";
  ctx.font = "bold 52px 'Arial Narrow', Arial, sans-serif";
  ctx.letterSpacing = "8px";
  ctx.textAlign = "center";
  ctx.fillText("NOW PLAYING", W / 2, H * 0.68);

  // ── Track title ──
  const title = nowPlaying?.title || station?.name || "VNC Radio";
  ctx.fillStyle = "#F6F3E8";
  ctx.font = "bold 88px Arial, sans-serif";
  ctx.letterSpacing = "0px";
  // Word wrap at ~18 chars per line
  const wrapText = (text, maxWidth) => {
    const words = text.split(" ");
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line); line = w;
      } else { line = test; }
    }
    if (line) lines.push(line);
    return lines;
  };
  const titleLines = wrapText(title, W - 120);
  titleLines.slice(0, 3).forEach((ln, i) => {
    ctx.fillText(ln, W / 2, H * 0.74 + i * 100);
  });

  // ── Artist ──
  if (nowPlaying?.artist) {
    ctx.fillStyle = "#F08AB8";
    ctx.font = "600 62px Arial, sans-serif";
    ctx.fillText(nowPlaying.artist, W / 2, H * 0.74 + titleLines.slice(0, 3).length * 100 + 20);
  }

  // ── Station name pill ──
  const pillY = H * 0.88;
  const pillText = station?.name || "VNC Radio";
  ctx.font = "bold 46px Arial, sans-serif";
  const pillW = ctx.measureText(pillText).width + 80;
  const pillX = (W - pillW) / 2;
  ctx.fillStyle = "rgba(199,255,61,0.15)";
  ctx.beginPath();
  ctx.roundRect(pillX, pillY - 50, pillW, 72, 36);
  ctx.fill();
  ctx.strokeStyle = "#C7FF3D";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#C7FF3D";
  ctx.fillText(pillText, W / 2, pillY + 12);

  // ── URL footer ──
  ctx.fillStyle = "rgba(246,243,232,0.4)";
  ctx.font = "38px Arial, sans-serif";
  ctx.fillText("vncradio.media", W / 2, H - 80);

  return canvas;
}

// ============================================================
// UTILITIES
// ============================================================
function Waveform({ bars=12, height=28, active=true }) {
  // Stable random values — computed once per bar count, never on re-render
  const barData = useMemo(() => Array.from({ length:bars }, () => ({
    min: (Math.random()*4+2).toFixed(1),
    max: (Math.random()*(height-6)+6).toFixed(1),
    d:   (Math.random()*0.4+0.4).toFixed(2),
  })), [bars, height]);

  return (
    <div className="flex gap4" style={{ alignItems:"flex-end", height }}>
      {barData.map((b,i) => (
        <div key={i} className="waveform-bar" style={{
          width:3,
          "--min":`${b.min}px`,
          "--max":`${b.max}px`,
          "--d":`${b.d}s`,
          animationDelay:`${(i*0.07).toFixed(2)}s`,
          opacity:active?1:0.3,
          animationPlayState:active?"running":"paused",
        }}/>
      ))}
    </div>
  );
}

function StatCard({ label, value, sub, color=T.red, icon }) {
  return (
    <div className="card">
      <div className="flex sb">
        <div>
          <div className="stat-num" style={{ color }}>{value}</div>
          <div className="stat-label">{label}</div>
          {sub && <div style={{ fontSize:11, color:T.green, marginTop:4 }}>↑ {sub}</div>}
        </div>
        {icon && <div style={{ fontSize:28, opacity:.4 }}>{icon}</div>}
      </div>
    </div>
  );
}

function Notification({ msg, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 3500); return () => clearTimeout(t); }, []);
  return <div className="notification">{msg}</div>;
}

function ProgressBar({ val, max, color=T.red }) {
  return (
    <div className="progress-bar">
      <div className="progress-fill" style={{ width:`${Math.min(100,(val/max)*100)}%`, background:color }}/>
    </div>
  );
}

// ============================================================
// AI ASSISTANT
// ============================================================
function AIHelper({ adminCreds }) {
  const [messages, setMessages] = useState([
    { role:"assistant", text:"Hey! I'm your VNC Radio AI assistant. I can help you craft social media campaigns, pitch ad partnerships, write station bios, or draft outreach to brands. What do you need?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  const send = useCallback(async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    const updatedMessages = [...messages, { role:"user", text:userMsg }];
    setMessages(updatedMessages);
    setLoading(true);
    try {
      const res = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages, adminUser: adminCreds?.user, adminPass: adminCreds?.pass }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role:"assistant", text: data.reply || "Sorry, I couldn't get a response right now." }]);
    } catch {
      setMessages(prev => [...prev, { role:"assistant", text:"Connection error. Please try again." }]);
    }
    setLoading(false);
  }, [input, loading, messages, adminCreds]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages]);

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"calc(100vh - 120px)" }}>
      <div className="flex gap8 mb16">
        <div style={{ width:36, height:36, borderRadius:"50%", background:`${T.acid}18`, border:`1px solid ${T.acid}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>🤖</div>
        <div>
          <div style={{ fontWeight:600 }}>VNC AI Growth Assistant</div>
          <div style={{ fontSize:11, color:T.green }} className="flex gap4"><span className="pulse" style={{ width:6, height:6, borderRadius:"50%", background:T.green, display:"inline-block" }}/> Online</div>
        </div>
      </div>
      <div style={{ flex:1, overflowY:"auto", paddingRight:4 }}>
        {messages.map((m,i) => (
          <div key={i} className={`ai-msg ${m.role}`} style={{ whiteSpace:"pre-wrap" }}>{m.text}</div>
        ))}
        {loading && <div className="ai-msg assistant pulse">Thinking...</div>}
        <div ref={endRef}/>
      </div>
      <div className="flex gap8 mt12">
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key==="Enter" && send()} placeholder="Ask about campaigns, pitches, social posts..."/>
        <button className="btn btn-red" onClick={send} disabled={loading}>Send</button>
      </div>
      <div className="flex gap8 mt8 wrap">
        {["Write an Instagram promo post","Pitch a brand for ads","Draft station intro copy","Grow listener strategy"].map(s => (
          <button key={s} className="btn btn-ghost btn-sm" onClick={() => setInput(s)}>{s}</button>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// ADMIN SECTIONS
// ============================================================
function AdminOverview({ users, adminCreds }) {
  const subCount = users.listeners.filter(u => u.subscribed).length;
  const approvedArtists = users.artists.filter(u => u.status === 'approved').length;
  const pendingArtists = users.artists.filter(u => u.status === 'pending').length;
  const [resetting, setResetting] = useState(false);
  const [resetResult, setResetResult] = useState(null);

  async function resetAllPasswords() {
    if (!window.confirm("Reset ALL user passwords? Each account gets its own random temporary password, shown here once. Send each one privately; users must set a new password when they log in.")) return;
    setResetting(true); setResetResult(null);
    try {
      const res = await fetch("/api/admin-reset-passwords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminUser: adminCreds?.user, adminPass: adminCreds?.pass })
      });
      const j = await res.json().catch(() => ({}));
      setResetResult(j);
    } catch(e) { setResetResult({ error: e.message }); }
    setResetting(false);
  }

  return (
    <div className="fade-in">
      <div className="flex sb mb16 wrap gap8">
        <div>
          <div className="bebas" style={{ fontSize:26 }}>BROADCAST COMMAND CENTER</div>
          <div style={{ fontSize:12, color:T.chrome }}>VNC Radio Network — Live data</div>
        </div>
        <div className="flex gap8">
          <span className="tag tag-live pulse">● LIVE</span>
          <span className="tag tag-on">6 Stations On Air</span>
        </div>
      </div>
      {/* ── Password Reset Tool ── */}
      <div className="card mb16" style={{ borderColor: T.brain + "44" }}>
        <div className="flex sb wrap gap8" style={{ alignItems:"center" }}>
          <div>
            <div style={{ fontWeight:700, fontSize:14, marginBottom:2 }}>🔐 Password Reset Tool</div>
            <div style={{ fontSize:12, color:T.chrome }}>Give every account its own random temporary password. Users must set a new one on next login.</div>
          </div>
          <button className="btn btn-amber" onClick={resetAllPasswords} disabled={resetting} style={{ whiteSpace:"nowrap" }}>
            {resetting ? "Resetting…" : "Reset All Passwords"}
          </button>
        </div>
        {resetResult && (
          <div style={{ marginTop:12, padding:"10px 14px", borderRadius:6, background: resetResult.error ? "#ff444422" : T.acid + "22", border: `1px solid ${resetResult.error ? "#ff4444" : T.acid}44`, fontSize:13 }}>
            {resetResult.error
              ? `❌ Error: ${resetResult.error}`
              : `✅ Done — ${resetResult.total} accounts reset, ${resetResult.failed} failed. Copy these now; they won't be shown again.`}
            {!resetResult.error && (resetResult.results || []).filter(r => r.ok).length > 0 && (
              <div style={{ marginTop:10, maxHeight:240, overflowY:"auto", display:"flex", flexDirection:"column", gap:6 }}>
                {resetResult.results.filter(r => r.ok).map(r => (
                  <div key={r.email} className="flex sb gap8" style={{ alignItems:"center", fontSize:12 }}>
                    <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", minWidth:0 }}>{r.email}</span>
                    <span className="flex gap8" style={{ alignItems:"center", flex:"none" }}>
                      <code style={{ fontFamily:"monospace" }}>{r.tempPassword}</code>
                      <button className="btn" style={{ padding:"2px 8px", fontSize:11 }} onClick={() => { try { navigator.clipboard.writeText(r.tempPassword); } catch {} }}>Copy</button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="grid4 mb16">
        <StatCard label="Registered Listeners" value={users.listeners.length} sub={`${subCount} PRO`} color={T.acid} icon="📻"/>
        <StatCard label="Stations Live" value={6} sub="All streaming" color={T.acid} icon="🎙️"/>
        <StatCard label="Approved Artists" value={approvedArtists} sub={pendingArtists > 0 ? `${pendingArtists} pending` : "none pending"} color={T.brain} icon="🎤"/>
        <StatCard label="Pro Subscribers" value={subCount} sub="Paid accounts" color={T.brain} icon="👑"/>
      </div>
      <div className="grid2 mb16">
        <div className="card">
          <div className="section-title">STATIONS ON AIR</div>
          {STATIONS.map(s => (
            <div key={s.id} className="flex sb mb8" style={{ padding:"8px 0", borderBottom:`1px solid ${T.border}22` }}>
              <div className="flex gap8">
                <div style={{ width:8, height:8, borderRadius:"50%", background:T.green, marginTop:4 }} className="pulse"/>
                <div>
                  <div style={{ fontWeight:600, fontSize:13 }}>{s.name}</div>
                  <div style={{ fontSize:11, color:T.chrome }}>{s.genre}</div>
                </div>
              </div>
              <div className="flex gap8">
                <Waveform bars={8} height={20} active={true}/>
                <span className="tag tag-on" style={{ fontSize:9 }}>LIVE</span>
              </div>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="section-title">LISTENER ANALYTICS</div>
          <div style={{ color:T.chrome, fontSize:13, textAlign:"center", padding:"32px 0" }}>
            <div style={{ fontSize:28, marginBottom:8 }}>📊</div>
            <div>Listener data will appear here</div>
            <div style={{ fontSize:11, marginTop:4 }}>as your audience grows</div>
          </div>
        </div>
      </div>
      <div className="grid2 mb16">
        <div className="card">
          <div className="section-title">REGISTERED LISTENERS ({users.listeners.length})</div>
          {users.listeners.length === 0 ? (
            <div style={{ color:T.chrome, fontSize:13, textAlign:"center", padding:"20px 0" }}>No listener accounts yet</div>
          ) : users.listeners.slice(0,8).map((u,i) => (
            <div key={i} className="flex sb mb8" style={{ fontSize:13, borderBottom:`1px solid ${T.border}22`, paddingBottom:8 }}>
              <div>
                <div style={{ fontWeight:600 }}>{u.name}</div>
                <div style={{ fontSize:11, color:T.chrome }}>{u.email}</div>
              </div>
              <span className={`tag ${u.subscribed?"tag-sub":"tag-off"}`}>{u.subscribed?"PRO":"FREE"}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="section-title">REGISTERED ARTISTS ({users.artists.length})</div>
          {users.artists.length === 0 ? (
            <div style={{ color:T.chrome, fontSize:13, textAlign:"center", padding:"20px 0" }}>No artist accounts yet</div>
          ) : users.artists.slice(0,8).map((u,i) => (
            <div key={i} className="flex sb mb8" style={{ fontSize:13, borderBottom:`1px solid ${T.border}22`, paddingBottom:8 }}>
              <div>
                <div style={{ fontWeight:600 }}>{u.artistName || u.artist_name}</div>
                <div style={{ fontSize:11, color:T.chrome }}>{u.genre} · {u.email}</div>
              </div>
              <span className={`tag ${u.status==='approved'?'tag-on':u.status==='rejected'?'tag-off':'tag-sub'}`}>
                {u.status==='approved'?'APPROVED':u.status==='rejected'?'REJECTED':'PENDING'}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <div className="section-title">AD CAMPAIGNS</div>
        <div style={{ color:T.chrome, fontSize:13, textAlign:"center", padding:"32px 0" }}>
          <div style={{ fontSize:28, marginBottom:8 }}>💼</div>
          <div>No active ad campaigns yet</div>
          <div style={{ fontSize:11, marginTop:4 }}>Use the Ad Manager to set up brand partnerships</div>
        </div>
      </div>
    </div>
  );
}

function StationManager({ notify }) {
  return (
    <div className="fade-in">
      <div className="flex sb mb16">
        <div className="bebas" style={{ fontSize:22 }}>STATION MANAGER</div>
        <span className="tag tag-on">6 Stations Active</span>
      </div>
      <div className="card mb16" style={{ background:`${T.acid}09`, border:`1px solid ${T.acid}33` }}>
        <div className="flex gap8">
          <span style={{ fontSize:20 }}>🎙️</span>
          <div>
            <div style={{ fontWeight:700, fontSize:14 }}>All 6 VNC Radio stations are streaming via Liquidsoap + Icecast</div>
            <div style={{ fontSize:12, color:T.chrome }}>Upload MP3s to Supabase Storage buckets to populate each station</div>
          </div>
        </div>
      </div>
      <div className="grid2">
        {STATIONS.map(s => (
          <div key={s.id} className="card card-hover">
            <div className="flex sb mb8">
              <div>
                <div style={{ fontWeight:700, fontSize:15 }}>{s.name}</div>
                <div style={{ fontSize:11, color:T.chrome }}>{s.genre}</div>
              </div>
              <div className="flex gap8">
                <span className="tag tag-live pulse">LIVE</span>
              </div>
            </div>
            <div style={{ fontSize:12, color:T.chrome, marginBottom:12 }}>{s.desc}</div>
            <div className="mb12">
              <div className="stat-label">Icecast Mountpoint</div>
              <div className="mono" style={{ fontSize:12, color:T.acid }}>{s.mount}</div>
            </div>
            <Waveform bars={14} height={24} active={true}/>
            <div className="flex gap8 mt12">
              <a
                href={`https://vnc-icecast-production.up.railway.app${s.mount}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost btn-sm"
              >▶ Stream URL</a>
              <button className="btn btn-ghost btn-sm" onClick={() => notify("Configure via Supabase Storage bucket")}>Upload Tracks</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Analytics() {
  return (
    <div className="fade-in">
      <div className="bebas mb16" style={{ fontSize:22 }}>ANALYTICS & INSIGHTS</div>
      <div className="card mb16" style={{ textAlign:"center", padding:"48px 20px" }}>
        <div style={{ fontSize:48, marginBottom:12 }}>📈</div>
        <div style={{ fontFamily:"'Barlow Condensed',sans-serif", fontSize:24, fontWeight:800, letterSpacing:2, marginBottom:8 }}>ANALYTICS COMING SOON</div>
        <div style={{ color:T.chrome, fontSize:13, maxWidth:400, margin:"0 auto" }}>
          Real-time listener data, spin counts, geographic breakdowns and revenue analytics will appear here as your audience grows.
        </div>
      </div>
      <div className="card">
        <div className="section-title">BROADCAST SIGNAL — ALL STATIONS</div>
        <div className="grid3">
          {STATIONS.map(s => (
            <div key={s.id} style={{ background:T.slateLight, borderRadius:8, padding:14, border:`1px solid ${T.border}` }}>
              <div className="flex sb mb8">
                <div style={{ fontWeight:600, fontSize:13 }}>{s.name}</div>
                <span className="tag tag-on">LIVE</span>
              </div>
              <div style={{ fontSize:11, color:T.chrome, marginBottom:8 }}>{s.genre}</div>
              <div className="mono" style={{ fontSize:11, color:T.acid, marginBottom:8 }}>{s.mount}</div>
              <Waveform bars={16} height={20} active={true}/>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ArtistPortal({ notify, users, adminCreds, onRefreshUsers }) {
  const [showAdd, setShowAdd] = useState(false);
  const pendingArtists = users.artists.filter(a => !a.status || a.status === "pending");
  const approvedArtists = users.artists.filter(a => a.status === "approved");
  const rejectedArtists = users.artists.filter(a => a.status === "rejected");

  const handleArtistAction = async (artistId, action) => {
    try {
      const res = await fetch("/api/approve-artist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artistId, action, adminUser: adminCreds?.user, adminPass: adminCreds?.pass }),
      });
      const data = await res.json();
      if (data.ok) {
        notify(action === "approve" ? "Artist approved ✅" : "Artist rejected ❌");
        onRefreshUsers?.();
      } else {
        notify("Error: " + (data.error || "Unknown error"));
      }
    } catch {
      notify("Could not reach server");
    }
  };

  return (
    <div className="fade-in">
      <div className="flex sb mb16">
        <div>
          <div className="bebas" style={{ fontSize:22 }}>ARTIST PORTAL</div>
          <div style={{ fontSize:12, color:T.chrome }}>{users.artists.length} registered · {pendingArtists.length} pending approval</div>
        </div>
        <div className="flex gap8">
          <button className="btn btn-ghost btn-sm" onClick={() => { onRefreshUsers?.(); notify("Refreshing artist list..."); }}>↻ Refresh</button>
          <button className="btn btn-red" onClick={() => setShowAdd(!showAdd)}>+ Add Artist</button>
        </div>
      </div>

      {/* ── PENDING APPLICATIONS — TOP ── */}
      {pendingArtists.length > 0 ? (
        <div className="card mb16 fade-in" style={{ border:`1px solid ${T.acid}55`, background:`${T.acid}08` }}>
          <div className="section-title" style={{ color:T.acid }}>⏳ PENDING ARTIST APPLICATIONS ({pendingArtists.length})</div>
          {pendingArtists.map((a) => (
            <div key={a.id} className="flex sb" style={{ padding:"12px 0", borderBottom:`1px solid ${T.border}` }}>
              <div>
                <div style={{ fontWeight:700, fontSize:14 }}>{a.artist_name || a.name}</div>
                <div style={{ fontSize:11, color:T.chrome }}>{a.genre} · {a.label || "Independent"} · {a.email}</div>
              </div>
              <div className="flex gap8">
                <button className="btn btn-red btn-sm" onClick={() => handleArtistAction(a.id, "approve")}>Approve</button>
                <button className="btn btn-ghost btn-sm" onClick={() => handleArtistAction(a.id, "reject")}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card mb16" style={{ background:`${T.border}33` }}>
          <div style={{ color:T.chrome, fontSize:13, textAlign:"center", padding:"12px 0" }}>
            ✅ No pending applications
          </div>
        </div>
      )}

      {showAdd && (
        <div className="card mb16 fade-in">
          <div className="section-title">REGISTER ARTIST MANUALLY</div>
          <div className="grid2">
            <div><label>Artist Name</label><input placeholder="Stage name"/></div>
            <div><label>Genre</label><input placeholder="Hip-Hop, R&B..."/></div>
            <div><label>Label / Imprint</label><input placeholder="VNC Records or Independent"/></div>
            <div><label>Revenue Split %</label><input type="number" placeholder="70"/></div>
          </div>
          <button className="btn btn-red mt12" onClick={() => { notify("Artist registered!"); setShowAdd(false); }}>Register Artist</button>
        </div>
      )}

      {/* ── APPROVED ARTISTS ── */}
      <div className="card mb16">
        <div className="section-title">APPROVED ARTISTS ({approvedArtists.length})</div>
        {approvedArtists.length === 0 ? (
          <div style={{ color:T.chrome, fontSize:13, textAlign:"center", padding:"20px 0" }}>No approved artists yet</div>
        ) : (
          <div className="grid2">
            {approvedArtists.map((a) => (
              <div key={a.id} style={{ background:T.slateLight, borderRadius:8, padding:14, border:`1px solid ${T.border}` }}>
                <div className="flex sb mb8">
                  <div>
                    <div style={{ fontWeight:700, fontSize:14 }}>{a.artist_name || a.name}</div>
                    <div style={{ fontSize:11, color:T.chrome }}>{a.genre} · {a.label || "Independent"}</div>
                  </div>
                  <span className="tag tag-on">APPROVED</span>
                </div>
                <div style={{ fontSize:11, color:T.chrome }}>{a.email}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── REJECTED ARTISTS ── */}
      {rejectedArtists.length > 0 && (
        <div className="card">
          <div className="section-title" style={{ color:T.chrome }}>REJECTED ({rejectedArtists.length})</div>
          {rejectedArtists.map((a) => (
            <div key={a.id} className="flex sb" style={{ padding:"10px 0", borderBottom:`1px solid ${T.border}22`, fontSize:13 }}>
              <div>
                <div style={{ fontWeight:600 }}>{a.artist_name || a.name}</div>
                <div style={{ fontSize:11, color:T.chrome }}>{a.genre} · {a.email}</div>
              </div>
              <div className="flex gap8">
                <span className="tag tag-off">REJECTED</span>
                <button className="btn btn-ghost btn-sm" onClick={() => handleArtistAction(a.id, "approve")}>Reconsider</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AdManager({ notify }) {
  return (
    <div className="fade-in">
      <div className="flex sb mb16">
        <div className="bebas" style={{ fontSize:22 }}>AD MANAGEMENT</div>
        <button className="btn btn-red" onClick={() => notify("Contact brands to set up ad campaigns")}>+ New Campaign</button>
      </div>
      <div className="card mb16" style={{ textAlign:"center", padding:"48px 20px" }}>
        <div style={{ fontSize:48, marginBottom:12 }}>💼</div>
        <div style={{ fontFamily:"'Barlow Condensed',sans-serif", fontSize:24, fontWeight:800, letterSpacing:2, marginBottom:8 }}>NO ACTIVE CAMPAIGNS</div>
        <div style={{ color:T.chrome, fontSize:13, maxWidth:400, margin:"0 auto", lineHeight:1.6 }}>
          Use the AI Assistant to draft brand pitches and start landing ad partnerships. Your campaigns will appear here once brands are onboarded.
        </div>
        <button className="btn btn-amber mt16" onClick={() => notify("Opening AI Assistant...")}>
          🤖 Draft a Brand Pitch
        </button>
      </div>
      <div className="card">
        <div className="section-title">BRAND OUTREACH PIPELINE</div>
        <div style={{ fontSize:12, color:T.chrome, marginBottom:12 }}>Use the AI Assistant to generate personalized pitches for these potential partners</div>
        <div className="grid3">
          {["Nike","Hennessy","McDonald's","Cash App","Sprite","Beats by Dre"].map(brand => (
            <div key={brand} style={{ background:T.slateLight, borderRadius:8, padding:12, border:`1px solid ${T.border}` }}>
              <div className="flex sb">
                <div style={{ fontWeight:600, fontSize:13 }}>{brand}</div>
                <span className="tag tag-off">Prospect</span>
              </div>
              <button className="btn btn-ghost btn-sm mt8" style={{ width:"100%" }} onClick={() => notify(`AI drafting pitch for ${brand}`)}>Draft Pitch</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Support({ notify }) {
  return (
    <div className="fade-in">
      <div className="bebas mb16" style={{ fontSize:22 }}>CUSTOMER SUPPORT</div>
      <div className="card" style={{ textAlign:"center", padding:"48px 20px" }}>
        <div style={{ fontSize:48, marginBottom:12 }}>🎧</div>
        <div style={{ fontFamily:"'Barlow Condensed',sans-serif", fontSize:24, fontWeight:800, letterSpacing:2, marginBottom:8 }}>SUPPORT QUEUE EMPTY</div>
        <div style={{ color:T.chrome, fontSize:13, maxWidth:400, margin:"0 auto", lineHeight:1.6 }}>
          No open support tickets. Listener inquiries and reports will appear here once your audience grows.
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ADMIN DASHBOARD
// ============================================================
const ADMIN_TABS = [
  { id:"overview", label:"Overview", icon:"📊" },
  { id:"stations", label:"Stations", icon:"📻" },
  { id:"analytics", label:"Analytics", icon:"📈" },
  { id:"artists", label:"Artist Portal", icon:"🎤" },
  { id:"ads", label:"Ad Manager", icon:"💼" },
  { id:"support", label:"Support", icon:"🎧" },
  { id:"ai", label:"AI Assistant", icon:"🤖" },
];

function AdminDashboard({ onLogout, notify, users, adminCreds, onRefreshUsers }) {
  const [tab, setTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const renderContent = () => {
    switch(tab) {
      case "overview": return <AdminOverview users={users} adminCreds={adminCreds}/>;
      case "stations": return <StationManager notify={notify}/>;
      case "analytics": return <Analytics/>;
      case "artists": return <ArtistPortal notify={notify} users={users} adminCreds={adminCreds} onRefreshUsers={onRefreshUsers}/>;
      case "ads": return <AdManager notify={notify}/>;
      case "support": return <Support notify={notify}/>;
      case "ai": return <AIHelper adminCreds={adminCreds}/>;
      default: return null;
    }
  };
  return (
    <div className="console-shell" style={{ display:"flex", minHeight:"100vh" }}>
      <div className="console-sidebar" style={{ width:sidebarOpen?220:76, background:T.slate, borderRight:`1px solid ${T.border}`, transition:"width .2s", flexShrink:0, display:"flex", flexDirection:"column" }}>
        <div style={{ padding:"16px 14px", borderBottom:`1px solid ${T.border}` }}>
          {sidebarOpen ? (
            <div>
              <img className="sidebar-logo" src={LOGO} alt="VNC Radio"/>
              <div style={{ fontSize:9, color:T.chrome, letterSpacing:2, marginTop:2 }}>ADMIN CONSOLE</div>
            </div>
          ) : (
            <img src={LOGO} alt="VNC Radio" style={{width:46}}/>
          )}
        </div>
        <div style={{ flex:1, padding:"10px 8px", overflowY:"auto" }}>
          {ADMIN_TABS.map(t => (
            <button title={t.label} key={t.id} className={`sidebar-item ${tab===t.id?"active":""}`} onClick={() => { setTab(t.id); }}>
              <span style={{ fontSize:16 }}>{t.icon}</span>
              {sidebarOpen && <span>{t.label}</span>}
            </button>
          ))}
        </div>
        <div style={{ padding:"10px 8px", borderTop:`1px solid ${T.border}` }}>
          <div className="sidebar-item" onClick={onLogout}><span>🚪</span>{sidebarOpen && <span>Logout</span>}</div>
          <div className="sidebar-item" onClick={() => setSidebarOpen(!sidebarOpen)}><span>{sidebarOpen?"◀":"▶"}</span>{sidebarOpen && <span>Collapse</span>}</div>
        </div>
      </div>
      <div className="console-content" style={{ flex:1, overflow:"auto" }}>
        <div style={{ padding:"20px 24px", maxWidth:1400, margin:"0 auto" }}>
          <div className="console-banner"><div><span className="eyebrow">VNC RADIO / CONTROL ROOM</span><h2>BEHIND THE <em>SOUND.</em></h2><p>Your stations. Your artists. One frequency.</p></div><img src={LOGO} alt="VNC Radio"/></div>{renderContent()}
        </div>
      </div>
    </div>
  );
}

// ── Helper: parse structured filename to display label ───────
// Format: ArtistName--TrackTitle[_feat_X]--Year[_E].(mp3|m4a)
// Opens RV Global already signed in as this artist (a one-time link from our server), so no password is asked.
// The tab opens first, inside the tap, so phones don't block it as a pop-up.
async function openRVGlobal() {
  const w = window.open("", "_blank");
  try {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    const res = await fetch("/api/rv-portal-link", { method: "POST", headers: { Authorization: "Bearer " + (token || "") } });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.url) throw new Error(j.error || "RV Global isn't available right now");
    if (w) w.location.href = j.url; else window.location.href = j.url;
  } catch (e) {
    if (w) w.close();
    alert(e.message || "Couldn't open RV Global. Try again.");
  }
}

// Opens SoundoVault already signed in as this artist.
// VNC Radio and SoundoVault share the SAME Supabase project, so the
// artist's current session tokens are already valid on SoundoVault.
// We navigate the current tab (not a popup) to avoid hash-stripping
// issues with the blank-window trick on iOS Safari.
async function openSoundoVault() {
  const SOUNDOVAULT_URL = 'https://soundovault-app-production.up.railway.app';
  try {
    const { data } = await supabase.auth.getSession();
    const session = data?.session;
    if (!session?.access_token) throw new Error("Sign in again to open SoundoVault");
    // Use query params (not hash) — Brave/iOS strips URL hashes on cross-origin
    // navigation before the page loads, so the hash never arrives.
    // SoundoVault reads these params and calls setSession() directly.
    const params = new URLSearchParams({
      sso_access_token: session.access_token,
      sso_refresh_token: session.refresh_token,
    });
    const url = `${SOUNDOVAULT_URL}/portal?${params.toString()}`;
    window.location.href = url;
  } catch (e) {
    alert(e.message || "Couldn't open SoundoVault. Try again.");
  }
}

// Sends a track's details (ISRC included) to RV Global. Non-blocking: an upload never waits on it or fails because of it.
async function sendTrackToRV(meta, station, file) {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token; if (!token) return;
    fetch("/api/rv-track", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ title: meta.title || "", featuring: meta.featuring || "", isrc: meta.isrc || "", year: meta.year || "", explicit: meta.explicit || "", station, file }) }).catch(() => {});
  } catch {}
}

function parseTrackName(filename) {
  const base = filename.replace(/\.(mp3|m4a)$/i, "");
  const parts = base.split("--");
  if (parts.length < 2) return { artist: "", title: base.replace(/_/g," "), year: "", explicit: false };
  const artist = (parts[0] || "").replace(/_/g, " ");
  const titleRaw = (parts[1] || "").replace(/_E$/, "");
  const yearRaw = (parts[2] || "").replace(/_E$/, "");
  const isExplicit = (parts[2] || "").endsWith("_E") || (parts[1] || "").endsWith("_E");
  const featMatch = titleRaw.match(/^(.+?)_feat_(.+)$/);
  const title = featMatch ? featMatch[1].replace(/_/g," ") + " ft. " + featMatch[2].replace(/_/g," ") : titleRaw.replace(/_/g," ");
  return { artist, title, year: yearRaw, explicit: isExplicit };
}

// ── Station folder name from station id ─────────────────────
const STATION_FOLDER = { 1:"hiphop", 2:"trap", 3:"rnb", 4:"gospel", 5:"reggae", 6:"oldschool" };

// ============================================================
// LISTENER FRONTEND — Magazine × Poster Wall redesign
// ============================================================
function ListenerFrontend({ onBack, notify, currentUser, onSubscribe, playerState, setPlayerState, playerRefs }) {
  const [favorites, setFavorites] = useState([1,3]);
  const [showSub, setShowSub] = useState(false);
  const [filter, setFilter] = useState("all");
  const [installPrompt, setInstallPrompt] = useState(null);  // PWA install
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [showIosTip, setShowIosTip] = useState(false);
  const [heroStation, setHeroStation] = useState(STATIONS[0]); // featured station in hero

  // ── Destructure shared player state from App ─────────────────
  const { playing, nowPlaying, playlist, trackIdx, buffering, volume, loadingPlaylist } = playerState;
  const setPlaying      = v => setPlayerState(ps => ({ ...ps, playing:      typeof v==="function" ? v(ps.playing)      : v }));
  const setNowPlaying   = v => setPlayerState(ps => ({ ...ps, nowPlaying:   typeof v==="function" ? v(ps.nowPlaying)   : v }));
  const setPlaylist     = v => setPlayerState(ps => ({ ...ps, playlist:     typeof v==="function" ? v(ps.playlist)     : v }));
  const setTrackIdx     = v => setPlayerState(ps => ({ ...ps, trackIdx:     typeof v==="function" ? v(ps.trackIdx)     : v }));
  const setBuffering    = v => setPlayerState(ps => ({ ...ps, buffering:    typeof v==="function" ? v(ps.buffering)    : v }));
  const setVolume       = v => setPlayerState(ps => ({ ...ps, volume:       typeof v==="function" ? v(ps.volume)       : v }));
  const setLoadingPlaylist = v => setPlayerState(ps => ({ ...ps, loadingPlaylist: typeof v==="function" ? v(ps.loadingPlaylist) : v }));

  // ── Use module-level refs (persist across remounts) ──────────
  const audioRef    = playerRefs.audioRef;
  const stoppedRef  = playerRefs.stoppedRef;
  const playIdxRef  = playerRefs.playIdxRef;
  const playlistRef = playerRefs.playlistRef;

  // ── PWA install prompt (Android / Desktop Chrome) ────────────
  useEffect(() => {
    const handler = e => { e.preventDefault(); setInstallPrompt(e); setShowInstallBanner(true); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // ── iOS "Add to Home Screen" tip ─────────────────────────────
  useEffect(() => {
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    let dismissed = false;
    try { dismissed = !!localStorage.getItem('vnc-ios-tip'); } catch {}
    if (isIOS && !isStandalone && !dismissed) setShowIosTip(true);
  }, []);

  const subscribed = currentUser?.subscribed || false;

  // ── Load playlist for a station via server endpoint (service role bypasses RLS) ─
  const loadPlaylist = useCallback(async (stationId) => {
    setLoadingPlaylist(true);
    const folder = STATION_FOLDER[stationId];
    try {
      const res = await fetch(`/api/station-tracks?folder=${encodeURIComponent(folder)}`);
      const { tracks, error } = await res.json();
      if (error || !tracks || tracks.length === 0) return [];
      // Shuffle for radio feel
      for (let i = tracks.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tracks[i], tracks[j]] = [tracks[j], tracks[i]];
      }
      return tracks; // already { name, url }
    } catch { return []; }
    finally { setLoadingPlaylist(false); }
  }, []);

  // ── Play a specific track index in current playlist ─────────
  const playTrackAt = useCallback((idx, plist) => {
    const track = plist[idx];
    if (!track) return;
    // Mark as playing (clear stop flag)
    stoppedRef.current = false;
    playIdxRef.current = idx;
    playlistRef.current = plist;
    const info = parseTrackName(track.name);
    setNowPlaying(info);
    setTrackIdx(idx);
    setBuffering(true);
    // Fully tear down previous Audio to prevent double-playback
    if (audioRef.current) {
      const old = audioRef.current;
      audioRef.current = null; // detach ref first so callbacks can't re-use it
      old.onended = null;
      old.onerror = null;
      old.pause();
      old.src = "";
      // load() here is safe — a new Audio immediately takes the session over,
      // so iOS never hands control back to Apple Music
      try { old.load(); } catch {}
    }
    const audio = new Audio(track.url);
    audio.volume = volume;
    audioRef.current = audio;
    // Capture a local "generation" token so stale callbacks self-abort
    const thisAudio = audio;
    const onCanPlay = () => { if (audioRef.current === thisAudio) setBuffering(false); };
    const onPlaying = () => { if (audioRef.current === thisAudio) setBuffering(false); };
    const onWaiting = () => { if (audioRef.current === thisAudio) setBuffering(true); };
    const onError = () => {
      if (stoppedRef.current || audioRef.current !== thisAudio) return;
      const next = (playIdxRef.current + 1) % playlistRef.current.length;
      playTrackAt(next, playlistRef.current);
    };
    const onEnded = () => {
      if (stoppedRef.current || audioRef.current !== thisAudio) return;
      const next = (playIdxRef.current + 1) % playlistRef.current.length;
      playTrackAt(next, playlistRef.current);
    };
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("error", onError);
    audio.addEventListener("ended", onEnded);
    audio.play().catch(() => {
      if (stoppedRef.current || audioRef.current !== thisAudio) return;
      setBuffering(false);
      notify("Playback error — skipping track");
      const next = (playIdxRef.current + 1) % playlistRef.current.length;
      setTimeout(() => {
        if (!stoppedRef.current) playTrackAt(next, playlistRef.current);
      }, 500);
    });
    // ── Media Session API: lock screen / notification controls ──
    if ("mediaSession" in navigator) {
      const info = parseTrackName(track.name);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: info.title || track.name,
        artist: info.artist || "VNC Radio",
        album: "VNC Radio",
        artwork: [{ src: "/vnc-radio-logo.png", sizes: "512x512", type: "image/png" }],
      });
      navigator.mediaSession.setActionHandler("nexttrack", () => {
        const next = (playIdxRef.current + 1) % playlistRef.current.length;
        playTrackAt(next, playlistRef.current);
      });
      navigator.mediaSession.setActionHandler("previoustrack", () => {
        const prev = (playIdxRef.current - 1 + playlistRef.current.length) % playlistRef.current.length;
        playTrackAt(prev, playlistRef.current);
      });
      navigator.mediaSession.setActionHandler("stop", () => {
        if (audioRef.current) { audioRef.current.pause(); audioRef.current.src = ""; }
      });
    }
  }, [volume, notify]);

  // ── Tune in to a station ─────────────────────────────────────
  const tuneIn = useCallback(async (id) => {
    if (playing === id) {
      // Stop — reuse stopAudio to ensure stoppedRef is set
      stoppedRef.current = true;
      if (audioRef.current) {
        const dead = audioRef.current;
        audioRef.current = null;
        dead.onended = null;
        dead.onerror = null;
        dead.pause();
        dead.src = "";
        // NOTE: do NOT call dead.load() — that releases the iOS audio session
        // and hands control back to Apple Music / Spotify
      }
      setPlaying(null);
      setNowPlaying(null);
      setBuffering(false);
      return;
    }
    setPlaying(id);
    setNowPlaying(null);
    setBuffering(true);
    notify(`Tuned in to ${STATIONS.find(s=>s.id===id)?.name} 🎙️`);
    const plist = await loadPlaylist(id);
    if (plist.length === 0) {
      notify("No tracks on this station yet — check back soon!");
      setPlaying(null);
      setBuffering(false);
      return;
    }
    setPlaylist(plist);
    playlistRef.current = plist;
    playTrackAt(0, plist);
  }, [playing, loadPlaylist, playTrackAt, notify]);

  // ── Skip rate limiting: max 5 skips per rolling 60-minute window ──
  const SKIP_LIMIT = 5;
  const SKIP_WINDOW_MS = 60 * 60 * 1000; // 1 hour
  const skipHistoryRef = useRef([]); // array of timestamps

  const canSkip = useCallback(() => {
    const now = Date.now();
    // Prune timestamps older than 1 hour
    skipHistoryRef.current = skipHistoryRef.current.filter(t => now - t < SKIP_WINDOW_MS);
    return skipHistoryRef.current.length < SKIP_LIMIT;
  }, []);

  const recordSkip = useCallback(() => {
    skipHistoryRef.current.push(Date.now());
  }, []);

  const skipsRemaining = useCallback(() => {
    const now = Date.now();
    skipHistoryRef.current = skipHistoryRef.current.filter(t => now - t < SKIP_WINDOW_MS);
    return Math.max(0, SKIP_LIMIT - skipHistoryRef.current.length);
  }, []);

  const skipNext = useCallback(() => {
    if (!playlist.length) return;
    if (!canSkip()) {
      notify(`Skip limit reached — ${SKIP_LIMIT} skips per hour on VNC Radio 🎵`);
      return;
    }
    recordSkip();
    // Pick a random track instead of sequential next
    const remaining = skipsRemaining();
    if (remaining <= 2 && remaining > 0) notify(`${remaining} skip${remaining===1?"":"s"} left this hour`);
    const randomIdx = Math.floor(Math.random() * playlist.length);
    playTrackAt(randomIdx, playlist);
  }, [playlist, canSkip, recordSkip, skipsRemaining, playTrackAt, notify]);

  const skipPrev = useCallback(() => {
    if (!playlist.length) return;
    if (!canSkip()) {
      notify(`Skip limit reached — ${SKIP_LIMIT} skips per hour on VNC Radio 🎵`);
      return;
    }
    recordSkip();
    const prev = (trackIdx - 1 + playlist.length) % playlist.length;
    playTrackAt(prev, playlist);
  }, [playlist, trackIdx, canSkip, recordSkip, playTrackAt, notify]);

  const stopAudio = useCallback(() => {
    stoppedRef.current = true; // prevent any queued callbacks from advancing
    if (audioRef.current) {
      const dead = audioRef.current;
      audioRef.current = null;
      dead.onended = null;
      dead.onerror = null;
      dead.pause();
      dead.src = "";
      // NOTE: intentionally skip dead.load() — calling it releases the iOS
      // audio session and signals other apps (Apple Music, Spotify) to resume
    }
    setPlaying(null);
    setNowPlaying(null);
    setBuffering(false);
    setPlaylist([]);
  }, []);

  // Volume change applies to active stream
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  // Stop audio on unmount
  useEffect(() => () => stopAudio(), []);

  const toggleFav = id => {
    setFavorites(prev => prev.includes(id)?prev.filter(f=>f!==id):[...prev,id]);
    notify(favorites.includes(id)?"Removed from favorites":"Added to favorites ⭐");
  };
  useReveal(filter);
  useSpotlight(filter);
  const filtered = filter==="all"?STATIONS:filter==="favs"?STATIONS.filter(s=>favorites.includes(s.id)):STATIONS;
  const playingStation = STATIONS.find(s=>s.id===playing);

  // ── Poster card: full-bleed AI artwork with editorial overlay ──
  const PosterCard = ({ s, i = 0 }) => {
    const isPlaying = playing === s.id;
    const isFav = favorites.includes(s.id);
    return (
      <div
        className={`station-card-v2${isPlaying ? " is-live-card" : ""}`}
        data-reveal data-spot data-tilt
        onClick={() => { setHeroStation(s); tuneIn(s.id); }}
        style={{
          "--i": i % 3,
          position:"relative", borderRadius:20, overflow:"hidden", cursor:"pointer",
          border: isPlaying ? `2px solid ${T.acid}` : `1px solid ${T.border}`,
          boxShadow: isPlaying ? `0 0 40px ${T.acid}40, 0 4px 24px #000a` : "0 2px 12px #0006",
          transition:"all .25s",
          minHeight:380,
          background:T.slate,
          display:"flex", flexDirection:"column",
        }}
      >
        {/* Poster art tinted background — full card */}
        {STATION_ART[s.mount] ? (
          <><img className="card-art" src={STATION_ART[s.mount]} alt="" aria-hidden="true" loading="lazy" decoding="async" style={{ filter: isPlaying ? "brightness(0.85)" : "brightness(0.6)" }}/><div className="card-art-shade"/></>
        ) : (
          <img src={s.poster} alt="" aria-hidden="true" style={{
            position:"absolute", inset:0, width:"100%", height:"100%",
            objectFit:"cover", objectPosition:"center",
            filter:"brightness(0.25) saturate(0.6)",
            transition:"filter .4s",
          }}/>
        )}
        {/* Colored top accent bar */}
        <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background: s.color==="amber"||s.color==="purple" ? T.brain : T.acid, zIndex:2 }}/>

        {/* Avatar — dominant visual, upper 60% of card */}
        <div style={{ position:"relative", flex:1, minHeight:220, overflow:"hidden", zIndex:1 }}>
          <StationArt mount={s.mount} accent={s.color==="amber"||s.color==="purple" ? T.brain : T.acid}/>
          {s.avatar ? (
            <img src={s.avatar} alt={s.name} style={{
              position:"absolute", bottom:0, left:"50%", transform:"translateX(-50%)",
              height:"115%", objectFit:"contain", objectPosition:"bottom",
              filter: isPlaying ? "drop-shadow(0 0 24px #C7FF3D88)" : "drop-shadow(0 8px 24px #000c)",
              transition:"filter .4s",
            }}/>
          ) : (
            <img src={s.poster} alt={s.name} style={{
              position:"absolute", inset:0, width:"100%", height:"100%",
              objectFit:"cover", filter:"brightness(0.6)",
            }}/>
          )}
          {/* Top strip */}
          <div style={{ position:"absolute", top:12, left:12, right:12, display:"flex", justifyContent:"space-between", alignItems:"flex-start", zIndex:3 }}>
            {isPlaying ? (
              <div style={{ background:T.acid, color:T.black, fontSize:9, fontWeight:800, letterSpacing:2, padding:"4px 10px", borderRadius:30, display:"flex", gap:5, alignItems:"center" }}>
                <EqBars bars={4} height={9} color={T.black} playing={!buffering}/> ON AIR
              </div>
            ) : (
              <span style={{ background:"#000000bb", border:`1px solid ${T.border}`, color:T.chrome, fontSize:9, fontWeight:700, letterSpacing:2, padding:"4px 10px", borderRadius:30, textTransform:"uppercase" }}>{s.genre}</span>
            )}
            <button
              onClick={e => { e.stopPropagation(); toggleFav(s.id); }}
              style={{ background:"#000000bb", border:`1px solid ${isFav?T.brain:T.border}`, borderRadius:"50%", width:32, height:32, fontSize:15, cursor:"pointer", color:isFav?T.brain:T.chrome, lineHeight:1, display:"flex", alignItems:"center", justifyContent:"center", zIndex:4 }}
            >{isFav?"★":"☆"}</button>
          </div>
        </div>

        {/* Bottom info panel */}
        <div style={{ position:"relative", zIndex:2, background:"linear-gradient(to bottom, #111114cc, #111114)", padding:"14px 16px 16px", borderTop:`1px solid ${T.border}` }}>
          {/* Now playing strip */}
          {isPlaying && nowPlaying && (
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10, background:`${T.acid}10`, border:`1px solid ${T.acid}33`, borderRadius:8, padding:"5px 10px" }}>
              <Waveform bars={6} height={11} active={!buffering}/>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:11, fontWeight:800, fontFamily:"'Barlow Condensed',sans-serif", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{nowPlaying.title}</div>
                <div style={{ fontSize:10, color:T.acid }}>{nowPlaying.artist}</div>
              </div>
            </div>
          )}
          <div style={{ fontFamily:"'Barlow Condensed',sans-serif", fontWeight:900, fontSize:28, letterSpacing:.5, lineHeight:.95, textTransform:"uppercase", color:T.ivory, marginBottom:3 }}>{s.name}</div>
          <div style={{ fontSize:11, color:T.chrome, marginBottom:12 }}>{s.desc}</div>
          <div style={{ display:"flex", gap:8 }} onClick={e => e.stopPropagation()}>
            <button onClick={() => tuneIn(s.id)} style={{
              flex:1, padding:"11px 0",
              background: isPlaying ? T.acid : `${T.acid}18`,
              color: isPlaying ? T.black : T.acid,
              border: `1px solid ${isPlaying ? T.acid : T.acid+"44"}`,
              borderRadius:8, fontFamily:"'Barlow Condensed',sans-serif",
              fontSize:14, fontWeight:900, letterSpacing:1, textTransform:"uppercase",
              cursor:"pointer", transition:"all .2s",
            }}>
              {isPlaying && (buffering || loadingPlaylist) ? "⟳ Tuning…" : isPlaying ? "■ Stop" : "▶ Tune In"}
            </button>
            {isPlaying && playlist.length > 1 && (
              <>
                <button onClick={skipPrev} style={{ background:"transparent", border:`1px solid ${T.border}`, color:T.ivory, borderRadius:8, padding:"10px 13px", fontSize:14, cursor:"pointer" }}>⏮</button>
                <button onClick={skipNext} style={{ background:"transparent", border:`1px solid ${T.border}`, color:T.ivory, borderRadius:8, padding:"10px 13px", fontSize:14, cursor:"pointer" }}>⏭</button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ minHeight:"100vh", background:T.black, fontFamily:"'Inter',sans-serif" }}>

      {/* ── STICKY TOP NAV ── */}
      <div style={{
        position:"sticky", top:0, zIndex:100,
        background:"#111114ee", backdropFilter:"blur(12px)",
        borderBottom:`2px solid ${T.acid}`,
        padding:"0 20px",
      }}>
        <div style={{ maxWidth:1200, margin:"0 auto", height:64, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <img src={LOGO_GIF} alt="VNC Radio" style={{ width:48, height:48, objectFit:"contain", borderRadius:8 }}/>
            <div>
              <div style={{ fontFamily:"'Barlow Condensed',sans-serif", fontWeight:900, fontSize:18, letterSpacing:1.5, lineHeight:1 }}>VNC RADIO</div>
              <div className="lf-tagline" style={{ fontSize:8, color:T.chrome, letterSpacing:3 }}>SOUND THAT STAYS ON YOUR MIND.</div>
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"nowrap" }}>
            {currentUser && <span className="lf-user" style={{ fontSize:12, color:T.chrome }}>👤 {currentUser.name}</span>}
            {subscribed
              ? <span className="tag tag-sub">👑 PRO</span>
              : <button className="btn btn-amber btn-sm" onClick={() => setShowSub(true)}>Go Pro $9.99</button>
            }
            <button className="btn btn-ghost btn-sm" onClick={onBack}>← Exit</button>
          </div>
        </div>
      </div>

      {/* ── PWA BANNERS ── */}
      {showInstallBanner && installPrompt && (
        <div style={{ background:`${T.acid}15`, borderBottom:`1px solid ${T.acid}44`, padding:"10px 20px", display:"flex", alignItems:"center", justifyContent:"center", gap:12, flexWrap:"wrap" }}>
          <span style={{ fontSize:13 }}>📲 <strong>Install VNC Radio</strong> — keep music playing with the browser closed</span>
          <button className="btn btn-sm" style={{ background:T.acid, color:T.black, fontWeight:700 }} onClick={async () => {
            installPrompt.prompt(); await installPrompt.userChoice;
            setShowInstallBanner(false); setInstallPrompt(null);
          }}>Add to Home Screen</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setShowInstallBanner(false)}>✕</button>
        </div>
      )}
      {showIosTip && (
        <div style={{ background:`${T.acid}15`, borderBottom:`1px solid ${T.acid}44`, padding:"12px 20px", display:"flex", alignItems:"center", justifyContent:"center", gap:12, flexWrap:"wrap" }}>
          <span style={{ fontSize:13 }}>📲 Tap <strong>Share ↑</strong> → <strong>"Add to Home Screen"</strong> to install VNC Radio</span>
          <button className="btn btn-ghost btn-sm" onClick={() => { try { localStorage.setItem('vnc-ios-tip','1'); } catch {} setShowIosTip(false); }}>Got it ✓</button>
        </div>
      )}

      {/* Now-playing dock has moved to App level (persists across navigation) */}

      {/* ── HERO — full-width featured station ── */}
      {heroStation && (
        <div style={{ position:"relative", height:"clamp(360px, 50vw, 520px)", overflow:"hidden" }}>
          <img
            key={heroStation.id}
            className="hero-swap"
            src={STATION_ART[heroStation.mount] || heroStation.poster}
            alt={heroStation.name}
            style={{ position:"absolute", inset:0, width:"100%", height:"100%", objectFit:"cover", objectPosition:"center", filter: STATION_ART[heroStation.mount] ? "brightness(0.7)" : "brightness(0.5)" }}
          />
          {/* editorial scan-line texture */}
          <div style={{ position:"absolute", inset:0, backgroundImage:"repeating-linear-gradient(0deg, transparent, transparent 2px, #00000018 2px, #00000018 4px)", pointerEvents:"none" }}/>
          <div style={{ position:"absolute", inset:0, background:"linear-gradient(to right, #000000cc 0%, #00000066 50%, transparent 100%)" }}/>
          <div style={{ position:"absolute", inset:0, background:"linear-gradient(to top, #111114 0%, transparent 50%)" }}/>
          <div style={{ position:"absolute", bottom:0, left:0, right:0, padding:"clamp(24px,4vw,56px)", maxWidth:700 }}>
            <div style={{ fontSize:9, letterSpacing:4, color:T.acid, fontWeight:700, marginBottom:12, textTransform:"uppercase" }}>
              {playing === heroStation.id ? "● NOW STREAMING" : "FEATURED STATION"}
            </div>
            <h1 style={{ fontFamily:"'Barlow Condensed',sans-serif", fontWeight:900, fontSize:"clamp(44px,8vw,88px)", lineHeight:.9, letterSpacing:-1, textTransform:"uppercase", marginBottom:8, color:T.ivory }}>
              {heroStation.name.replace("VNC ","")}<br/>
              <span style={{ color:T.brain, fontSize:"0.65em" }}>VNC RADIO</span>
            </h1>
            <p style={{ fontSize:14, color:"#aaaaaa", marginBottom:20, maxWidth:420 }}>{heroStation.desc}</p>
            <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
              <button
                onClick={() => tuneIn(heroStation.id)}
                style={{ background: playing===heroStation.id ? T.acid : T.brain, color:T.black, border:"none", borderRadius:6, padding:"13px 28px", fontFamily:"'Barlow Condensed',sans-serif", fontWeight:800, fontSize:16, letterSpacing:1, cursor:"pointer", textTransform:"uppercase" }}
              >
                {playing===heroStation.id ? (buffering?"⟳ Loading…":"■ Playing") : "▶ Tune In"}
              </button>
              {playing===heroStation.id && playlist.length>1 && (
                <button onClick={skipNext} style={{ background:"transparent", border:"1px solid #ffffff44", color:T.ivory, borderRadius:6, padding:"13px 20px", fontSize:18, cursor:"pointer" }}>⏭</button>
              )}
            </div>
          </div>
          {/* Station count badge */}
          <div style={{ position:"absolute", top:20, right:20, display:"flex", alignItems:"center", gap:8 }}>
            <span className="pulse" style={{ width:8, height:8, borderRadius:"50%", background:T.acid, display:"inline-block" }}/>
            <span style={{ fontSize:10, color:T.acid, letterSpacing:2, fontWeight:700 }}>6 STATIONS ON THE DIAL</span>
          </div>
        </div>
      )}

      {/* ── FILTER ROW ── */}
      <div style={{ padding:"20px 20px 0", maxWidth:1200, margin:"0 auto" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", paddingBottom:16, borderBottom:`1px solid ${T.border}` }}>
          <span style={{ fontSize:11, color:T.chrome, letterSpacing:2, fontWeight:700, marginRight:4 }}>STATIONS</span>
          {["all","favs"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              background: filter===f ? T.acid : "transparent",
              color: filter===f ? T.black : T.chrome,
              border: `1px solid ${filter===f ? T.acid : T.border}`,
              borderRadius:4, padding:"5px 14px", fontSize:11, fontWeight:700,
              letterSpacing:1, textTransform:"uppercase", cursor:"pointer",
              fontFamily:"'Barlow Condensed',sans-serif",
            }}>
              {f==="all" ? "All" : "⭐ Favorites"}
            </button>
          ))}
          {!subscribed && (
            <button onClick={() => setShowSub(true)} style={{ marginLeft:"auto", background:"transparent", border:`1px solid ${T.brain}66`, borderRadius:4, padding:"5px 14px", fontSize:11, fontWeight:700, letterSpacing:1, color:T.brain, cursor:"pointer", fontFamily:"'Barlow Condensed',sans-serif" }}>
              👑 GO PRO — AD FREE
            </button>
          )}
        </div>
      </div>

      {/* ── POSTER GRID — the main station wall ── */}
      <div style={{ maxWidth:1200, margin:"0 auto", padding:"24px 20px 60px" }}>
        {/* Large featured pair + side column layout for 6 cards */}
        <div style={{
          display:"grid",
          gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))",
          gap:20,
        }}>
          {filtered.map((s, i) => <Fragment key={s.id}>{PosterCard({ s, i })}</Fragment>)}
        </div>

        {filtered.length === 0 && (
          <div style={{ textAlign:"center", padding:"60px 20px", color:T.chrome }}>
            <div style={{ fontSize:40, marginBottom:12 }}>⭐</div>
            <div style={{ fontFamily:"'Barlow Condensed',sans-serif", fontSize:22, fontWeight:800, letterSpacing:2 }}>NO FAVORITES YET</div>
            <div style={{ fontSize:13, marginTop:6 }}>Tap the ☆ on any station to save it here</div>
            <button className="btn btn-ghost mt16" onClick={() => setFilter("all")}>View All Stations</button>
          </div>
        )}
      </div>

      {/* ── PRO MODAL ── */}
      {showSub && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="flex sb mb16">
              <div className="bebas" style={{ fontSize:26, color:T.acid }}>GO PRO</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowSub(false)}>✕</button>
            </div>
            <div className="grid2" style={{ gap:16, marginBottom:20 }}>
              <div style={{ background:T.slateLight, borderRadius:12, padding:20, border:`1px solid ${T.border}` }}>
                <div className="tag tag-off mb8">FREE</div>
                <div className="bebas" style={{ fontSize:28 }}>$0<span style={{ fontSize:14 }}>/mo</span></div>
                <ul style={{ marginTop:12, paddingLeft:16, fontSize:12, color:T.chrome, lineHeight:2 }}>
                  <li>All stations (with ads)</li>
                  <li>Favorites & sharing</li>
                  <li>Standard quality</li>
                </ul>
                <button className="btn btn-ghost mt12" style={{ width:"100%" }} onClick={() => setShowSub(false)}>Continue Free</button>
              </div>
              <div style={{ background:`linear-gradient(135deg,${T.slateLight},${T.slate})`, borderRadius:12, padding:20, border:`1px solid ${T.brain}44` }}>
                <div className="tag tag-sub mb8">PRO</div>
                <div className="bebas" style={{ fontSize:28, color:T.brain }}>$9.99<span style={{ fontSize:14 }}>/mo</span></div>
                <ul style={{ marginTop:12, paddingLeft:16, fontSize:12, lineHeight:2 }}>
                  <li>✓ Zero advertisements</li>
                  <li>✓ Curated playlists & drops</li>
                  <li>✓ Exclusive artist content</li>
                  <li>✓ Online giveaways</li>
                  <li>✓ Hi-fi audio quality</li>
                  <li>✓ Early access releases</li>
                </ul>
                <button className="btn btn-amber mt12" style={{ width:"100%" }} onClick={() => { onSubscribe(); setShowSub(false); notify("Welcome to VNC Pro! 👑"); }}>
                  Subscribe Now — $9.99/mo
                </button>
              </div>
            </div>
            <div style={{ fontSize:11, color:T.chrome, textAlign:"center" }}>Cancel anytime · Stripe-powered payments</div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// AUTH SCREENS
// ============================================================
function AuthScreen({ onAdminLogin, onListenerLogin, onArtistLogin, onRegisterListener, onRegisterArtist }) {
  const [mode, setMode] = useState("home"); // home | admin | listener-login | listener-reg | artist-login | artist-reg | artist-reset
  useReveal(mode);
  useSpotlight(mode);
  const [form, setForm] = useState({ user:"", pass:"", name:"", email:"", artistName:"", genre:"", label:"", confirm:"" });
  const [err, setErr] = useState("");
  const [resetSent, setResetSent] = useState(false);

  const adminLogin = async () => {
    const u = form.user.trim(), p = form.pass.trim();
    if (!u || !p) { setErr("Enter username and password"); return; }
    try {
      const res = await fetch("/api/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: u, pass: p }),
      });
      const data = await res.json();
      if (data.ok) {
        onAdminLogin({ user: u, pass: p });
      } else {
        setErr(data.msg || "Invalid credentials");
      }
    } catch {
      setErr("Could not reach server. Try again.");
    }
  };

  const listenerLogin = async () => {
    setErr("");
    const result = await onListenerLogin(form.email.trim(), form.pass);
    if (!result.ok) setErr(result.msg);
  };

  const artistLogin = async () => {
    setErr("");
    const result = await onArtistLogin(form.email.trim(), form.pass);
    if (!result.ok) setErr(result.msg);
  };

  const regListener = async () => {
    if (!form.name.trim()||!form.email.trim()||!form.pass) return setErr("All fields required");
    if (form.pass!==form.confirm) return setErr("Passwords don't match");
    if (form.pass.length<6) return setErr("Password must be at least 6 characters");
    setErr("");
    const result = await onRegisterListener({ name:form.name.trim(), email:form.email.trim(), pass:form.pass, subscribed:false });
    if (result && !result.ok) setErr(result.msg);
  };

  const regArtist = async () => {
    if (!form.artistName.trim()||!form.email.trim()||!form.pass||!form.genre) return setErr("All fields required");
    if (form.pass!==form.confirm) return setErr("Passwords don't match");
    setErr("");
    const result = await onRegisterArtist({ artistName:form.artistName.trim(), name:form.name.trim()||form.artistName.trim(), email:form.email.trim(), pass:form.pass, genre:form.genre, label:form.label||"Independent" });
    if (result && !result.ok) setErr(result.msg);
  };

  const F = (k,v) => { setErr(""); setForm(p=>({...p,[k]:v})); };

  if (mode==="home") return (
    <div className="brand-home" style={{backgroundImage:`url(${BG_TEX})`,backgroundSize:"400px",backgroundRepeat:"repeat",backgroundBlendMode:"overlay"}}>
      <header className="brand-nav"><a href="#" className="brand-word"><img src={LOGO_GIF} alt=""/>VNC RADIO<span className="brand-dot">®</span></a><nav><a href="#stations">The stations</a><a href="#artists">For artists</a><button className="btn btn-ghost" onClick={()=>setMode("listener-login")}>Sign in ↗</button></nav></header>
      <main>
        <section className="hero-live" style={{position:"relative",minHeight:"clamp(560px,80vh,800px)",display:"flex",alignItems:"stretch",overflow:"hidden"}}>
          {/* Cinematic backdrop (Higgsfield) with parallax + slow push */}
          <div className="hero-bg" aria-hidden="true"><img src={HERO_BG} alt="" fetchpriority="high" decoding="async"/></div>
          {/* Dark gradient — heavy left-to-right, covers 65% solid on mobile */}
          <SignalField/>
          {/* Copy — left side */}
          <div style={{position:"relative",zIndex:10,flex:"0 0 55%",display:"flex",flexDirection:"column",justifyContent:"center",padding:"clamp(40px,6vw,90px) clamp(24px,5%,80px)"}}>
            {/* Text backdrop for legibility on small screens */}
            <div style={{position:"absolute",inset:"-20px -10px",background:"linear-gradient(to right,#111114f5 0%,#111114d0 70%,transparent 100%)",borderRadius:0,pointerEvents:"none",zIndex:-1}}/>
            <div className="eyebrow" style={{display:"flex",alignItems:"center",gap:10,marginBottom:24}}><span style={{width:6,height:6,background:"#C7FF3D",borderRadius:"50%",display:"inline-block"}}/> INDEPENDENT SOUND. UNLIMITED MINDSET.</div>
            <div style={{marginBottom:18}}><span className="on-air"><i/>LIVE RADIO · 24/7</span></div>
            <h1 aria-label="Sound that stays on your mind." style={{fontFamily:"'Barlow Condensed',Impact,sans-serif",fontSize:"clamp(64px,8.5vw,120px)",fontWeight:900,lineHeight:.87,letterSpacing:"-2px",margin:"0 0 24px",textShadow:"0 2px 20px #000, 0 0 40px #000"}}><span aria-hidden="true"><StaggerWords text="SOUND THAT" start={80}/><br/><StaggerWords text="STAYS ON" start={240}/><br/><StaggerWords text="YOUR" start={400}/><em className="word-rise" style={{"--d":"520ms"}}>MIND.</em></span></h1>
            <p style={{fontSize:14,maxWidth:380,color:"#d0d0d5",margin:"0 0 32px",lineHeight:1.7,textShadow:"0 1px 8px #000"}}>Your next favorite sound is out there. Find your frequency. Bring your music. Make some noise.</p>
            <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
              <button className="btn btn-red" onClick={()=>onListenerLogin(null,null)}>Explore stations <span style={{marginLeft:12}}>↗</span></button>
              <button className="btn btn-ghost" onClick={()=>setMode("artist-reg")}>I’m an artist ↗</button>
            </div>
            <div style={{marginTop:40,fontSize:10,letterSpacing:3,color:"#888",display:"flex",gap:16}}>MUSIC <span style={{color:"#F08AB8"}}>✦</span> CULTURE <span style={{color:"#F08AB8"}}>✦</span> CONNECTION</div>
          </div>
          {/* 3D render — right side, bleeding off edge, behind copy */}
          <div style={{position:"absolute",right:"-4%",top:0,bottom:0,width:"62%",zIndex:2,display:"flex",alignItems:"flex-end",justifyContent:"flex-end"}}>
            <img src={HERO_3D} alt="VNC Radio 3D render" className="hero-art-float" style={{height:"105%",maxHeight:860,objectFit:"contain",objectPosition:"bottom right",filter:"drop-shadow(-40px 0 60px #C7FF3D18)"}}/>
          </div>
          {/* Bottom fade to black */}
          <div style={{position:"absolute",bottom:0,left:0,right:0,height:120,background:"linear-gradient(to top, #111114, transparent)",zIndex:3,pointerEvents:"none"}}/>
        </section>
        <div className="brand-ticker" aria-hidden="true">{[0,1].map(k=><div key={k} className="ticker-track">{["TURN IT UP.","✦","STAY ON THE FREQUENCY.","✦","VNC RADIO.","✦","INDEPENDENT SOUND.","✦"].map((w,j)=><span key={j}>{w}</span>)}</div>)}</div>
        <div className="outline-band" aria-hidden="true"><div>STAY ON THE <span>FREQUENCY</span> — STAY ON THE <span>FREQUENCY</span> —</div><div>SOUND THAT STAYS ON YOUR MIND — SOUND THAT STAYS ON YOUR MIND —</div></div>
        <section className="brand-section" id="stations"><div className="section-heading" data-reveal><div><div className="eyebrow">THE NETWORK / STATION PREVIEW</div><h2>FIND YOUR FREQUENCY<span>.</span></h2></div><button className="text-link" onClick={()=>onListenerLogin(null,null)}>Explore all stations ↗</button></div><div className="station-preview">{STATIONS.slice(0,3).map((s,i)=>(
  <button key={s.id} data-reveal data-spot data-tilt onClick={()=>onListenerLogin(null,null)} style={{"--i":i,
    position:"relative",background:"#1b1b1e",border:"1px solid #333338",borderRadius:20,
    overflow:"hidden",cursor:"pointer",textAlign:"left",padding:0,minHeight:340,
    display:"flex",flexDirection:"column",transition:"all .2s",
  }}
>
    {/* Poster as dim background */}
    {STATION_ART[s.mount]
      ? <><img className="card-art" src={STATION_ART[s.mount]} alt="" aria-hidden="true" loading="lazy" decoding="async"/><div className="card-art-shade"/></>
      : <img src={s.poster} alt="" aria-hidden="true" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover",filter:"brightness(0.18) saturate(0.4)"}}/>}
    {/* Accent top bar */}
    <div style={{position:"absolute",top:0,left:0,right:0,height:3,background:i===1?"#F08AB8":"#C7FF3D"}}/>
    {/* Avatar portrait fills upper 65% */}
    <div style={{position:"relative",flex:"0 0 65%",minHeight:200,overflow:"hidden"}}>
      <StationArt mount={s.mount} accent={i===1?"#F08AB8":"#C7FF3D"}/>
      {s.avatar&&<img src={s.avatar} alt={s.name} style={{position:"absolute",bottom:0,left:"50%",transform:"translateX(-50%)",height:"115%",objectFit:"contain",objectPosition:"bottom",filter:"drop-shadow(0 8px 24px #000c)"}}/>}
      {/* Channel badge */}
      <div style={{position:"absolute",top:14,left:14,background:"#000000bb",border:"1px solid #333",borderRadius:30,padding:"3px 10px",fontSize:9,letterSpacing:2,color:"#C7FF3D",fontWeight:700}}>CH / 0{s.id}</div>
      <div style={{position:"absolute",top:14,right:14,fontSize:16,color:"#C7FF3D"}}>↗</div>
    </div>
    {/* Info strip */}
    <div style={{position:"relative",zIndex:2,padding:"14px 16px 18px",background:"linear-gradient(to bottom,#111114cc,#111114)",borderTop:"1px solid #333338",flex:1}}>
      <div style={{fontSize:9,letterSpacing:2,color:i===1?"#F08AB8":"#C7FF3D",fontWeight:700,marginBottom:4,textTransform:"uppercase"}}>{s.genre}</div>
      <h3 style={{fontFamily:"'Barlow Condensed',Impact,sans-serif",fontSize:28,fontWeight:800,margin:"0 0 4px",color:"#F6F3E8",lineHeight:.95}}>{s.name.replace("VNC ","")}</h3>
      <p style={{fontSize:11,color:"#8a8a8e",margin:0}}>{s.desc}</p>
    </div>
  </button>
))}</div></section>
        <section className="artist-feature" id="artists" data-reveal><div className="artist-poster"><img src={HERO_3D} alt="VNC Radio campaign: sound that stays on your mind"/></div><div className="artist-copy"><div className="eyebrow">FOR THE ONES MAKING THE SOUND</div><h2>YOUR MUSIC.<br/>YOUR NEXT<br/><em>MOVE.</em></h2><p>Bring your strongest track and your own point of view. Explore the VNC artist portal and take the next step in your release strategy.</p><div className="artist-steps"><span>01 <b>Create your artist profile</b></span><span>02 <b>Explore your music dashboard</b></span><span>03 <b>Get ready for your next release</b></span></div><button className="btn btn-red" onClick={()=>setMode("artist-reg")}>Join as an artist ↗</button><button className="text-link" onClick={()=>setMode("artist-login")}>Artist sign in</button></div></section>
      </main><footer className="brand-footer"><div className="brand-word">VNC RADIO<span className="brand-dot">®</span></div><p>SOUND THAT STAYS ON YOUR MIND.</p><button className="text-link" onClick={()=>setMode("admin")}>Admin login ↗</button></footer>
    </div>
  );

  const back = () => { setMode("home"); setErr(""); setForm({ user:"",pass:"",name:"",email:"",artistName:"",genre:"",label:"",confirm:"" }); };

  if (mode==="admin") return (
    <div style={{ minHeight:"100vh", background:T.black, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ width:"100%", maxWidth:380 }}>
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <img src={LOGO} alt="VNC Radio" style={{ width:64, height:64, objectFit:"contain" }} />
          <div className="barlow" style={{ fontSize:48, color:T.acid, letterSpacing:4, lineHeight:.9 }}>VNC RADIO</div>
          <div style={{ fontSize:10, color:T.chrome, letterSpacing:3, marginTop:6 }}>ADMIN CONSOLE</div>
        </div>
        <div className="card mb12">
          <div className="section-title">ADMIN ACCESS</div>
          <div className="mb12"><label>Username</label><input value={form.user} onChange={e=>F("user",e.target.value)} placeholder="Username"/></div>
          <div className="mb12"><label>Password</label><input type="password" value={form.pass} onChange={e=>F("pass",e.target.value)} placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&adminLogin()}/></div>
          {err && <div className="error-msg mb8">{err}</div>}
          <button className="btn btn-red" style={{ width:"100%" }} onClick={adminLogin}>Sign In to Console</button>
        </div>
        <button className="btn btn-ghost" style={{ width:"100%" }} onClick={back}>← Back</button>
      </div>
    </div>
  );

  if (mode==="listener-login") return (
    <div style={{ minHeight:"100vh", background:T.black, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ width:"100%", maxWidth:380 }}>
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div className="barlow" style={{ fontSize:52, color:T.acid, letterSpacing:4 }}>VNC RADIO</div>
          <div style={{ fontSize:11, color:T.chrome, letterSpacing:2 }}>LISTENER LOGIN</div>
        </div>
        <div className="card mb12">
          <div className="mb12"><label>Email</label><input type="email" value={form.email} onChange={e=>F("email",e.target.value)} placeholder="you@email.com"/></div>
          <div className="mb12"><label>Password</label><input type="password" value={form.pass} onChange={e=>F("pass",e.target.value)} placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&listenerLogin()}/></div>
          {err && <div className="error-msg mb8">{err}</div>}
          <button className="btn btn-red" style={{ width:"100%" }} onClick={listenerLogin}>Sign In</button>
          <div style={{ textAlign:"center", marginTop:12, fontSize:12, color:T.chrome }}>
            Don't have an account?{" "}
            <button style={{ background:"none", border:"none", color:T.brain, fontSize:12, cursor:"pointer" }} onClick={() => { setMode("listener-reg"); setErr(""); }}>Sign up free</button>
          </div>
        </div>
        <button className="btn btn-ghost" style={{ width:"100%" }} onClick={back}>← Back</button>
      </div>
    </div>
  );

  if (mode==="listener-reg") return (
    <div style={{ minHeight:"100vh", background:T.black, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ width:"100%", maxWidth:380 }}>
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div className="barlow" style={{ fontSize:52, color:T.acid, letterSpacing:4 }}>VNC RADIO</div>
          <div style={{ fontSize:11, color:T.chrome, letterSpacing:2 }}>CREATE ACCOUNT</div>
        </div>
        <div className="card mb12">
          <div className="mb12"><label>Full Name</label><input value={form.name} onChange={e=>F("name",e.target.value)} placeholder="Your name"/></div>
          <div className="mb12"><label>Email</label><input type="email" value={form.email} onChange={e=>F("email",e.target.value)} placeholder="you@email.com"/></div>
          <div className="mb12"><label>Password</label><input type="password" value={form.pass} onChange={e=>F("pass",e.target.value)} placeholder="At least 6 characters"/></div>
          <div className="mb12"><label>Confirm Password</label><input type="password" value={form.confirm} onChange={e=>F("confirm",e.target.value)} placeholder="Repeat password"/></div>
          {err && <div className="error-msg mb8">{err}</div>}
          <button className="btn btn-red" style={{ width:"100%" }} onClick={regListener}>Create Free Account</button>
          <div style={{ textAlign:"center", marginTop:12, fontSize:12, color:T.chrome }}>
            Already have an account?{" "}
            <button style={{ background:"none", border:"none", color:T.brain, fontSize:12, cursor:"pointer" }} onClick={() => { setMode("listener-login"); setErr(""); }}>Sign in</button>
          </div>
        </div>
        <button className="btn btn-ghost" style={{ width:"100%" }} onClick={back}>← Back</button>
      </div>
    </div>
  );

  if (mode==="artist-login") return (
    <div style={{ minHeight:"100vh", background:T.black, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ width:"100%", maxWidth:380 }}>
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div className="barlow" style={{ fontSize:52, color:T.acid, letterSpacing:4 }}>VNC RADIO</div>
          <div style={{ fontSize:11, color:T.chrome, letterSpacing:2 }}>ARTIST LOGIN</div>
        </div>
        <div className="card mb12">
          <div className="mb12"><label>Email</label><input type="email" value={form.email} onChange={e=>F("email",e.target.value)} placeholder="artist@email.com"/></div>
          <div className="mb12"><label>Password</label><input type="password" value={form.pass} onChange={e=>F("pass",e.target.value)} placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&artistLogin()}/></div>
          {err && <div className="error-msg mb8">{err}</div>}
          <button className="btn btn-red" style={{ width:"100%" }} onClick={artistLogin}>Sign In</button>
          <div style={{ textAlign:"center", marginTop:12, fontSize:12, color:T.chrome }}>
            <button style={{ background:"none", border:"none", color:T.brain, fontSize:12, cursor:"pointer" }} onClick={() => { setMode("artist-reset"); setErr(""); setResetSent(false); }}>Forgot password?</button>
            {" · "}
            <button style={{ background:"none", border:"none", color:T.brain, fontSize:12, cursor:"pointer" }} onClick={() => { setMode("artist-reg"); setErr(""); }}>Apply now</button>
          </div>
        </div>
        <button className="btn btn-ghost" style={{ width:"100%" }} onClick={back}>← Back</button>
      </div>
    </div>
  );

  if (mode==="artist-reset") return (
    <div style={{ minHeight:"100vh", background:T.black, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ width:"100%", maxWidth:380 }}>
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div className="barlow" style={{ fontSize:52, color:T.acid, letterSpacing:4 }}>VNC RADIO</div>
          <div style={{ fontSize:11, color:T.chrome, letterSpacing:2 }}>RESET PASSWORD</div>
        </div>
        <div className="card mb12">
          {resetSent ? (
            <div style={{ textAlign:"center", padding:"16px 0" }}>
              <div style={{ fontSize:32, marginBottom:12 }}>📧</div>
              <div style={{ color:T.acid, fontWeight:700, marginBottom:8 }}>Check your email</div>
              <div style={{ fontSize:12, color:T.chrome }}>We sent a password reset link to <b style={{color:T.white}}>{form.email}</b>. Click the link to set a new password.</div>
            </div>
          ) : (
            <>
              <div style={{ fontSize:12, color:T.chrome, marginBottom:16 }}>Enter the email you signed up with and we'll send you a reset link.</div>
              <div className="mb12"><label>Email</label><input type="email" value={form.email} onChange={e=>F("email",e.target.value)} placeholder="artist@email.com" onKeyDown={async e=>{ if(e.key==="Enter") { if(!form.email.trim()){setErr("Enter your email");return;} await supabase.auth.resetPasswordForEmail(form.email.trim(),{redirectTo:window.location.origin}); setResetSent(true); setErr(""); } }}/></div>
              {err && <div className="error-msg mb8">{err}</div>}
              <button className="btn btn-red" style={{ width:"100%" }} onClick={async()=>{ if(!form.email.trim()){setErr("Enter your email");return;} await supabase.auth.resetPasswordForEmail(form.email.trim(),{redirectTo:window.location.origin}); setResetSent(true); setErr(""); }}>Send Reset Link</button>
            </>
          )}
        </div>
        <button className="btn btn-ghost" style={{ width:"100%" }} onClick={()=>{ setMode("artist-login"); setErr(""); setResetSent(false); }}>← Back to sign in</button>
      </div>
    </div>
  );

  if (mode==="artist-reg") return (
    <div style={{ minHeight:"100vh", background:T.black, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ width:"100%", maxWidth:400 }}>
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div className="barlow" style={{ fontSize:52, color:T.acid, letterSpacing:4 }}>VNC RADIO</div>
          <div style={{ fontSize:11, color:T.chrome, letterSpacing:2 }}>ARTIST APPLICATION</div>
        </div>
        <div className="card mb12">
          <div style={{ background:`${T.brain}11`, border:`1px solid ${T.brain}33`, borderRadius:8, padding:12, marginBottom:16, fontSize:12, color:T.brain }}>
            🎤 Join VNC Radio — get your music on our stations, track your spins & revenue, and sync with SoundoVault.
          </div>
          <div className="mb12"><label>Artist / Stage Name</label><input value={form.artistName} onChange={e=>F("artistName",e.target.value)} placeholder="Your stage name"/></div>
          <div className="mb12"><label>Legal Name (optional)</label><input value={form.name} onChange={e=>F("name",e.target.value)} placeholder="For payment purposes"/></div>
          <div className="mb12"><label>Email</label><input type="email" value={form.email} onChange={e=>F("email",e.target.value)} placeholder="artist@email.com"/></div>
          <div className="mb12"><label>Primary Genre</label>
            <select value={form.genre} onChange={e=>F("genre",e.target.value)}>
              <option value="">Select genre...</option>
              {["Hip-Hop","R&B","Trap","Gospel","Reggae","Dancehall","Pop","Soul","Jazz","Other"].map(g=><option key={g}>{g}</option>)}
            </select>
          </div>
          <div className="mb12"><label>Label / Imprint (optional)</label><input value={form.label} onChange={e=>F("label",e.target.value)} placeholder="Independent or label name"/></div>
          <div className="mb12"><label>Password</label><input type="password" value={form.pass} onChange={e=>F("pass",e.target.value)} placeholder="At least 6 characters"/></div>
          <div className="mb12"><label>Confirm Password</label><input type="password" value={form.confirm} onChange={e=>F("confirm",e.target.value)} placeholder="Repeat password"/></div>
          {err && <div className="error-msg mb8">{err}</div>}
          <button className="btn btn-red" style={{ width:"100%" }} onClick={regArtist}>Submit Application</button>
          <div style={{ textAlign:"center", marginTop:12, fontSize:12, color:T.chrome }}>
            Already have an account?{" "}
            <button style={{ background:"none", border:"none", color:T.brain, fontSize:12, cursor:"pointer" }} onClick={() => { setMode("artist-login"); setErr(""); }}>Sign in</button>
          </div>
        </div>
        <button className="btn btn-ghost" style={{ width:"100%" }} onClick={back}>← Back</button>
      </div>
    </div>
  );

  return null;
}

// Map genre → default station folder
const GENRE_TO_STATION = {
  "Hip-Hop": "hiphop",
  "Trap": "trap",
  "R&B": "rnb",
  "Gospel": "gospel",
  "Reggae": "reggae",
  "Dancehall": "reggae",
  "Pop": "hiphop",
  "Soul": "rnb",
  "Jazz": "rnb",
  "Other": "hiphop",
};

const STATION_OPTIONS = [
  { value:"hiphop",   label:"VNC Hot 97 — Hip-Hop" },
  { value:"trap",     label:"VNC Trap City — Trap" },
  { value:"rnb",      label:"VNC R&B Vibes — R&B / Soul" },
  { value:"gospel",   label:"VNC Gospel Hour — Gospel" },
  { value:"reggae",   label:"VNC Reggae Wave — Reggae / Dancehall" },
  { value:"oldschool",label:"VNC Old School — Classic Hip-Hop" },
];

// ============================================================
// ARTIST MUSIC UPLOAD
// ============================================================
const EXPLICIT_OPTIONS = ["Clean", "Explicit"];
const MOOD_OPTIONS = ["Hype","Chill","Motivational","Aggressive","Romantic","Sad","Party","Spiritual"];
const CURRENT_YEAR = new Date().getFullYear();

function TrackOnboarding({ file, station, user, onConfirm, onCancel }) {
  const baseName = file.name.replace(/\.(mp3|m4a)$/i,"").replace(/[_-]/g," ");
  const [meta, setMeta] = useState({
    title: baseName,
    featuring: "",
    album: "",
    year: String(CURRENT_YEAR),
    explicit: "Clean",
    mood: "",
    isrc: "",
    label: user.label || "Independent",
  });
  const M = (k,v) => setMeta(p => ({...p, [k]: v}));
  const valid = meta.title.trim().length > 0;

  return (
    <div style={{ background:"#17171b", border:"1px solid #333338", borderRadius:16, padding:20, marginBottom:12 }}>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
        <span style={{ fontSize:22 }}>🎵</span>
        <div>
          <div style={{ fontWeight:700, fontSize:14 }}>{file.name}</div>
          <div style={{ fontSize:11, color:"#aaaab0" }}>{(file.size/1024/1024).toFixed(1)} MB · {file.name.split('.').pop().toUpperCase()}</div>
        </div>
      </div>
      <div style={{ display:"grid", gap:10 }}>
        <div>
          <label style={{ fontSize:11, letterSpacing:1, color:"#aaaab0", display:"block", marginBottom:4 }}>TRACK TITLE *</label>
          <input value={meta.title} onChange={e=>M("title",e.target.value)} placeholder="Track title" style={{ width:"100%", boxSizing:"border-box" }}/>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
          <div>
            <label style={{ fontSize:11, letterSpacing:1, color:"#aaaab0", display:"block", marginBottom:4 }}>FEATURING</label>
            <input value={meta.featuring} onChange={e=>M("featuring",e.target.value)} placeholder="feat. Artist Name"/>
          </div>
          <div>
            <label style={{ fontSize:11, letterSpacing:1, color:"#aaaab0", display:"block", marginBottom:4 }}>ALBUM / EP</label>
            <input value={meta.album} onChange={e=>M("album",e.target.value)} placeholder="Album or EP name"/>
          </div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
          <div>
            <label style={{ fontSize:11, letterSpacing:1, color:"#aaaab0", display:"block", marginBottom:4 }}>YEAR</label>
            <input value={meta.year} onChange={e=>M("year",e.target.value)} placeholder={String(CURRENT_YEAR)} maxLength={4}/>
          </div>
          <div>
            <label style={{ fontSize:11, letterSpacing:1, color:"#aaaab0", display:"block", marginBottom:4 }}>CONTENT</label>
            <select value={meta.explicit} onChange={e=>M("explicit",e.target.value)} style={{ width:"100%" }}>
              {EXPLICIT_OPTIONS.map(o=><option key={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize:11, letterSpacing:1, color:"#aaaab0", display:"block", marginBottom:4 }}>MOOD</label>
            <select value={meta.mood} onChange={e=>M("mood",e.target.value)} style={{ width:"100%" }}>
              <option value="">— select —</option>
              {MOOD_OPTIONS.map(o=><option key={o}>{o}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
          <div>
            <label style={{ fontSize:11, letterSpacing:1, color:"#aaaab0", display:"block", marginBottom:4 }}>LABEL</label>
            <input value={meta.label} onChange={e=>M("label",e.target.value)} placeholder="Label or Independent"/>
          </div>
          <div>
            <label style={{ fontSize:11, letterSpacing:1, color:"#aaaab0", display:"block", marginBottom:4 }}>ISRC <span style={{color:"#555",fontWeight:400}}>(optional)</span></label>
            <input value={meta.isrc} onChange={e=>M("isrc",e.target.value)} placeholder="US-XXX-YY-NNNNN"/>
          </div>
        </div>
      </div>
      <div style={{ display:"flex", gap:10, marginTop:16 }}>
        <button className="btn btn-red btn-sm" style={{ flex:1, opacity: valid?1:0.5 }} disabled={!valid} onClick={()=>onConfirm(meta)}>Confirm Track ✓</button>
        <button className="btn btn-ghost btn-sm" onClick={onCancel}>Remove</button>
      </div>
    </div>
  );
}

function ArtistUpload({ user, notify, artistId }) {
  const defaultStation = GENRE_TO_STATION[user.genre] || "hiphop";
  const [station, setStation] = useState(defaultStation);
  const [files, setFiles] = useState([]); // raw File objects
  const [trackMetas, setTrackMetas] = useState({}); // filename -> confirmed metadata
  const [confirmedFiles, setConfirmedFiles] = useState([]); // files with confirmed metadata
  const [uploads, setUploads] = useState([]); // { name, status, error }
  const [step, setStep] = useState("select"); // select | label | upload
  const [refreshing, setRefreshing] = useState(false);
  const [myTracks, setMyTracks] = useState([]);
  const [loadingTracks, setLoadingTracks] = useState(true);
  const fileRef = useRef(null);

  // Load this artist's uploaded tracks from Supabase Storage
  const loadMyTracks = useCallback(async () => {
    setLoadingTracks(true);
    try {
      const { data, error } = await supabase.storage
        .from("radio-tracks")
        .list(station + "/", { limit: 100, sortBy: { column: "created_at", order: "desc" } });
      if (!error && data) {
        setMyTracks(data.filter(f => f.name && f.name !== ".emptyFolderPlaceholder"));
      }
    } catch {}
    setLoadingTracks(false);
  }, [station]);

  useEffect(() => { loadMyTracks(); }, [loadMyTracks]);

  const handleFiles = (e) => {
    const picked = Array.from(e.target.files || []).filter(f =>
      f.type === "audio/mpeg" || f.type === "audio/mp4" || f.type === "audio/x-m4a" ||
      f.name.endsWith(".mp3") || f.name.endsWith(".m4a")
    );
    if (picked.length === 0) { notify("Please select MP3 or M4A files only"); return; }
    setFiles(picked);
    setTrackMetas({});
    setConfirmedFiles([]);
    setUploads([]);
    setStep("label");
  };

  const confirmTrack = (file, meta) => {
    setTrackMetas(prev => ({ ...prev, [file.name]: meta }));
    setConfirmedFiles(prev => prev.find(f=>f.name===file.name) ? prev : [...prev, file]);
  };

  const removeTrack = (file) => {
    setFiles(prev => prev.filter(f => f.name !== file.name));
    setTrackMetas(prev => { const n={...prev}; delete n[file.name]; return n; });
    setConfirmedFiles(prev => prev.filter(f => f.name !== file.name));
  };

  const allConfirmed = files.length > 0 && files.every(f => trackMetas[f.name]);

  const uploadAll = async () => {
    if (!allConfirmed) return;
    setStep("upload");
    setUploads(files.map(f => ({ name: f.name, status:"ready", error:null })));
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const meta = trackMetas[f.name];
      setUploads(prev => prev.map((u,idx) => idx===i ? {...u, status:"uploading"} : u));
      try {
        // Build a clean filename from metadata: ArtistName--TrackTitle--Year[_E].ext
        const ext = f.name.endsWith(".m4a") ? ".m4a" : ".mp3";
        const contentType = ext === ".m4a" ? "audio/mp4" : "audio/mpeg";
        const artistSlug = (user.artist_name||"artist").replace(/[^a-zA-Z0-9]/g,"_");
        const titleSlug = meta.title.replace(/[^a-zA-Z0-9]/g,"_");
        const featSlug = meta.featuring ? "_feat_" + meta.featuring.replace(/[^a-zA-Z0-9]/g,"_") : "";
        const explicitTag = meta.explicit === "Explicit" ? "_E" : "";
        const safeName = `${artistSlug}--${titleSlug}${featSlug}--${meta.year}${explicitTag}${ext}`;
        const path = `${station}/${safeName}`;
        const { error } = await supabase.storage
          .from("radio-tracks")
          .upload(path, f, { upsert: true, contentType });
        if (error) throw error;
        sendTrackToRV(meta, station, path);
        setUploads(prev => prev.map((u,idx) => idx===i ? {...u, status:"done"} : u));
      } catch (err) {
        setUploads(prev => prev.map((u,idx) => idx===i ? {...u, status:"error", error:err.message} : u));
      }
    }
    notify("Upload complete! Click 'Go Live' to refresh the station.");
    loadMyTracks();
  };

  const triggerRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/artist-refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artistId: artistId || user.id }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        notify("🎵 Stations refreshing — your tracks will be live in ~60 seconds!");
      } else {
        notify("Error: " + (data.error || "Could not refresh stations. Contact admin."));
      }
    } catch {
      notify("Could not reach server. Try again.");
    }
    setRefreshing(false);
  };

  const anyDone = uploads.some(u => u.status === "done");
  const allDone = uploads.length > 0 && uploads.every(u => u.status === "done" || u.status === "error");
  const uploading = uploads.some(u => u.status === "uploading");

  return (
    <div>
      {/* Station selector */}
      <div className="card mb16">
        <div className="section-title">SELECT STATION</div>
        <div style={{ fontSize:12, color:T.chrome, marginBottom:12 }}>
          Choose which VNC station your tracks will air on. Your genre ({user.genre}) defaults to <strong style={{color:T.acid}}>{STATION_OPTIONS.find(s=>s.value===defaultStation)?.label}</strong>.
        </div>
        <div className="grid2" style={{ gap:8 }}>
          {STATION_OPTIONS.map(s => (
            <button key={s.value}
              onClick={() => setStation(s.value)}
              style={{
                background: station===s.value ? `${T.acid}18` : T.slateLight,
                border: `1px solid ${station===s.value ? T.acid : T.border}`,
                borderRadius:8, padding:"10px 14px", cursor:"pointer", textAlign:"left",
                color: station===s.value ? T.acid : T.chrome, fontSize:13, fontWeight:600,
                transition:"all .15s"
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Upload box */}
      <div className="card mb16">
        <div className="section-title">UPLOAD TRACKS</div>
        <div style={{ fontSize:12, color:T.chrome, marginBottom:12 }}>
          MP3 and M4A files supported. Fill in track details before uploading so your music is correctly labeled on the station.
        </div>

        {/* Step 1: Select files */}
        {step === "select" && (
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); const dt = e.dataTransfer; if (dt.files) { const fake = { target: { files: dt.files } }; handleFiles(fake); } }}
            style={{
              border:`2px dashed ${T.border}`, borderRadius:10, padding:"32px 20px",
              textAlign:"center", cursor:"pointer", transition:"border .2s",
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor=T.acid}
            onMouseLeave={e => e.currentTarget.style.borderColor=T.border}
          >
            <div style={{ fontSize:36, marginBottom:8 }}>🎵</div>
            <div style={{ fontWeight:700, marginBottom:4 }}>Drop MP3 or M4A files here</div>
            <div style={{ fontSize:12, color:T.chrome }}>or click to browse</div>
            <input ref={fileRef} type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4,audio/x-m4a" multiple style={{display:"none"}} onChange={handleFiles}/>
          </div>
        )}

        {/* Step 2: Label each track */}
        {step === "label" && (
          <div>
            <div style={{ background:`${T.acid}10`, border:`1px solid ${T.acid}33`, borderRadius:10, padding:"10px 14px", marginBottom:16, fontSize:12, color:T.acid }}>
              ✏️ Fill in the details for each track before uploading. All fields except title are optional.
            </div>
            {files.map(f => (
              <TrackOnboarding
                key={f.name}
                file={f}
                station={station}
                user={user}
                onConfirm={meta => confirmTrack(f, meta)}
                onCancel={() => removeTrack(f)}
              />
            ))}
            <div className="flex gap8" style={{ marginTop:8 }}>
              <button
                className="btn btn-red"
                onClick={uploadAll}
                disabled={!allConfirmed}
                style={{ opacity: allConfirmed?1:0.5, flex:1 }}
              >
                {allConfirmed
                  ? `Upload ${files.length} Track${files.length>1?"s":""} →`
                  : `Confirm all tracks to upload (${Object.keys(trackMetas).length}/${files.length} done)`}
              </button>
              <button className="btn btn-ghost" onClick={() => { setFiles([]); setTrackMetas({}); setConfirmedFiles([]); setStep("select"); if(fileRef.current) fileRef.current.value=""; }}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Upload progress */}
        {step === "upload" && (
          <div>
            <div style={{ marginBottom:16 }}>
              {uploads.map((u,i) => (
                <div key={i} className="flex sb" style={{ padding:"10px 14px", background:T.slateLight, borderRadius:7, marginBottom:6, fontSize:13 }}>
                  <div className="flex gap8">
                    <span style={{ fontSize:16 }}>
                      {u.status==="ready" ? "⏳" : u.status==="uploading" ? "⬆️" : u.status==="done" ? "✅" : "❌"}
                    </span>
                    <div>
                      <div style={{ color:T.ivory }}>{trackMetas[u.name]?.title || u.name}</div>
                      <div style={{ fontSize:11, color:T.chrome }}>{u.name}</div>
                    </div>
                  </div>
                  <span style={{ fontSize:11, color: u.status==="done"?T.acid:u.status==="error"?"#ff6b6b":T.chrome }}>
                    {u.status==="ready"?"Queued":u.status==="uploading"?"Uploading…":u.status==="done"?"Done ✓":u.error||"Error"}
                  </span>
                </div>
              ))}
            </div>
            {uploads.every(u=>u.status==="done"||u.status==="error") && (
              <button className="btn btn-ghost" onClick={() => { setFiles([]); setTrackMetas({}); setConfirmedFiles([]); setUploads([]); setStep("select"); if(fileRef.current) fileRef.current.value=""; }}>
                Upload more tracks
              </button>
            )}
          </div>
        )}
      </div>

      {/* Go Live */}
      {anyDone && (
        <div className="card mb16 fade-in" style={{ border:`1px solid ${T.acid}44`, background:`${T.acid}08` }}>
          <div className="flex gap12" style={{ alignItems:"flex-start" }}>
            <div style={{ fontSize:28 }}>🚀</div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:700, marginBottom:4 }}>Tracks uploaded — ready to go live?</div>
              <div style={{ fontSize:12, color:T.chrome, marginBottom:12 }}>
                Click below to signal the stations to pick up your new tracks. It takes about 60 seconds.
              </div>
              <button className="btn btn-red" onClick={triggerRefresh} disabled={refreshing}>
                {refreshing ? "Signaling stations…" : "🎙️ Go Live — Refresh Stations"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tracks already on this station */}
      <TrackList station={station} myTracks={myTracks} loadingTracks={loadingTracks} loadMyTracks={loadMyTracks} notify={notify} user={user} STATION_OPTIONS={STATION_OPTIONS} />
    </div>
  );
}

function TrackList({ station, myTracks, loadingTracks, loadMyTracks, notify, user, STATION_OPTIONS }) {
  const [editingTrack, setEditingTrack] = useState(null); // track object being edited
  const [editMeta, setEditMeta] = useState({});
  const [saving, setSaving] = useState(false);
  const [deletingTrack, setDeletingTrack] = useState(null);

  const openEdit = (t) => {
    // Parse existing filename back into fields: ArtistName--Title--Year[_E].(mp3|m4a)
    const base = t.name.replace(/\.(mp3|m4a)$/i, "");
    const parts = base.split("--");
    const yearExplicit = parts[2] || "";
    const isExplicit = yearExplicit.endsWith("_E");
    const year = yearExplicit.replace(/_E$/, "");
    const titlePart = parts[1] || base;
    const featMatch = titlePart.match(/^(.+?)_feat_(.+)$/);
    const title = featMatch ? featMatch[1].replace(/_/g," ") : titlePart.replace(/_/g," ");
    const featuring = featMatch ? featMatch[2].replace(/_/g," ") : "";
    setEditMeta({
      title: title || base,
      featuring,
      year: year || String(new Date().getFullYear()),
      explicit: isExplicit ? "Explicit" : "Clean",
      mood: "",
      label: user.label || "Independent",
      isrc: "",
      album: "",
      station,
    });
    setEditingTrack(t);
  };

  const saveEdit = async () => {
    if (!editMeta.title.trim()) return;
    setSaving(true);
    try {
      const artistSlug = (user.artist_name||"artist").replace(/[^a-zA-Z0-9]/g,"_");
      const titleSlug = editMeta.title.trim().replace(/[^a-zA-Z0-9]/g,"_");
      const featSlug = editMeta.featuring ? "_feat_" + editMeta.featuring.replace(/[^a-zA-Z0-9]/g,"_") : "";
      const explicitTag = editMeta.explicit === "Explicit" ? "_E" : "";
      const editExt = editingTrack.name.endsWith(".m4a") ? ".m4a" : ".mp3";
      const newName = `${artistSlug}--${titleSlug}${featSlug}--${editMeta.year}${explicitTag}${editExt}`;
      const targetStation = editMeta.station || station;
      const oldPath = `${station}/${editingTrack.name}`;
      const newPath = `${targetStation}/${newName}`;

      if (oldPath !== newPath) {
        const { error: copyErr } = await supabase.storage.from("radio-tracks").copy(oldPath, newPath);
        if (copyErr) throw copyErr;
        await supabase.storage.from("radio-tracks").remove([oldPath]);
      }
      sendTrackToRV(editMeta, targetStation, newPath);
      notify("Track updated ✓");
      setEditingTrack(null);
      loadMyTracks();
    } catch (err) {
      notify("Error: " + err.message);
    }
    setSaving(false);
  };

  const deleteTrack = async (t) => {
    setDeletingTrack(t.name);
    try {
      const { error } = await supabase.storage.from("radio-tracks").remove([`${station}/${t.name}`]);
      if (error) throw error;
      notify("Track removed");
      loadMyTracks();
    } catch (err) {
      notify("Error: " + err.message);
    }
    setDeletingTrack(null);
  };

  const EM = (k,v) => setEditMeta(p=>({...p,[k]:v}));

  return (
    <div className="card">
      <div className="flex sb mb12">
        <div className="section-title" style={{ marginBottom:0 }}>TRACKS ON {STATION_OPTIONS.find(s=>s.value===station)?.label.split("—")[0].trim().toUpperCase()}</div>
        <button className="btn btn-ghost btn-sm" onClick={loadMyTracks}>↻ Refresh</button>
      </div>
      {loadingTracks ? (
        <div style={{ textAlign:"center", padding:"20px 0", color:T.chrome, fontSize:13 }}>Loading…</div>
      ) : myTracks.length === 0 ? (
        <div style={{ textAlign:"center", padding:"24px 0", color:T.chrome }}>
          <div style={{ fontSize:32, marginBottom:8 }}>📂</div>
          <div style={{ fontSize:13 }}>No tracks on this station yet. Upload some above!</div>
        </div>
      ) : (
        <div>
          {myTracks.map((t,i) => (
            <div key={i}>
              {editingTrack?.name === t.name ? (
                <div style={{ background:"#17171b", border:`1px solid ${T.acid}44`, borderRadius:12, padding:16, marginBottom:8 }}>
                  <div style={{ fontSize:11, color:T.acid, letterSpacing:1, marginBottom:12 }}>EDITING: {t.name}</div>
                  <div style={{ display:"grid", gap:10 }}>
                    <div>
                      <label style={{ fontSize:11, color:T.chrome, display:"block", marginBottom:4 }}>TRACK TITLE *</label>
                      <input value={editMeta.title} onChange={e=>EM("title",e.target.value)} style={{ width:"100%", boxSizing:"border-box" }}/>
                    </div>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                      <div>
                        <label style={{ fontSize:11, color:T.chrome, display:"block", marginBottom:4 }}>FEATURING</label>
                        <input value={editMeta.featuring} onChange={e=>EM("featuring",e.target.value)} placeholder="feat. Artist"/>
                      </div>
                      <div>
                        <label style={{ fontSize:11, color:T.chrome, display:"block", marginBottom:4 }}>ALBUM / EP</label>
                        <input value={editMeta.album} onChange={e=>EM("album",e.target.value)} placeholder="Album name"/>
                      </div>
                    </div>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
                      <div>
                        <label style={{ fontSize:11, color:T.chrome, display:"block", marginBottom:4 }}>YEAR</label>
                        <input value={editMeta.year} onChange={e=>EM("year",e.target.value)} maxLength={4}/>
                      </div>
                      <div>
                        <label style={{ fontSize:11, color:T.chrome, display:"block", marginBottom:4 }}>CONTENT</label>
                        <select value={editMeta.explicit} onChange={e=>EM("explicit",e.target.value)} style={{width:"100%"}}>
                          {EXPLICIT_OPTIONS.map(o=><option key={o}>{o}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize:11, color:T.chrome, display:"block", marginBottom:4 }}>MOOD</label>
                        <select value={editMeta.mood} onChange={e=>EM("mood",e.target.value)} style={{width:"100%"}}>
                          <option value="">— select —</option>
                          {MOOD_OPTIONS.map(o=><option key={o}>{o}</option>)}
                        </select>
                      </div>
                    </div>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                      <div>
                        <label style={{ fontSize:11, color:T.chrome, display:"block", marginBottom:4 }}>LABEL</label>
                        <input value={editMeta.label} onChange={e=>EM("label",e.target.value)}/>
                      </div>
                      <div>
                        <label style={{ fontSize:11, color:T.chrome, display:"block", marginBottom:4 }}>ISRC</label>
                        <input value={editMeta.isrc} onChange={e=>EM("isrc",e.target.value)} placeholder="US-XXX-YY-NNNNN"/>
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize:11, color:T.chrome, display:"block", marginBottom:4 }}>STATION</label>
                      <select value={editMeta.station||station} onChange={e=>EM("station",e.target.value)} style={{ width:"100%", boxSizing:"border-box" }}>
                        {STATION_OPTIONS.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap8" style={{ marginTop:14 }}>
                    <button className="btn btn-red btn-sm" onClick={saveEdit} disabled={saving} style={{ flex:1 }}>
                      {saving ? "Saving…" : "Save Changes ✓"}
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={()=>setEditingTrack(null)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="flex sb" style={{ padding:"10px 0", borderBottom:`1px solid ${T.border}22`, fontSize:13, alignItems:"center" }}>
                  <div className="flex gap8" style={{ flex:1, minWidth:0 }}>
                    <span style={{ color:T.acid }}>🎵</span>
                    <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{t.name}</span>
                  </div>
                  <div className="flex gap6" style={{ marginLeft:8, flexShrink:0 }}>
                    <span style={{ fontSize:11, color:T.chrome }}>{t.metadata?.size ? (t.metadata.size/1024/1024).toFixed(1)+" MB" : ""}</span>
                    <button
                      onClick={() => openEdit(t)}
                      style={{ background:"none", border:`1px solid ${T.border}`, borderRadius:6, padding:"3px 10px", fontSize:11, color:T.ivory, cursor:"pointer" }}
                    >✏️ Edit</button>
                    <select
                      defaultValue={station}
                      onChange={async e => {
                        const newStation = e.target.value;
                        if (newStation === station) return;
                        try {
                          const { error: copyErr } = await supabase.storage.from("radio-tracks").copy(`${station}/${t.name}`, `${newStation}/${t.name}`);
                          if (copyErr) throw copyErr;
                          await supabase.storage.from("radio-tracks").remove([`${station}/${t.name}`]);
                          notify(`Moved to ${STATION_OPTIONS.find(s=>s.value===newStation)?.label} ✓`);
                          loadMyTracks();
                        } catch (err) {
                          notify("Error moving track: " + err.message);
                          e.target.value = station;
                        }
                      }}
                      style={{ background:T.slateLight, border:`1px solid ${T.border}`, borderRadius:6, padding:"3px 8px", fontSize:11, color:T.chrome, cursor:"pointer" }}
                    >
                      {STATION_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label.split("—")[0].trim()}</option>)}
                    </select>
                    <button
                      onClick={() => { if(window.confirm("Remove this track from the station?")) deleteTrack(t); }}
                      disabled={deletingTrack===t.name}
                      style={{ background:"none", border:`1px solid #ff444444`, borderRadius:6, padding:"3px 10px", fontSize:11, color:"#ff6b6b", cursor:"pointer" }}
                    >{deletingTrack===t.name?"…":"🗑"}</button>
                  </div>
                </div>
              )}
            </div>
          ))}
          <div style={{ fontSize:11, color:T.chrome, marginTop:8 }}>{myTracks.length} track{myTracks.length!==1?"s":""} in this station folder</div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// ARTIST DASHBOARD (logged-in artist view)
// ============================================================
function ArtistDashboard({ user, onLogout, notify }) {
  const [tab, setTab] = useState("upload");
  const isApproved = user.status === "approved";
  const [showPwChange, setShowPwChange] = useState(!!(user.must_change_password));
  const [pwForm, setPwForm] = useState({ newPass: "", confirm: "" });
  const [pwErr, setPwErr] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  async function submitPasswordChange() {
    if (!pwForm.newPass || pwForm.newPass.length < 6) return setPwErr("Password must be at least 6 characters");
    if (pwForm.newPass !== pwForm.confirm) return setPwErr("Passwords don't match");
    setPwLoading(true); setPwErr("");
    try {
      const { data: s } = await supabase.auth.getSession();
      const token = s?.session?.access_token;
      const res = await fetch("/api/change-password", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") }, body: JSON.stringify({ newPassword: pwForm.newPass }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) throw new Error(j.error || "Password change failed");
      setShowPwChange(false);
      notify("Password updated! You're all set. 🎉");
    } catch(e) { setPwErr(e.message); }
    setPwLoading(false);
  }

  return (
    <div style={{ minHeight:"100vh", background:T.black }}>

      {/* Force password change modal */}
      {showPwChange && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.85)", zIndex:9999, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
          <div className="card" style={{ maxWidth:420, width:"100%", padding:32 }}>
            <div className="bebas" style={{ fontSize:22, color:T.acid, marginBottom:4 }}>SET YOUR PASSWORD</div>
            <p style={{ fontSize:13, color:T.chrome, marginBottom:20, lineHeight:1.6 }}>
              Your account uses a temporary password. Choose a new one to secure your portal.
            </p>
            {pwErr && <div style={{ background:"#ff444422", border:"1px solid #ff444455", borderRadius:8, padding:"10px 14px", fontSize:13, color:"#ff6b6b", marginBottom:14 }}>{pwErr}</div>}
            <input className="input" type="password" placeholder="New password (min 6 chars)" value={pwForm.newPass} onChange={e => setPwForm(p=>({...p, newPass:e.target.value}))} style={{ marginBottom:10 }} />
            <input className="input" type="password" placeholder="Confirm new password" value={pwForm.confirm} onChange={e => setPwForm(p=>({...p, confirm:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&submitPasswordChange()} style={{ marginBottom:16 }} />
            <button className="btn btn-red" style={{ width:"100%", padding:"12px 0" }} onClick={submitPasswordChange} disabled={pwLoading}>
              {pwLoading ? "Saving..." : "Set Password & Continue →"}
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ background:T.slate, borderBottom:`1px solid ${T.border}`, padding:"14px 20px" }}>
        <div style={{ maxWidth:1000, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div>
            <div className="bebas" style={{ fontSize:22, color:T.acid, letterSpacing:3 }}>VNC RADIO — ARTIST PORTAL</div>
            <div style={{ fontSize:10, color:T.chrome, letterSpacing:2 }}>SOUND THAT STAYS ON YOUR MIND.</div>
          </div>
          <div className="flex gap8">
            <span style={{ fontSize:12, color:T.chrome }}>🎤 {user.artist_name || user.artistName}</span>
            {isApproved
              ? <span className="tag tag-on">✓ APPROVED</span>
              : <span className="tag tag-off" style={{color:T.brain,borderColor:`${T.brain}55`}}>⏳ PENDING REVIEW</span>
            }
            <button className="btn btn-ghost btn-sm" onClick={onLogout}>Logout</button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth:1000, margin:"0 auto", padding:"24px 20px" }}>

        {/* Pending banner */}
        {!isApproved && (
          <div style={{ background:`${T.brain}11`, border:`1px solid ${T.brain}44`, borderRadius:10, padding:20, marginBottom:24 }} className="fade-in">
            <div className="bebas" style={{ fontSize:18, color:T.brain, marginBottom:6 }}>APPLICATION UNDER REVIEW</div>
            <div style={{ fontSize:13, color:T.chrome, lineHeight:1.7 }}>
              Your artist application is pending approval from the VNC Radio team. Once approved, you'll be able to upload tracks directly to our stations
              and access your <strong style={{ color:"#A855F7" }}>SoundoVault</strong> artist portal and <strong style={{ color:"#34d399" }}>RV Global</strong> royalty dashboard.
              We typically review applications within 24–48 hours.
            </div>
            <div className="flex gap8 mt12 wrap">
              <span className="tag tag-off">Artist: {user.artist_name || user.artistName}</span>
              <span className="tag tag-off">Genre: {user.genre}</span>
              <span className="tag tag-off">Label: {user.label || "Independent"}</span>
            </div>
          </div>
        )}

        {/* Approved welcome */}
        {isApproved && (
          <div className="fade-in" style={{ marginBottom:24 }}>
            <div style={{ background:`${T.acid}08`, border:`1px solid ${T.acid}33`, borderRadius:10, padding:20, marginBottom:14 }}>
              <div className="bebas" style={{ fontSize:22, color:T.acid, marginBottom:6 }}>WELCOME BACK, {(user.artist_name || user.artistName || "ARTIST").toUpperCase()}!</div>
              <div style={{ fontSize:13, color:T.chrome }}>
                Upload your MP3 or M4A files below and they'll start playing on your chosen station within 60 seconds.
              </div>
            </div>

            {/* Platform access cards */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              {/* RV Global card */}
              <button
                onClick={openRVGlobal}
                style={{
                  background:"linear-gradient(145deg,#0a2018,#0f2d1e)",
                  border:"1px solid #34d39933",
                  borderRadius:12, padding:"16px 14px",
                  color:"inherit", cursor:"pointer",
                  textAlign:"left", transition:"border-color .2s,transform .15s",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor="#34d39966"; e.currentTarget.style.transform="translateY(-1px)"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor="#34d39933"; e.currentTarget.style.transform="none"; }}
              >
                <div style={{ fontSize:24, marginBottom:8 }}>💰</div>
                <div style={{ fontWeight:800, fontSize:14, color:"#34d399", marginBottom:4 }}>RV Global</div>
                <div style={{ fontSize:11, color:T.chrome, lineHeight:1.5 }}>
                  Royalty tracking &amp; earnings dashboard. Streams sync automatically from your VNC Radio uploads.
                </div>
                <div style={{ marginTop:10, fontSize:11, color:"#34d39988", fontWeight:600 }}>OPEN DASHBOARD ↗</div>
              </button>

              {/* SoundoVault card */}
              <button
                onClick={openSoundoVault}
                style={{
                  background:"linear-gradient(145deg,#130a1f,#1e1035)",
                  border:"1px solid #7B20F933",
                  borderRadius:12, padding:"16px 14px",
                  color:"inherit", cursor:"pointer",
                  textAlign:"left", transition:"border-color .2s,transform .15s",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor="#7B20F966"; e.currentTarget.style.transform="translateY(-1px)"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor="#7B20F933"; e.currentTarget.style.transform="none"; }}
              >
                <div style={{ fontSize:24, marginBottom:8 }}>🎵</div>
                <div style={{ fontWeight:800, fontSize:14, color:"#A855F7", marginBottom:4 }}>SoundoVault</div>
                <div style={{ fontSize:11, color:T.chrome, lineHeight:1.5 }}>
                  Artist contract portal &amp; distribution hub. Sign in automatically with your VNC Radio account.
                </div>
                <div style={{ marginTop:10, fontSize:11, color:"#A855F788", fontWeight:600 }}>OPEN PORTAL ↗</div>
              </button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap8 mb16">
          {[{id:"upload",label:"🎵 Upload Music"},{id:"profile",label:"👤 My Profile"}].map(t => (
            <button key={t.id} className={`btn btn-sm ${tab===t.id?"btn-red":"btn-ghost"}`} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Upload tab — gated on approval */}
        {tab === "upload" && (
          isApproved
            ? <ArtistUpload user={user} notify={notify} artistId={user.id}/>
            : (
              <div className="card" style={{ textAlign:"center", padding:"48px 20px" }}>
                <div style={{ fontSize:48, marginBottom:16 }}>🔒</div>
                <div className="bebas" style={{ fontSize:22, color:T.brain, marginBottom:8 }}>UPLOAD LOCKED</div>
                <div style={{ fontSize:13, color:T.chrome }}>
                  Music upload is available after your artist profile is approved by the VNC Radio team.
                  Check back once you receive your approval notification.
                </div>
              </div>
            )
        )}

        {/* Profile tab */}
        {tab === "profile" && (
          <div className="card fade-in">
            <div className="section-title">ARTIST PROFILE</div>
            <div className="grid2" style={{ gap:16 }}>
              <div>
                <div className="stat-label">Artist Name</div>
                <div style={{ fontSize:16, fontWeight:700, marginTop:4 }}>{user.artist_name || user.artistName}</div>
              </div>
              <div>
                <div className="stat-label">Genre</div>
                <div style={{ fontSize:16, fontWeight:700, marginTop:4 }}>{user.genre}</div>
              </div>
              <div>
                <div className="stat-label">Label / Imprint</div>
                <div style={{ fontSize:16, fontWeight:700, marginTop:4 }}>{user.label || "Independent"}</div>
              </div>
              <div>
                <div className="stat-label">Email</div>
                <div style={{ fontSize:14, color:T.chrome, marginTop:4 }}>{user.email}</div>
              </div>
              <div>
                <div className="stat-label">Account Status</div>
                <div style={{ marginTop:6 }}>
                  {isApproved
                    ? <span className="tag tag-on">✓ Approved — Upload Enabled</span>
                    : <span className="tag tag-off" style={{color:T.brain,borderColor:`${T.brain}55`}}>⏳ Pending Review</span>
                  }
                </div>
              </div>
              <div>
                <div className="stat-label">Default Station</div>
                <div style={{ fontSize:14, marginTop:4 }}>
                  {STATION_OPTIONS.find(s=>s.value===(GENRE_TO_STATION[user.genre]||"hiphop"))?.label}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// ROOT APP — Supabase auth + persistence
// ============================================================
// ── Module-level audio singleton ─────────────────────────────
// Lives outside React so it survives component remounts / view changes.
// ListenerFrontend reads/writes these; App renders the persistent dock.
const _player = {
  audioRef:   { current: null },
  stoppedRef: { current: false },
  playIdxRef: { current: 0 },
  playlistRef:{ current: [] },
};

export default function App() {
  const [view, setView] = useState("loading"); // loading | auth | admin | listener | artist-dash
  const [notif, setNotif] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState({ listeners:[], artists:[] });

  // ── Persistent player state (survives view changes) ──────────
  const [playerState, setPlayerState] = useState({
    playing: null,       // station id or null
    nowPlaying: null,    // { artist, title, year, explicit }
    playlist: [],
    trackIdx: 0,
    buffering: false,
    volume: 0.8,
    loadingPlaylist: false,
  });

  const notify = useCallback(msg => setNotif(msg), []);

  // Restore session on mount
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        loadProfile(session.user);
      } else {
        setView("auth");
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) { setCurrentUser(null); setView("auth"); }
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (authUser) => {
    // Check listeners table first
    const { data: listener } = await supabase
      .from("listeners")
      .select("*")
      .eq("id", authUser.id)
      .single();
    if (listener) {
      setCurrentUser({ ...listener, email: authUser.email });
      setView("listener");
      return;
    }
    // Check artists table
    const { data: artist } = await supabase
      .from("artists")
      .select("*")
      .eq("id", authUser.id)
      .single();
    if (artist) {
      setCurrentUser({ ...artist, email: authUser.email, must_change_password: !!(authUser.user_metadata?.must_change_password) });
      setView("artist-dash");
    } else {
      setView("auth");
    }
  };

  // Store admin creds in state for re-use in approve/reject calls
  useScrollVars();
  const [adminCreds, setAdminCreds] = useState(() => { try { const s = sessionStorage.getItem('adminCreds'); return s ? JSON.parse(s) : null; } catch { return null; } });

  // Fetch all users for admin — server-side, bypasses RLS
  const fetchUsers = async (creds) => {
    try {
      const res = await fetch("/api/artists");
      const data = await res.json();
      setUsers(prev => ({ ...prev, artists: data.artists || [] }));
    } catch (err) {
      console.error('[fetchUsers] error:', err);
    }
  };

  const onAdminLogin = (creds) => {
    if (creds?.user) {
      try { sessionStorage.setItem('adminCreds', JSON.stringify(creds)); } catch {}
    }
    setAdminCreds(creds);
    fetchUsers(creds);
    setView("admin");
  };

  const onListenerLogin = async (email, pass) => {
    // Guest / explore mode — no credentials needed
    if (!email || !pass) {
      setCurrentUser({ id: "guest", name: "Guest", guest: true });
      setView("listener");
      return { ok: true };
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
    if (error) return { ok: false, msg: error.message };
    const { data: profile } = await supabase.from("listeners").select("*").eq("id", data.user.id).single();
    if (!profile) return { ok: false, msg: "No listener account found." };
    setCurrentUser({ ...profile, email });
    setView("listener");
    return { ok: true };
  };

  const onArtistLogin = async (email, pass) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
    if (error) return { ok: false, msg: error.message };
    // Fetch profile via server endpoint (service role bypasses RLS)
    try {
      const res = await fetch("/api/artist-profile?id=" + data.user.id);
      const json = await res.json();
      if (!json.artist) return { ok: false, msg: "No artist account found." };
      setCurrentUser({ ...json.artist, email, must_change_password: !!(data.user.user_metadata?.must_change_password) });
      setView("artist-dash");
      return { ok: true };
    } catch (err) {
      console.error('[onArtistLogin] profile fetch failed:', err);
      return { ok: false, msg: "Failed to load artist profile." };
    }
  };

  const onRegisterListener = async (data) => {
    const { data: authData, error } = await supabase.auth.signUp({ email: data.email, password: data.pass });
    if (error) return { ok: false, msg: error.message };
    const profile = { id: authData.user.id, name: data.name, subscribed: false };
    await supabase.from("listeners").insert(profile);
    setCurrentUser({ ...profile, email: data.email });
    setView("listener");
    notify("Account created! Welcome to VNC Radio 🎙️");
    return { ok: true };
  };

  const onRegisterArtist = async (data) => {
    // 1. Create auth account
    const { data: authData, error } = await supabase.auth.signUp({ email: data.email, password: data.pass });
    if (error) return { ok: false, msg: error.message };
    const userId = authData.user?.id;
    if (!userId) return { ok: false, msg: "Account creation failed. Try again." };
    // 2. Insert profile via server (service role bypasses RLS)
    try {
      await fetch("/api/register-artist-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          artistName: data.artistName,
          name: data.name || data.artistName,
          genre: data.genre,
          label: data.label || "Independent",
          email: data.email,
        }),
      });
    } catch (err) {
      console.error('[register-artist-profile] failed:', err);
    }
    const profile = { id: userId, artist_name: data.artistName, name: data.name || data.artistName, genre: data.genre, label: data.label || "Independent", status: "pending", email: data.email };
    setCurrentUser({ ...profile });
    setView("artist-dash");
    notify("Application submitted! Welcome to VNC Radio 🎤");
    return { ok: true };
  };

  const onSubscribe = async () => {
    try {
      const res = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUser.id, email: currentUser.email }),
      });
      const { url, error } = await res.json();
      if (error) { notify("Payment error: " + error); return; }
      window.location.href = url; // redirect to Stripe Checkout
    } catch (err) {
      notify("Could not start checkout. Try again.");
    }
  };

  // Handle Stripe success redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "success") {
      const sessionId = params.get("session_id");
      const userId = params.get("user_id");
      if (sessionId && userId) {
        fetch(`/api/verify-checkout?session_id=${sessionId}`)
          .then(r => r.json())
          .then(async ({ paid }) => {
            if (paid) {
              await supabase.from("listeners").update({ subscribed: true }).eq("id", userId);
              setCurrentUser(prev => prev ? { ...prev, subscribed: true } : prev);
              notify("🎉 Welcome to VNC Radio Pro!");
            }
          })
          .catch(() => {});
        // Clean up URL
        window.history.replaceState({}, "", "/");
      }
    }
  }, []);

  const onLogout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setView("auth");
  };

  useEffect(() => { window.scrollTo(0,0); }, [view]);

  if (view === "loading") return (
    <div style={{ minHeight:"100vh", background:T.black, display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ textAlign:"center" }}>
        <img src={LOGO} alt="VNC Radio" style={{ width:120, height:120, objectFit:"contain", filter:`drop-shadow(0 0 24px ${T.acid}50)` }} className="pulse"/>
        <div className="barlow" style={{ color:T.acid, fontSize:18, letterSpacing:4, marginTop:16 }}>LOADING...</div>
      </div>
    </div>
  );

  // ── Persistent now-playing dock rendered at App level ────────
  const { playing: dockPlaying, nowPlaying: dockNowPlaying, playlist: dockPlaylist,
          trackIdx: dockTrackIdx, buffering: dockBuffering, volume: dockVolume,
          loadingPlaylist: dockLoading } = playerState;
  const dockStation = STATIONS.find(s => s.id === dockPlaying);

  return (
    <>
      <style>{css + motionCss}</style>
      <div className="scroll-progress" aria-hidden="true"/>
      <div className="film-grain" aria-hidden="true"/>
      {notif && <Notification msg={notif} onDone={() => setNotif(null)}/>}
      {view==="auth" && (
        <AuthScreen
          onAdminLogin={onAdminLogin}
          onListenerLogin={onListenerLogin}
          onArtistLogin={onArtistLogin}
          onRegisterListener={onRegisterListener}
          onRegisterArtist={onRegisterArtist}
        />
      )}
      {view==="admin" && <AdminDashboard onLogout={onLogout} notify={notify} users={users} adminCreds={adminCreds} onRefreshUsers={() => fetchUsers(adminCreds)}/>}
      {view==="listener" && <ListenerFrontend onBack={onLogout} notify={notify} currentUser={currentUser} onSubscribe={onSubscribe} playerState={playerState} setPlayerState={setPlayerState} playerRefs={_player}/>}
      {view==="artist-dash" && <ArtistDashboard user={currentUser} onLogout={onLogout} notify={notify}/>}

      {/* ── PERSISTENT NOW PLAYING DOCK — survives all view changes ── */}
      {dockPlaying && (
        <div className="np-dock" style={{
          position:"fixed", bottom:20, left:"50%", transform:"translateX(-50%)",
          zIndex:300,
          width:"calc(100% - 32px)", maxWidth:680,
          background:"#18181cee",
          backdropFilter:"blur(20px)",
          border:`1px solid ${T.acid}55`,
          borderRadius:60,
          boxShadow:`0 8px 40px #000000cc, 0 0 0 1px ${T.acid}22, inset 0 1px 0 #ffffff0a`,
          padding:"10px 14px 10px 10px",
          display:"flex", alignItems:"center", gap:12,
        }}>
          {/* Station avatar thumbnail */}
          <div style={{ width:46, height:46, borderRadius:50, overflow:"hidden", flexShrink:0, border:`2px solid ${T.acid}`, position:"relative" }}>
            <img src={dockStation?.poster} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
            {dockStation?.avatar && (
              <img src={dockStation.avatar} alt="" style={{ position:"absolute", bottom:0, left:0, width:"100%", height:"100%", objectFit:"cover", objectPosition:"top" }}/>
            )}
          </div>
          {/* Track info */}
          <div style={{ display:"flex", flexDirection:"column", flex:1, minWidth:0 }}>
            {dockBuffering || dockLoading ? (
              <div style={{ fontFamily:"'Barlow Condensed',sans-serif", fontSize:15, fontWeight:800, color:T.brain }} className="pulse">⟳ Tuning in…</div>
            ) : dockNowPlaying ? (
              <>
                <div style={{ fontFamily:"'Barlow Condensed',sans-serif", fontSize:16, fontWeight:900, letterSpacing:.5, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", lineHeight:1.1 }}>
                  {dockNowPlaying.title}
                  {dockNowPlaying.explicit && <span style={{ marginLeft:6, fontSize:8, background:T.border, color:T.chrome, borderRadius:2, padding:"1px 4px", verticalAlign:"middle" }}>E</span>}
                </div>
                <div style={{ fontSize:11, color:T.chrome, marginTop:1 }}>
                  <span style={{ color:T.acid, fontWeight:600 }}>{dockNowPlaying.artist || dockStation?.name}</span>
                  {dockPlaylist.length > 1 && <span style={{ marginLeft:8, opacity:.6 }}>{dockTrackIdx+1}/{dockPlaylist.length}</span>}
                </div>
              </>
            ) : (
              <div style={{ fontFamily:"'Barlow Condensed',sans-serif", fontWeight:800, fontSize:16 }}>{dockStation?.name}</div>
            )}
          </div>
          {/* Waveform */}
          {!dockBuffering && <EqBars bars={6} height={18}/>}
          {/* Volume knob */}
          <input type="range" min={0} max={1} step={0.02} value={dockVolume}
            onChange={e => setPlayerState(ps => ({ ...ps, volume: parseFloat(e.target.value) }))}
            style={{ width:56, accentColor:T.acid, cursor:"pointer", height:4, padding:0, minHeight:"unset", background:"transparent", border:"none", flexShrink:0 }}
          />
          {/* Share — generates a Story card image then opens native share sheet */}
          <button
            onClick={async () => {
              const stationName = dockStation?.name || "VNC Radio";
              const trackInfo = dockNowPlaying
                ? `${dockNowPlaying.title}${dockNowPlaying.artist ? ` — ${dockNowPlaying.artist}` : ""}`
                : null;
              const shareText = trackInfo
                ? `🎵 ${trackInfo} on ${stationName}`
                : `🎵 Tuned into ${stationName} on VNC Radio`;
              const shareUrl = "https://www.vncradio.media/";

              // Try to generate a branded story card and share as image file
              // (iOS share sheet will show Instagram Stories as a destination)
              if (navigator.share && typeof navigator.canShare === "function") {
                try {
                  const canvas = await generateNowPlayingCard({
                    station: dockStation,
                    nowPlaying: dockNowPlaying,
                    logoUrl: "/vnc-radio-logo.png",
                  });
                  const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
                  const file = new File([blob], "vnc-radio-now-playing.png", { type: "image/png" });
                  if (navigator.canShare({ files: [file] })) {
                    await navigator.share({ files: [file], title: "VNC Radio", text: shareText });
                    return;
                  }
                } catch (_) { /* fall through */ }
              }

              // Fallback: share URL only (non-image share sheet, or desktop copy)
              if (navigator.share) {
                navigator.share({ title: "VNC Radio", text: shareText, url: shareUrl }).catch(() => {});
              } else {
                navigator.clipboard?.writeText(shareUrl).then(() => {
                  notify("Link copied!", "success");
                }).catch(() => {
                  notify("www.vncradio.media", "info");
                });
              }
            }}
            title="Share to Instagram Stories / iMessage / more"
            style={{ background:T.border, border:"none", color:T.acid, borderRadius:50, width:34, height:34, fontSize:15, cursor:"pointer", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}
          >↑</button>
          {/* Stop */}
          <button
            onClick={() => {
              _player.stoppedRef.current = true;
              if (_player.audioRef.current) {
                const dead = _player.audioRef.current;
                _player.audioRef.current = null;
                dead.onended = null;
                dead.onerror = null;
                dead.pause();
                dead.src = "";
                // skip dead.load() — releases iOS audio session → Apple Music resumes
              }
              setPlayerState(ps => ({ ...ps, playing:null, nowPlaying:null, buffering:false, playlist:[] }));
            }}
            style={{ background:T.border, border:"none", color:T.chrome, borderRadius:50, width:34, height:34, fontSize:13, cursor:"pointer", fontWeight:700, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}
          >■</button>
        </div>
      )}
    </>
  );
}
