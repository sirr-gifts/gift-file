/**
 * سرّ | SIRR — باني قالب «ملف واحد»
 * بيقرا content.json + src/ ويطلع index.html ملف واحد بيتفتح بكلمة سر.
 * التشغيل: node build.mjs
 */
import fs from 'fs';
import path from 'path';
import { webcrypto as crypto } from 'crypto';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const read = (p) => fs.readFileSync(path.join(ROOT, p));
const b64 = (buf) => Buffer.from(buf).toString('base64');

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'content.json'), 'utf8'));

/* ------------------------------ المحتوى ------------------------------ */
const photos = cfg.photos.map((p) => ({
  src: 'data:image/jpeg;base64,' + b64(read(p.file)),
  cap: p.cap
}));

const payload = {
  names: cfg.names,
  date: cfg.date,
  headKicker: cfg.headKicker,
  gateKicker: cfg.gateKicker,
  gateTitle: cfg.gateTitle,
  gateLine: cfg.gateLine,
  letterGreet: cfg.letterGreet,
  letter: cfg.letter,
  sign: cfg.sign,
  photos,
  song: 'data:audio/mpeg;base64,' + b64(read(cfg.song)),
  songTitle: cfg.songTitle
};

/* ------------------------------ التشفير ------------------------------ */
const enc = new TextEncoder();
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const ITER = 250000;

const base = await crypto.subtle.importKey('raw', enc.encode(cfg.password), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' },
  base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']
);
const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(payload)));

const sealed = { v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) };

/* ------------------------------- الخطوط ------------------------------ */
const fontFile = (n) => 'data:font/woff2;base64,' + b64(read('src/fonts/' + n));
const AR = 'U+0600-06FF, U+0750-077F, U+0870-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC';
const LAT = 'U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20AC, U+2122, U+2212, U+FEFF, U+FFFD';
const fontsCss = [
  `@font-face{font-family:'Cairo';font-style:normal;font-weight:400;font-display:swap;src:url(${fontFile('cairo-400-normal-arabic.woff2')}) format('woff2');unicode-range:${AR};}`,
  `@font-face{font-family:'Cairo';font-style:normal;font-weight:400;font-display:swap;src:url(${fontFile('cairo-400-normal-latin.woff2')}) format('woff2');unicode-range:${LAT};}`,
  `@font-face{font-family:'Cairo';font-style:normal;font-weight:800;font-display:swap;src:url(${fontFile('cairo-800-normal-arabic.woff2')}) format('woff2');unicode-range:${AR};}`,
  `@font-face{font-family:'Cairo';font-style:normal;font-weight:800;font-display:swap;src:url(${fontFile('cairo-800-normal-latin.woff2')}) format('woff2');unicode-range:${LAT};}`
].join('\n');

/* ------------------------------- الصفحة ------------------------------ */
const CSS = `
:root{
  --ink:#1b0b12; --plum:#2a0f1b; --plum-2:#3a1526;
  --cream:#f7efe2; --cream-2:#efe3d1; --gold:#c9a35a; --gold-lt:#e6cd96;
  --rose:#d98a9c; --paper:#fbf6ec;
  --sans:"Cairo",system-ui,"Segoe UI",Tahoma,sans-serif;
}
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0}
html{-webkit-text-size-adjust:100%;background:#14080f}
body{
  font-family:var(--sans);color:var(--cream);font-size:16px;line-height:1.9;
  background:radial-gradient(120% 70% at 50% 0%,#3b1424 0%,#26101a 45%,#150810 100%);
  background-attachment:fixed;min-height:100dvh;-webkit-font-smoothing:antialiased;
  overflow-x:hidden;
}
img{display:block;max-width:100%}
button,input{font:inherit;color:inherit}

/* ------------------------------- البوابة ------------------------------- */
.gate{
  position:fixed;inset:0;z-index:50;display:grid;place-items:center;
  padding:32px 22px calc(env(safe-area-inset-bottom,0px) + 32px);
  transition:opacity .7s ease, visibility .7s ease;
}
.gate.is-gone{opacity:0;visibility:hidden;pointer-events:none}
.gate__in{width:100%;max-width:360px;text-align:center}
.seal{width:86px;height:86px;margin:0 auto 26px;position:relative;display:grid;place-items:center}
.seal::before{
  content:"";position:absolute;inset:0;border-radius:50%;
  border:1px solid rgba(201,163,90,.55);
  box-shadow:0 0 0 7px rgba(201,163,90,.08),0 0 34px rgba(201,163,90,.18);
}
.seal svg{width:36px;height:36px;color:var(--gold)}
.gate__k{margin:0 0 8px;font-size:12px;letter-spacing:.16em;color:var(--gold)}
.gate__h{margin:0 0 12px;font-size:26px;font-weight:800;line-height:1.5;color:#fdf7ec}
.gate__p{margin:0 auto 26px;max-width:290px;font-size:14.5px;line-height:1.9;color:rgba(247,239,226,.68)}
.gate__form{display:flex;flex-direction:column;gap:10px}
.gate input{
  width:100%;height:56px;padding:0 18px;text-align:center;
  background:rgba(255,255,255,.06);
  border:1px solid rgba(201,163,90,.35);border-radius:14px;
  color:#fdf7ec;letter-spacing:.35em;font-size:17px;
  outline:none;transition:border-color .2s ease,background .2s ease;
}
.gate input::placeholder{letter-spacing:0;font-size:14px;color:rgba(247,239,226,.4)}
.gate input:focus{border-color:rgba(201,163,90,.8);background:rgba(255,255,255,.09)}
.gate button{
  height:56px;border:0;border-radius:14px;cursor:pointer;font-weight:800;font-size:16.5px;
  color:#2a0f1b;background:linear-gradient(160deg,#f0d9a6,#d0ab63 55%,#b98f45);
  box-shadow:0 16px 30px -18px rgba(201,163,90,.9);
  transition:transform .16s ease,opacity .2s ease;
}
.gate button:active{transform:scale(.975)}
.gate button[disabled]{opacity:.6}
.gate__err{min-height:22px;margin:12px 0 0;font-size:13px;color:#f0a6b6}
.gate__hint{margin:16px 0 0;font-size:12px;color:rgba(247,239,226,.45)}
.gate__hint b{color:var(--gold-lt);letter-spacing:.08em}

/* ------------------------------- المحتوى ------------------------------ */
.app{opacity:0;transition:opacity .9s ease .15s;padding-bottom:120px}
.app.is-on{opacity:1}
.head{padding:calc(env(safe-area-inset-top,0px) + 64px) 22px 30px;text-align:center}
.head__k{margin:0 0 10px;font-size:11.5px;letter-spacing:.18em;color:var(--gold)}
.head__names{
  margin:0;display:flex;align-items:center;justify-content:center;gap:10px;
  font-size:clamp(30px,9vw,40px);font-weight:800;line-height:1.4;color:#fdf7ec;
}
.head__names i{font-style:normal;color:var(--gold);font-size:20px;transform:translateY(2px)}
.head__date{margin:10px 0 0;font-size:13px;letter-spacing:.1em;color:rgba(247,239,226,.6)}

.letter{
  margin:0 18px;padding:30px 24px 26px;
  background:linear-gradient(180deg,#fdf8ee,#f4ead8);
  border-radius:18px;color:#33202a;
  box-shadow:0 30px 60px -40px rgba(0,0,0,.9);
}
.letter__greet{margin:0 0 14px;font-size:21px;font-weight:800;color:#5a2333}
.letter p{margin:0 0 15px;font-size:15.5px;line-height:2.05;color:#3a2530}
.letter__sign{margin:22px 0 0;text-align:left;font-size:16px;font-weight:800;color:#5a2333}

.shots{margin:44px 0 0}
.shots__title{margin:0 0 14px;text-align:center;font-size:12px;letter-spacing:.16em;color:var(--gold)}
.slides{position:relative;margin:0 18px;border-radius:18px;overflow:hidden;background:#1a0c14;box-shadow:0 30px 60px -40px #000}
.slide{position:absolute;inset:0;margin:0;opacity:0;transition:opacity .8s ease}
.slide.on{opacity:1;position:relative}
.slide figcaption{margin:0}
.slide img{width:100%;aspect-ratio:4/5;object-fit:cover}
.slide figcaption{
  position:absolute;inset:auto 0 0 0;padding:34px 18px 16px;
  font-size:13.5px;color:#fff;text-align:center;
  background:linear-gradient(180deg,rgba(20,8,15,0),rgba(20,8,15,.85));
}
.dots{display:flex;justify-content:center;gap:6px;margin:14px 0 0}
.dots i{width:6px;height:6px;border-radius:50%;background:rgba(247,239,226,.25);transition:background .3s ease,transform .3s ease}
.dots i.on{background:var(--gold);transform:scale(1.3)}

.end{margin:52px 18px 0;padding:34px 22px;text-align:center;border:1px solid rgba(201,163,90,.28);border-radius:18px;background:rgba(255,255,255,.03)}
.end__k{margin:0 0 6px;font-size:11.5px;letter-spacing:.18em;color:var(--gold)}
.end__h{margin:0 0 10px;font-size:23px;font-weight:800;color:#fdf7ec}
.end__p{margin:0 auto;max-width:300px;font-size:14px;line-height:1.95;color:rgba(247,239,226,.7)}
.end__sign{margin:16px 0 0;font-size:15px;font-weight:800;color:var(--gold-lt)}

.wa{
  display:flex;align-items:center;justify-content:center;gap:9px;
  margin:26px 18px 0;height:54px;border-radius:999px;
  background:#25d366;color:#06301a;font-weight:800;text-decoration:none;font-size:15px;
  box-shadow:0 16px 30px -18px rgba(37,211,102,.8);
}
.wa svg{width:21px;height:21px}
.demo{margin:16px 22px 0;font-size:11.5px;line-height:1.9;text-align:center;color:rgba(247,239,226,.45)}

/* ------------------------------- المشغّل ------------------------------ */
.player{
  position:fixed;left:14px;right:14px;z-index:40;
  bottom:calc(env(safe-area-inset-bottom,0px) + 14px);
  display:flex;align-items:center;gap:12px;
  padding:10px 14px;border-radius:16px;
  background:rgba(26,10,18,.82);border:1px solid rgba(201,163,90,.28);
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
  box-shadow:0 20px 40px -24px #000;
  opacity:0;transform:translateY(14px);transition:opacity .6s ease,transform .6s ease;
}
.player.is-on{opacity:1;transform:none}
.player__btn{
  width:42px;height:42px;flex:0 0 42px;border-radius:50%;border:0;cursor:pointer;
  display:grid;place-items:center;color:#2a0f1b;
  background:linear-gradient(160deg,#f0d9a6,#c9a35a);
}
.player__btn svg{width:17px;height:17px}
.player__mid{flex:1;min-width:0}
.player__title{display:block;font-size:12.5px;font-weight:800;color:#fdf7ec;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.player__bar{margin-top:7px;height:3px;border-radius:2px;background:rgba(247,239,226,.18);overflow:hidden}
.player__bar i{display:block;height:100%;width:0;background:var(--gold);transition:width .25s linear}
.player__time{direction:ltr;unicode-bidi:isolate;font-size:10.5px;color:rgba(247,239,226,.5);letter-spacing:.04em}

.spin{display:inline-block;width:15px;height:15px;border:2px solid rgba(247,239,226,.25);border-top-color:var(--gold);border-radius:50%;animation:sp .8s linear infinite;vertical-align:-2px}
@keyframes sp{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){*{animation-duration:.001s!important;transition-duration:.001s!important}}
`;

const PAGE_JS = `
(function(){
  var SEALED = __SEALED__;
  var DEMO_PW = __DEMOPW__;

  function b64ToBytes(s){
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i=0;i<bin.length;i++) out[i]=bin.charCodeAt(i);
    return out;
  }
  function norm(s){ return (s||'').trim().toLowerCase().replace(/[\\u0660-\\u0669]/g,function(d){return String.fromCharCode(d.charCodeAt(0)-0x0660+48)}); }

  function openWith(pw){
    return crypto.subtle.importKey('raw', new TextEncoder().encode(norm(pw)), 'PBKDF2', false, ['deriveKey'])
      .then(function(base){
        return crypto.subtle.deriveKey(
          {name:'PBKDF2', salt:b64ToBytes(SEALED.salt), iterations:SEALED.iter, hash:'SHA-256'},
          base, {name:'AES-GCM', length:256}, false, ['decrypt']);
      })
      .then(function(key){
        return crypto.subtle.decrypt({name:'AES-GCM', iv:b64ToBytes(SEALED.iv)}, key, b64ToBytes(SEALED.ct));
      })
      .then(function(buf){ return JSON.parse(new TextDecoder().decode(buf)); });
  }

  var gate = document.getElementById('gate');
  var app = document.getElementById('app');
  var form = document.getElementById('gateform');
  var input = document.getElementById('pw');
  var go = document.getElementById('go');
  var err = document.getElementById('err');

  function mount(d){
    document.getElementById('headk').textContent = d.headKicker;
    document.getElementById('namea').textContent = d.names.a;
    document.getElementById('nameb').textContent = d.names.b;
    document.getElementById('date').textContent = d.date;
    document.getElementById('greet').textContent = d.letterGreet;
    var body = document.getElementById('lbody');
    d.letter.forEach(function(t){
      var p = document.createElement('p'); p.textContent = t; body.appendChild(p);
    });
    document.getElementById('sign').textContent = d.sign;

    var slides = document.getElementById('slides');
    var dots = document.getElementById('dots');
    d.photos.forEach(function(ph, i){
      var fig = document.createElement('figure');
      fig.className = 'slide' + (i===0 ? ' on' : '');
      var img = document.createElement('img');
      img.src = ph.src; img.alt = ph.cap; img.loading = i===0 ? 'eager' : 'lazy';
      var cap = document.createElement('figcaption'); cap.textContent = ph.cap;
      fig.appendChild(img); fig.appendChild(cap); slides.appendChild(fig);
      var dot = document.createElement('i'); if(i===0) dot.className='on'; dots.appendChild(dot);
    });

    var audio = document.getElementById('audio');
    audio.src = d.song;
    document.getElementById('ptitle').textContent = d.songTitle;

    gate.classList.add('is-gone');
    app.classList.add('is-on');
    document.getElementById('player').classList.add('is-on');
    document.body.style.overflow = 'auto';
    setTimeout(function(){ gate.style.display='none'; }, 800);
    startSlides();
    startAudio();
  }

  var idx = 0, timer = null;
  function startSlides(){
    var figs = document.querySelectorAll('.slide');
    var dts = document.querySelectorAll('.dots i');
    if (figs.length < 2) return;
    function show(n){
      idx = (n + figs.length) % figs.length;
      figs.forEach(function(f,i){ f.classList.toggle('on', i===idx); });
      dts.forEach(function(d,i){ d.classList.toggle('on', i===idx); });
    }
    timer = setInterval(function(){ show(idx+1); }, 4200);
    var box = document.getElementById('slides'), x0 = null;
    box.addEventListener('touchstart', function(e){ x0 = e.touches[0].clientX; }, {passive:true});
    box.addEventListener('touchend', function(e){
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { show(idx + (dx > 0 ? 1 : -1)); clearInterval(timer); timer = setInterval(function(){ show(idx+1); }, 4200); }
      x0 = null;
    }, {passive:true});
  }

  function startAudio(){
    var audio = document.getElementById('audio');
    var btn = document.getElementById('pbtn');
    var bar = document.getElementById('pbar');
    var time = document.getElementById('ptime');
    function fmt(s){
      if (!isFinite(s)) return '0:00';
      var m = Math.floor(s/60), r = Math.floor(s%60);
      return m + ':' + (r<10?'0':'') + r;
    }
    btn.addEventListener('click', function(){
      if (audio.paused) { audio.play().catch(function(){}); }
      else { audio.pause(); }
    });
    audio.addEventListener('play', function(){
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1.4"/><rect x="14" y="4.5" width="4" height="15" rx="1.4"/></svg>';
    });
    audio.addEventListener('pause', function(){
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6c0 .9 1 1.4 1.7.9l10-6.8a1.1 1.1 0 0 0 0-1.8l-10-6.8C9 4.8 8 5.3 8 5.2Z"/></svg>';
    });
    audio.addEventListener('timeupdate', function(){
      var d = audio.duration || 0;
      bar.style.width = (d ? (audio.currentTime/d*100) : 0) + '%';
      time.textContent = fmt(audio.currentTime) + ' / ' + fmt(d);
    });
    audio.addEventListener('loadedmetadata', function(){
      time.textContent = '0:00 / ' + fmt(audio.duration);
    });
  }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    err.textContent = '';
    go.disabled = true;
    go.innerHTML = 'بتفتح <span class="spin"></span>';
    var started = Date.now();
    openWith(input.value).then(function(d){
      var wait = Math.max(0, 550 - (Date.now() - started));
      setTimeout(function(){ mount(d); }, wait);
    }).catch(function(){
      go.disabled = false;
      go.textContent = 'افتحي';
      err.textContent = 'كلمة السر مش مظبوطة. جرّبي تاني.';
      input.select();
    });
  });

  if (DEMO_PW) {
    var hint = document.getElementById('demopw');
    if (hint) hint.textContent = DEMO_PW;
  }
})();
`;

const HTML = (sealedJson) => `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#2a0f1b">
<title>${cfg.names.a} &amp; ${cfg.names.b} — هدية مقفولة | سرّ</title>
<meta name="description" content="هدية على ملف واحد، مقفولة بكلمة سر. قالب من سرّ — نسخة تجريبية.">
<meta name="robots" content="noindex, nofollow">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%232a0f1b'/%3E%3Cpath d='M32 50s-16-9.8-19.8-19.2A11.3 11.3 0 0 1 32 19.7a11.3 11.3 0 0 1 19.8 11.1C48 40.2 32 50 32 50Z' fill='%23c9a35a'/%3E%3C/svg%3E">
<style>${fontsCss}
${CSS}</style>
</head>
<body>

<div class="gate" id="gate">
  <div class="gate__in">
    <div class="seal" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <rect x="4.5" y="10.5" width="15" height="9.5" rx="2.4"/>
        <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/>
        <circle cx="12" cy="15.2" r="1.35"/>
      </svg>
    </div>
    <p class="gate__k">${cfg.gateKicker}</p>
    <h1 class="gate__h">${cfg.gateTitle}</h1>
    <p class="gate__p">${cfg.gateLine}</p>
    <form class="gate__form" id="gateform" novalidate>
      <input id="pw" type="password" inputmode="numeric" autocomplete="off" placeholder="كلمة السر" aria-label="كلمة السر">
      <button id="go" type="submit">افتحي</button>
    </form>
    <p class="gate__err" id="err" role="alert"></p>
    <p class="gate__hint">نسخة تجريبية · كلمة السر: <b id="demopw"></b></p>
  </div>
</div>

<main class="app" id="app">
  <header class="head">
    <p class="head__k" id="headk"></p>
    <h1 class="head__names"><span id="namea"></span><i>&amp;</i><span id="nameb"></span></h1>
    <p class="head__date" id="date"></p>
  </header>

  <article class="letter">
    <p class="letter__greet" id="greet"></p>
    <div id="lbody"></div>
    <p class="letter__sign" id="sign"></p>
  </article>

  <section class="shots">
    <p class="shots__title">صورنا</p>
    <div class="slides" id="slides"></div>
    <div class="dots" id="dots"></div>
  </section>

  <section class="end">
    <p class="end__k">كل سنة وإنتي طيبة</p>
    <h2 class="end__h">وعقبال كل سنة</h2>
    <p class="end__p">دي كانت حتة صغيرة من كل اللي نفسي أقولهولك.</p>
    <p class="end__sign" id="endsign"></p>
  </section>

  <a class="wa" href="https://wa.me/${cfg.wa}?text=${encodeURIComponent(cfg.waText)}" target="_blank" rel="noopener">
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.74.46 3.44 1.32 4.94L2 22l5.36-1.4a9.8 9.8 0 0 0 4.68 1.2h.01c5.43 0 9.84-4.4 9.84-9.84S17.47 2 12.04 2Zm0 17.96a8.1 8.1 0 0 1-4.14-1.13l-.3-.18-3.08.8.83-3-.19-.31a8.1 8.1 0 0 1-1.24-4.3c0-4.5 3.66-8.16 8.16-8.16 2.18 0 4.22.85 5.76 2.39a8.1 8.1 0 0 1 2.39 5.77c0 4.5-3.66 8.12-8.19 8.12Zm4.5-6.09c-.25-.12-1.46-.72-1.68-.8-.23-.08-.39-.12-.55.13-.16.24-.63.8-.78.96-.14.16-.29.18-.53.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.42-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.24-.86.84-.86 2.04 0 1.2.88 2.36 1 2.52.12.16 1.72 2.63 4.16 3.69.58.25 1.03.4 1.39.51.58.19 1.11.16 1.53.1.46-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.16-.47-.29Z"/></svg>
    اعمل هدية زيها على واتساب
  </a>

  <p class="demo">${cfg.demoNote}</p>
</main>

<div class="player" id="player">
  <button class="player__btn" id="pbtn" type="button" aria-label="شغّل الأغنية">
    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6c0 .9 1 1.4 1.7.9l10-6.8a1.1 1.1 0 0 0 0-1.8l-10-6.8C9 4.8 8 5.3 8 5.2Z"/></svg>
  </button>
  <div class="player__mid">
    <span class="player__title" id="ptitle">أغنية الهدية</span>
    <div class="player__bar"><i id="pbar"></i></div>
  </div>
  <span class="player__time" id="ptime">0:00</span>
</div>
<audio id="audio" loop preload="none"></audio>

<script>
${PAGE_JS
  .replace('__SEALED__', sealedJson)
  .replace('__DEMOPW__', JSON.stringify(cfg.password))}
</script>
<script>document.getElementById('endsign').textContent = ${JSON.stringify(cfg.sign)};</script>
</body>
</html>
`;

const out = HTML(JSON.stringify(sealed));
fs.writeFileSync(path.join(ROOT, 'index.html'), out);
fs.writeFileSync(path.join(ROOT, 'gift.html'), out);
const kb = (n) => (n / 1024).toFixed(0) + ' KB';
console.log('index.html', kb(Buffer.byteLength(out)));
console.log('photos', photos.length, 'song', kb(Buffer.byteLength(payload.song) * 0.75));
