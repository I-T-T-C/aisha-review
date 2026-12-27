'use strict';
{
const $ = s => document.querySelector(s), app = $('#app');
const N = QUESTIONS.length, byId = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
const pick = a => a[Math.random() * a.length | 0];

// التقدم محفوظ على الجهاز نفسه: known / again لكل سؤال
const KEY = 'aisha-review-v1';
let S = { marks: {}, session: null, sound: true };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const known = list => list.filter(q => S.marks[q.id] === 'known').length;
const again = () => QUESTIONS.filter(q => S.marks[q.id] === 'again');
const ofLesson = i => QUESTIONS.filter(q => q.lesson === i);

const THINK = ['فكّري أولًا وقولي الإجابة بصوتك', 'جرّبي أن تتذكري قبل أن تفتحي', 'انظري إلى الصورة، ستساعدك', 'خذي وقتك، أنتِ تعرفينها'];
const YAY = ['أحسنتِ يا عائشة! إجابة بطلة.', 'ممتازة يا عائشة! استمري.', 'رائع يا عائشة، ذاكرتك قوية!', 'برافو يا عائشة! نجمة جديدة لكِ.', 'يا سلام عليكِ يا عائشة!', 'شاطرة يا عائشة، كل سؤال يقرّبك من القمة.', 'عائشة، أنتِ مستكشفة حقيقية!', 'فخورون بكِ يا عائشة!'];
const TRY = ['لا بأس يا عائشة، سنراجعها معًا مرة أخرى.', 'كل بطلة تتعلم بالتكرار يا عائشة. حفظتها لكِ في قائمة المراجعة.', 'قربتِ يا عائشة! اقرئي الإجابة مرة ثانية بصوتك.', 'شجاعة منكِ يا عائشة أن تقولي: أراجعها. ستعرفينها المرة القادمة.'];

const svgi = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  back: svgi('<path d="M9 5l7 7-7 7"/>'),
  on: svgi('<path d="M4 9v6h4l5 4V5L8 9ZM17 9q2 3 0 6"/>'),
  off: svgi('<path d="M4 9v6h4l5 4V5L8 9ZM17 9l5 6M22 9l-5 6"/>')
};
const bar = (n, all) => `<div class="bar"><i style="width:${all ? n / all * 100 : 0}%"></i></div>`;
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`;
const nQ = n => count(n, 'سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا');

/* الصوت */
let ac;
const beep = notes => {
  if (!S.sound) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    notes.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + i * .11;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.18, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .28);
      o.connect(g).connect(ac.destination); o.start(at); o.stop(at + .3);
    });
  } catch {}
};
const synth = window.speechSynthesis;
const voice = () => { try { return synth?.getVoices().find(v => /^ar/i.test(v.lang)); } catch {} };
const hush = () => { try { synth?.cancel(); } catch {} };
const speak = txt => {
  const v = voice(); if (!v) return;
  hush();
  const u = new SpeechSynthesisUtterance(txt.replace(/[–()]/g, '، ').replace(/\//g, ' أو '));
  u.voice = v; u.lang = v.lang; u.rate = .85; synth.speak(u);
};
const confetti = n => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = $('#confetti');
  box.innerHTML = Array.from({ length: n }, () => `<i style="left:${Math.random() * 100}%;background:${pick(['#ff5a4e', '#ffc42e', '#2aa3cc', '#57b95f', '#8d6bb8', '#fff'])};animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * .5}s"></i>`).join('');
  clearTimeout(confetti.t); confetti.t = setTimeout(() => box.innerHTML = '', 4300);
};

/* التنقل: كل شاشة لها عنوان حتى يعمل زر الرجوع في الهاتف */
const go = h => { if (location.hash === '#' + h) draw(); else location.hash = h; };
const start = (title, ids, back) => { S.session = { title, ids, i: 0, back, run: 0 }; save(); go('play'); };

function top(title, back, extra = '') {
  return `<header class="top"><div class="wrap"><div class="row"><button class="ic" data-go="${back}" aria-label="رجوع">${I.back}</button><b>${title}</b><button class="ic" id="sound" aria-label="صوت التشجيع" aria-pressed="${S.sound}">${S.sound ? I.on : I.off}</button></div>${extra}</div></header>`;
}

/* التثبيت والعمل دون إنترنت */
let install = null, installed = false;
const pwa = /^http/.test(location.protocol) && 'serviceWorker' in navigator && 'caches' in window && !!$('link[rel=manifest]');
const alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const steps = () => /FBAN|FBAV|Instagram|Messenger/.test(ua)
  ? ['افتحي قائمة هذه الصفحة واختاري «فتح في المتصفح».', 'ثم اضغطي زر التثبيت مرة أخرى.']
  : ios ? ['افتحي هذه الصفحة في متصفح Safari.', 'اضغطي زر المشاركة (مربع يخرج منه سهم لأعلى).', 'اختاري «إضافة إلى الشاشة الرئيسية» ثم «إضافة».', 'افتحي التطبيق من أيقونته مرة واحدة والإنترنت متصل، وبعدها يعمل دونه.']
  : /Android/.test(ua) ? ['افتحي قائمة المتصفح ⋮ من أعلى الشاشة.', 'اختاري «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».', 'اضغطي «تثبيت»، وستظهر الأيقونة بين التطبيقات.']
  : ['في Chrome أو Edge اضغطي أيقونة التثبيت في آخر شريط العنوان.', 'أو افتحي قائمة المتصفح واختاري «تثبيت مراجعة عائشة».'];
const regSW = () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
const wait = (pr, ms) => Promise.race([pr, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
let dl = { n: 0, state: 'idle' };
async function download() {
  dl = { n: 0, state: 'busy' }; paint();
  try {
    const c = await caches.open(CACHE);
    await Promise.all(FILES.map(f => grab(c, f).then(() => { dl.n++; paint(); })));
    await regSW(); await wait(navigator.serviceWorker.ready, 20000);
    dl.state = 'ready';
    navigator.storage?.persist?.().catch(() => {});
  } catch { dl.state = 'failed'; }
  paint();
}
function paint() {
  const box = $('#inst .state'); if (!box) return;
  const s = dl.state;
  box.innerHTML = installed ? `<div class="girl">${AISHA}</div><p><b>تم التثبيت يا عائشة!</b> ستجدين أيقونة «مراجعة عائشة» بين التطبيقات، وتعمل دون إنترنت.</p>`
    : `<p>${s === 'ready' ? '<b>اكتمل التنزيل.</b> الأسئلة والصور كلها محفوظة على هذا الجهاز وتعمل دون إنترنت.' : s === 'failed' ? '<b>انقطع الاتصال قبل اكتمال التنزيل.</b> تأكدي من الإنترنت ثم حاولي مرة أخرى.' : `يتم تنزيل التطبيق كاملًا: ${dl.n} من ${FILES.length}`}</p>${bar(dl.n, FILES.length)}`
    + (s === 'failed' ? '<button class="btn go" id="redo">حاولي مرة أخرى</button>' : '')
    + (s === 'ready' ? install ? '<button class="btn go" id="doinstall">ثبّتي الأيقونة على الجهاز</button>' : `<p>لإضافة الأيقونة إلى الجهاز:</p><ol>${steps().map(x => `<li>${x}</li>`).join('')}</ol>` : '');
}
const openInstall = () => { $('#inst')?.showModal(); if (dl.state !== 'busy') download(); };

function home() {
  const k = known(QUESTIONS), bad = again(), s = S.session;
  const more = s && s.i < s.ids.length;
  const say = k === N ? 'أتممتِ كل الأسئلة يا عائشة! أنتِ بطلة الدراسات.' : k ? `أهلًا بعودتك يا عائشة! أتقنتِ ${k} من ${N}.` : `أهلًا يا عائشة! ${nQ(N)} في انتظارك.`;
  app.innerHTML = `
  <header class="hero"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${BG.nile}${p('M20 118L74 48L128 118Z', '#f2b95c')}${p('M74 48L128 118H92Z', '#dd9e40')}${p('M104 118L140 72L176 118Z', '#f2b95c')}${p('M140 72L176 118H152Z', '#dd9e40')}${put('felucca', 262, 116, .62)}${put('reed', 364, 142, .9)}</svg>
    <div class="in"><h1>مراجعة عائشة</h1><p>الدراسات الاجتماعية، الصف الرابع الابتدائي، الفصل الدراسي الأول</p><div class="say">${say}</div><div class="girl">${AISHA}</div></div></header>
  <div class="wrap">
    <div class="acts">
      <button class="btn go" id="${more ? 'resume' : 'first'}">${more ? 'أكملي من حيث توقفتِ' : 'ابدئي الرحلة'}</button>
      <button class="btn" id="quick">10 أسئلة سريعة</button>
      ${bad.length ? `<button class="btn" id="bad">أسئلة أراجعها (${bad.length})</button>` : ''}
      ${pwa && !alone && !installed ? '<button class="btn" id="install">ثبّتي التطبيق (يعمل دون إنترنت)</button>' : ''}
    </div>
    <h2 class="sec">أربع محطات على النيل</h2>
    <div class="trip">${LESSONS.map((x, i) => { const all = ofLesson(i), n = known(all); return `<button class="stop ${n === all.length ? 'full' : ''}" data-go="lesson-${i + 1}"><span class="num">${i + 1}</span><div class="pic">${scene(x.cover[0], x.cover[1], x.cover[2].split(','))}</div><div class="txt"><h3>${x.title}</h3><small>أتقنتِ ${n} من ${all.length}</small>${bar(n, all.length)}</div></button>`; }).join('')}</div>
    <footer><span>الأسئلة والإجابات من مراجعة «المتميز»، أ. إسلام عطية</span>${k || bad.length ? '<button class="link" id="reset">ابدئي من جديد</button>' : ''}</footer>
  </div>
  <dialog id="ask"><h2>نبدأ من جديد؟</h2><p>ستُمسح النجوم وقائمة المراجعة من هذا الجهاز.</p><div><button class="btn go" id="wipe">نعم، امسحي وابدئي</button><button class="btn" id="keep">لا، أبقي نجومي</button></div></dialog>
  <dialog id="inst" aria-labelledby="insth"><h2 id="insth">تثبيت مراجعة عائشة</h2><div class="state" aria-live="polite"></div><button class="link" id="shut">إغلاق</button></dialog>`;
}

function lesson(i) {
  const x = LESSONS[i], all = ofLesson(i), bad = all.filter(q => S.marks[q.id] === 'again');
  app.innerHTML = top(`الدرس ${['الأول', 'الثاني', 'الثالث', 'الرابع'][i]}`, 'home') + `<div class="wrap">
    <div class="cover-pic">${scene(x.cover[0], x.cover[1], x.cover[2].split(','))}</div>
    <h2 class="sec">${x.title}</h2><p>أتقنتِ ${known(all)} من ${all.length}</p>${bar(known(all), all.length)}
    <div class="acts"><button class="btn go" data-start="all">كل أسئلة الدرس (${all.length})</button>${bad.length ? `<button class="btn" data-start="bad">أسئلة أراجعها (${bad.length})</button>` : ''}</div>
    <h2 class="sec">أو اختاري نوع السؤال</h2>
    <div class="kinds">${Object.keys(x.parts).map(t => { const l = all.filter(q => q.type === t), n = known(l); return `<button class="kind" data-start="${t}"><b>${TYPES[t].name}</b><small>${nQ(l.length)}، أتقنتِ ${n}</small>${bar(n, l.length)}</button>`; }).join('')}</div></div>`;
  app.querySelectorAll('[data-start]').forEach(b => b.onclick = () => {
    const t = b.dataset.start, l = t === 'all' ? all : t === 'bad' ? bad : all.filter(q => q.type === t);
    start(t === 'all' ? x.title : t === 'bad' ? 'أسئلة أراجعها' : TYPES[t].name, l.map(q => q.id), `lesson-${i + 1}`);
  });
}

function play() {
  const s = S.session; if (!s) return go('home');
  if (s.i >= s.ids.length) return go('done');
  const q = byId[s.ids[s.i]], n = s.ids.length;
  hush();
  app.innerHTML = top(s.title, s.back, `<div class="sail"><i style="width:${(s.i + 1) / n * 100}%"></i></div><span>سؤال ${s.i + 1} من ${n}</span>`) + `<div class="wrap">
    <article class="card"><div class="pic">${scene(q.bg, q.type, q.items)}</div><div class="body">
      <div><p class="lead">${TYPES[q.type].lead}</p><h2 class="q" id="q" tabindex="-1">${q.q}</h2></div>
      ${voice() ? `<button class="hear" id="hear">${I.on} اسمعي السؤال</button>` : ''}
      <button class="open" id="open" aria-expanded="false">اضغطي هنا لتظهر الإجابة<small>${pick(THINK)}</small></button>
      <div id="ans" hidden><div class="ans"><h3>الإجابة <button class="link" id="hide">إخفاء الإجابة</button></h3><ul>${q.a.map(a => `<li>${a}</li>`).join('')}</ul></div></div>
      <div class="rate" id="rate" hidden><button class="btn yes" id="yes">عرفتها!</button><button class="btn" id="no">أراجعها مرة أخرى</button></div>
      <div id="cheer" aria-live="polite"></div>
    </div></article>
    <nav class="nav" aria-label="التنقل بين الأسئلة"><button class="btn" id="prev" ${s.i ? '' : 'disabled'}>السابق</button><button class="btn" id="next">${s.i === n - 1 ? 'إنهاء' : 'التالي'}</button></nav></div>`;

  let shown = false, rated = false;
  const show = v => {
    shown = v; $('#open').hidden = v; $('#ans').hidden = !v; $('#rate').hidden = !v || rated;
    if (v) { beep([520, 660]); $('#hide').focus({ preventScroll: true }); $('.nav').scrollIntoView({ block: 'nearest' }); } else { hush(); $('#open').focus({ preventScroll: true }); }
  };
  const rate = ok => {
    if (rated) return; rated = true;
    S.marks[q.id] = ok ? 'known' : 'again'; s.run = ok ? s.run + 1 : 0; save();
    const streak = ok && s.run % 5 === 0;
    beep(ok ? (streak ? [523, 659, 784, 1047] : [660, 880]) : [440, 494]);
    if (streak) confetti(70);
    $('#rate').hidden = true;
    $('#cheer').innerHTML = `<div class="cheer"><div class="face">${AISHA}</div><p>${streak ? `${s.run} إجابات متتالية يا عائشة! أنتِ مدهشة.` : pick(ok ? YAY : TRY)}</p></div>`;
    $('#next').classList.add('go'); $('#next').focus({ preventScroll: true });
    $('.nav').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  $('#open').onclick = () => show(true);
  $('#hide').onclick = () => show(false);
  $('#yes').onclick = () => rate(true);
  $('#no').onclick = () => rate(false);
  if ($('#hear')) $('#hear').onclick = () => speak(`${TYPES[q.type].lead} ${q.q}${shown ? '. الإجابة: ' + q.a.join(' ') : ''}`);
  const move = d => { if (s.i + d < 0) return; s.i += d; save(); s.i >= n ? go('done') : (play(), scrollTo(0, 0), $('#q').focus({ preventScroll: true })); };
  $('#prev').onclick = () => move(-1);
  $('#next').onclick = () => move(1);
  play.move = move;
}

function done() {
  const s = S.session; if (!s) return go('home');
  const l = s.ids.map(i => byId[i]), k = known(l), bad = l.filter(q => S.marks[q.id] === 'again'), part = k / l.length, st = part === 1 ? 3 : part >= .6 ? 2 : 1;
  app.innerHTML = `<div class="wrap"><section class="cert"><div class="girl">${AISHA}</div><h1>${part === 1 ? 'شهادة تفوّق' : 'شهادة اجتهاد'}</h1><p>تُمنح للبطلة</p><div class="name">عائشة</div>
    <div class="stars" role="img" aria-label="${count(st, 'نجمة واحدة', 'نجمتان', 'نجوم', 'نجمة')}">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24"><path d="M12 1.500l3.200 6.700 7.300 1-5.300 5.100 1.300 7.300L12 18l-6.500 3.600 1.300-7.300L1.500 9.200l7.300-1Z" fill="${i <= st ? '#ffc42e' : '#dfe7ec'}"/></svg>`).join('')}</div>
    <p>أتقنتِ ${k} من ${l.length} في «${s.title}».</p>
    <p>${part === 1 ? 'إجاباتك كاملة يا عائشة! نحن فخورون بكِ جدًا.' : bad.length ? 'مجهود رائع يا عائشة! راجعي الباقي وستكتمل نجومك.' : 'مجهود رائع يا عائشة! أجيبي عن الأسئلة التي تخطيتها وستكتمل نجومك.'}</p></section>
    <div class="acts">${bad.length ? `<button class="btn go" id="fix">راجعي الأسئلة الصعبة (${bad.length})</button>` : ''}<button class="btn" data-go="${s.back}">${s.back === 'home' ? 'الصفحة الرئيسية' : 'العودة إلى الدرس'}</button>${s.back === 'home' ? '' : '<button class="btn" data-go="home">الصفحة الرئيسية</button>'}</div></div>`;
  if (bad.length) $('#fix').onclick = () => start('أسئلة أراجعها', bad.map(q => q.id), s.back);
  beep([523, 659, 784, 1047]); confetti(part === 1 ? 160 : 80);
}

function draw() {
  hush(); play.move = null;
  const h = location.hash.slice(1), m = h.match(/^lesson-([1-4])$/);
  m ? lesson(m[1] - 1) : h === 'play' ? play() : h === 'done' ? done() : home();
  if (h === 'install' && pwa && !alone) openInstall();
  scrollTo(0, 0);
}

app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) return go(b.dataset.go);
  const act = {
    sound() { S.sound = !S.sound; save(); b.innerHTML = S.sound ? I.on : I.off; b.setAttribute('aria-pressed', S.sound); if (!S.sound) hush(); beep([660]); },
    resume() { go('play'); },
    first() { start(LESSONS[0].title, ofLesson(0).map(q => q.id), 'lesson-1'); },
    quick() {
      const mix = l => l.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      start('10 أسئلة سريعة', [...mix(QUESTIONS.filter(q => S.marks[q.id] !== 'known')), ...mix(QUESTIONS.filter(q => S.marks[q.id] === 'known'))].slice(0, 10).map(q => q.id), 'home');
    },
    bad() { start('أسئلة أراجعها', again().map(q => q.id), 'home'); },
    reset() { $('#ask').showModal(); },
    keep() { $('#ask').close(); },
    wipe() { $('#ask').close(); S.marks = {}; S.session = null; save(); home(); scrollTo(0, 0); },
    install: openInstall,
    redo: download,
    shut() { $('#inst').close(); if (installed) home(); },
    async doinstall() {
      const e = install; install = null; b.disabled = true;
      try { e.prompt(); if ((await e.userChoice).outcome === 'accepted') installed = true; } catch {}
      paint();
    }
  }[b.id];
  act?.();
});
addEventListener('hashchange', draw);
addEventListener('keydown', e => { if (play.move && !e.target.closest('dialog')) { if (e.key === 'ArrowLeft') play.move(1); if (e.key === 'ArrowRight') play.move(-1); } });
let tx = 0, ty = 0;
app.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
app.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (play.move && Math.abs(dx) > 70 && Math.abs(dy) < 50) play.move(dx > 0 ? 1 : -1); }, { passive: true });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; paint(); });
addEventListener('appinstalled', () => { installed = true; install = null; paint(); });
try { synth?.getVoices(); } catch {}
draw();
if (pwa) {
  const reg = n => regSW().catch(() => n < 6 && setTimeout(reg, n * 3000, n + 1));
  reg(1);
}
}
