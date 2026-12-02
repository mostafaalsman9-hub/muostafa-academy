// أكاديمية مصطفى — نواة التطبيق: التنقل، العرض، نظام التقدم
import { TRACKS, LEVELS, APPTAG } from './content/index.js';

const app = document.getElementById('app');
const LS = 'academy.v1';

/* ---------- الحالة ---------- */
function load() {
  try { return JSON.parse(localStorage.getItem(LS)) || fresh(); } catch (e) { return fresh(); }
}
function fresh() { return { xp: 0, done: {}, quiz: {}, last: null, xpLog: {} }; }
let S = load();
function save() { localStorage.setItem(LS, JSON.stringify(S)); }

const lkey = (t, l) => t + ':' + l;
function findLesson(trackId, idx) {
  const t = TRACKS.find(x => x.id === trackId);
  if (!t) return {};
  return { t, l: t.lessons[idx], idx };
}
function levelFor(xp) {
  let cur = LEVELS[0], next = null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i][0]) cur = LEVELS[i];
    else { next = LEVELS[i]; break; }
  }
  return { name: cur[1], base: cur[0], next };
}
function trackProg(t) {
  const done = t.lessons.filter(l => S.done[lkey(t.id, l.id)]).length;
  return { done, total: t.lessons.length, pct: Math.round(done / t.lessons.length * 100) };
}
function addXP(k, n) {
  if (S.xpLog[k]) return false;
  S.xpLog[k] = 1; S.xp += n; save(); return true;
}

/* ---------- أدوات عرض ---------- */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inl = s => esc(s).replace(/`([^`]+)`/g, '<code class="inl">$1</code>');
function toast(msg) {
  const d = document.createElement('div');
  d.className = 'toast'; d.innerHTML = inl(msg);
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2600);
}
const TRYLANG = { python: 'py', py: 'py', javascript: 'js', js: 'js', html: 'html', css: 'html' };
window.__tryCode = (btn, lang) => {
  const pre = btn.closest('.codewrap').querySelector('pre');
  const code = pre ? pre.innerText : '';
  sessionStorage.setItem('academy.try', JSON.stringify({ lang: TRYLANG[lang] || 'js', code }));
  location.hash = '#/editor';
};
window.__copyCode = btn => {
  const pre = btn.closest('.codewrap').querySelector('pre');
  const txt = pre ? pre.innerText : '';
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(
    () => toast('اتنسخ الكود'),
    () => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('اتنسخ الكود'); } catch (e) {} ta.remove(); }
  );
};

/* ---------- تلوين الكود ---------- */
const KW = {
  python: 'and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|False|try|while|with|yield|print|len|range|str|int|float|list|dict|set|tuple|type|sum|min|max|abs|round|sorted|open|input|self|super|isinstance|enumerate|zip',
  js: 'async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|finally|for|function|if|import|in|instanceof|let|new|of|return|static|switch|this|throw|try|typeof|var|void|while|yield|true|false|null|undefined|console|document|window|JSON|Math|Promise|fetch',
  bash: 'sudo|cd|ls|chmod|chown|ps|kill|df|free|top|echo|grep|cat|systemctl|journalctl|docker|git|pip|apt|curl|wget|ssh|scp|rsync|tar|mkdir|rm|cp|mv|source|export|if|then|fi|for|do|done',
  sql: 'SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|INDEX|ON|JOIN|LEFT|RIGHT|INNER|GROUP|BY|ORDER|LIMIT|BEGIN|COMMIT|ROLLBACK|PRIMARY|KEY|DEFAULT|NOT|NULL|AND|OR|AS|DESC|ASC|INTEGER|TEXT|select|from|where|insert|update|delete|create|table|group|order|limit|begin|commit|rollback',
};
KW.py = KW.python; KW.javascript = KW.js; KW.shell = KW.bash; KW.dockerfile = 'FROM|WORKDIR|COPY|RUN|CMD|EXPOSE|ENV|ENTRYPOINT|VOLUME|ARG';
KW.nginx = 'server|listen|location|proxy_pass|proxy_set_header|root|server_name|return|ssl_certificate';
KW.yaml = 'services|image|ports|volumes|environment|depends_on|build|name|on|push|branches|jobs|steps|run|uses|with';
function highlight(lang, text) {
  const kw = KW[lang];
  const comRe = { python: '(#.*)', py: '(#.*)', bash: '(#.*)', yaml: '(#.*)', dockerfile: '(#.*)', js: '(\\/\\/.*)', javascript: '(\\/\\/.*)', sql: '(--.*)', nginx: '(#.*)' }[lang];
  if (lang === 'html') {
    return esc(text)
      .replace(/(&lt;\/?)([a-zA-Z][a-zA-Z0-9-]*)/g, '$1<span class="tok-k">$2</span>')
      .replace(/([a-zA-Z-]+)=(&quot;.*?&quot;)/g, '<span class="tok-n">$1</span>=<span class="tok-s">$2</span>');
  }
  if (lang === 'css') {
    return esc(text)
      .replace(/([a-zA-Z-]+)(\s*:)/g, '<span class="tok-k">$1</span>$2')
      .replace(/([.#][a-zA-Z][a-zA-Z0-9_-]*)/g, '<span class="tok-n">$1</span>');
  }
  const parts = [];
  if (comRe) parts.push(comRe);
  parts.push('(\'[^\'\\n]*(?:\\\\.[^\'\\n]*)*\'|"[^"\\n]*(?:\\\\.[^"\\n]*)*"|\\`[^\\`]*\\`)');
  parts.push('(\\b\\d+(?:\\.\\d+)?\\b)');
  if (kw) parts.push('\\b(' + kw + ')\\b');
  const re = new RegExp(parts.join('|'), 'g');
  return esc(text).replace(re, (m, c, s, n, k) => {
    if (c) return '<span class="tok-c">' + c + '</span>';
    if (s) return '<span class="tok-s">' + s + '</span>';
    if (n) return '<span class="tok-n">' + n + '</span>';
    if (k) return '<span class="tok-k">' + k + '</span>';
    return m;
  });
}
function codeBlock(c) {
  const lang = c.lang || '';
  const canTry = ['python', 'py', 'javascript', 'js', 'html'].includes(lang);
  return '<div class="codewrap"><div class="acts">' +
    '<span class="clang">' + esc(lang) + '</span>' +
    '<button onclick="__copyCode(this)">نسخ</button>' +
    (canTry ? '<button class="try" onclick="__tryCode(this,\'' + lang + '\')">جرّب في المحرر ◀</button>' : '') +
    '</div><pre class="code"><code>' + highlight(lang, c.text) + '</code></pre></div>';
}
function slideHTML(s) {
  let h = '';
  if (s.h) h += '<h3>' + inl(s.h) + '</h3>';
  if (s.p) h += s.p.split('\n\n').map(x => '<p>' + inl(x) + '</p>').join('');
  if (s.list) h += '<ul>' + s.list.map(x => '<li>' + inl(x) + '</li>').join('') + '</ul>';
  if (s.code) h += codeBlock(s.code);
  if (s.code2) h += codeBlock(s.code2);
  if (s.table) h += '<table class="tb"><tr>' + s.table.head.map(x => '<th>' + inl(x) + '</th>').join('') + '</tr>' +
    s.table.rows.map(r => '<tr>' + r.map(x => '<td>' + inl(x) + '</td>').join('') + '</tr>').join('') + '</table>';
  if (s.steps) h += '<div class="steps">' + s.steps.map((x, i) =>
    '<div class="step"><span class="snum">' + (i + 1) + '</span><span>' + inl(x) + '</span></div>' +
    (i < s.steps.length - 1 ? '<div class="sarrow">↓</div>' : '')).join('') + '</div>';
  if (s.diagram) h += '<div class="diagram" dir="ltr">' + s.diagram + '</div>';
  if (s.tip) h += '<div class="callout tip">💡 ' + inl(s.tip) + '</div>';
  if (s.warn) h += '<div class="callout warn">⚠️ ' + inl(s.warn) + '</div>';
  return h;
}

/* ---------- التنقل السفلي ---------- */
function nav(cur) {
  const items = [
    ['#/', '🏠', 'المسارات'],
    ['#/editor', '🧪', 'المحرر'],
    ['#/search', '🔎', 'بحث'],
    ['#/ai', '🤖', 'المساعد'],
    ['#/me', '🏆', 'تقدمي'],
  ];
  return '<div class="bnav">' + items.map(i =>
    '<a href="' + i[0] + '" class="' + (cur === i[0] ? 'on' : '') + '"><span class="i">' + i[1] + '</span>' + i[2] + '</a>').join('') + '</div>';
}

/* ---------- الصفحات ---------- */
function renderHome() {
  const lv = levelFor(S.xp);
  let h = '<div class="top"><div class="brand">أكاديمية <b>مصطفى</b> 🎓</div>' +
    '<div class="lvl"><b>' + S.xp + ' XP</b><span>' + lv.name + '</span></div></div>';
  if (lv.next) {
    const pct = Math.min(100, Math.round((S.xp - lv.base) / (lv.next[0] - lv.base) * 100));
    h += '<div class="bar xpbar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="small mut" style="margin-bottom:4px">' + (lv.next[0] - S.xp) + ' نقطة للمستوى «' + lv.next[1] + '»</div>';
  }
  if (S.last) {
    const { t, l, idx } = findLesson(S.last.t, S.last.i);
    if (l) h += '<a class="card cont" style="display:block;text-decoration:none;color:inherit" href="#/lesson/' + t.id + '/' + idx + '/0">' +
      '<div class="small mut">أكمل من حيث توقفت</div><div style="font-weight:700">' + esc(t.title) + ' — ' + esc(l.title) + '</div></a>';
  }
  h += '<h2>المسارات التعليمية</h2>';
  for (const t of TRACKS) {
    const p = trackProg(t);
    h += '<a class="card trk" style="text-decoration:none;color:inherit" href="#/track/' + t.id + '">' +
      '<div class="ic" style="border:1px solid ' + t.color + '44">' + t.icon + '</div>' +
      '<div class="inf"><div class="t">' + esc(t.title) + '</div><div class="d">' + esc(t.desc) + '</div>' +
      '<div class="bar"><i style="width:' + p.pct + '%"></i></div>' +
      '<div class="meta">' + p.done + ' / ' + p.total + ' درس' + (p.pct === 100 ? ' — مكتمل ✅' : '') + '</div></div></a>';
  }
  h += '<div class="card small mut" style="margin-top:16px">💡 كل درس فيه شرائح شرح + أمثلة كود تقدر تجربها في المحرر المدمج + اختبار قصير. ' + APPTAG + '</div>';
  app.innerHTML = h + nav('#/');
}

function renderTrack(id) {
  const t = TRACKS.find(x => x.id === id);
  if (!t) { location.hash = '#/'; return; }
  const p = trackProg(t);
  let h = '<div class="top"><div class="brand">' + t.icon + ' ' + esc(t.title) + '</div>' +
    '<a class="lvl" href="#/" style="text-decoration:none">‹ الكل</a></div>';
  h += '<p class="mut small">' + esc(t.desc) + '</p>' +
    '<div class="bar"><i style="width:' + p.pct + '%"></i></div>' +
    '<div class="small mut" style="margin-top:4px">' + p.done + ' من ' + p.total + ' درس (' + p.pct + '%)</div>';
  h += '<div class="card" style="padding:4px 14px">';
  t.lessons.forEach((l, i) => {
    const done = S.done[lkey(t.id, l.id)];
    h += '<a class="lsn" style="text-decoration:none;color:inherit" href="#/lesson/' + t.id + '/' + i + '/0">' +
      '<div class="num ' + (done ? 'done' : '') + '">' + (done ? '✓' : (i + 1)) + '</div>' +
      '<div class="tt">' + esc(l.title) + '</div><div class="mm">' + l.mins + ' د</div></a>';
  });
  h += '</div>';
  app.innerHTML = h + nav('');
}

function renderLesson(trackId, idx, sidx) {
  const { t, l } = findLesson(trackId, idx);
  if (!t || !l) { location.hash = '#/'; return; }
  S.last = { t: trackId, i: idx }; save();
  const n = l.slides.length;
  if (sidx >= n) return renderQuiz(t, l, idx, 0, []);
  const s = l.slides[sidx];
  let h = '<div class="shead"><div class="tt">' + esc(l.title) + '</div>' +
    '<div class="cnt">شريحة ' + (sidx + 1) + ' / ' + n + '</div></div>';
  h += '<div class="dots">' + l.slides.map((_, i) =>
    '<i class="' + (i === sidx ? 'on' : i < sidx ? 'seen' : '') + '"></i>').join('') + '<i>📝</i></div>';
  h += '<div class="slide">' + slideHTML(s) + '</div>';
  h += '<div class="snav">';
  if (sidx > 0) h += '<button class="btn ghost" onclick="location.hash=\'#/lesson/' + trackId + '/' + idx + '/' + (sidx - 1) + '\'">‹ السابق</button>';
  h += '<button class="btn" onclick="location.hash=\'#/lesson/' + trackId + '/' + idx + '/' + (sidx + 1) + '\'">' +
    (sidx === n - 1 ? 'ابدأ الاختبار 📝' : 'التالي ›') + '</button>';
  h += '</div>';
  app.innerHTML = h + nav('');
  window.scrollTo(0, 0);
}

/* ---------- الاختبار ---------- */
function renderQuiz(t, l, idx, qIdx, answers) {
  const key = lkey(t.id, l.id);
  const qs = l.quiz || [];
  if (!qs.length) { finishLesson(t, l, idx, 0, 0); return; }
  if (qIdx >= qs.length) {
    const score = answers.filter((a, i) => a === qs[i].a).length;
    const pass = score * 2 >= qs.length;
    const first = !S.done[key];
    if (pass) {
      S.done[key] = true;
      const old = S.quiz[key] || { score: -1 };
      S.quiz[key] = { score: Math.max(score, old.score), total: qs.length };
      if (first) { addXP('done:' + key, 20); addXP('quiz:' + key, score * 5); }
      save();
    }
    let h = '<div class="shead"><div class="tt">نتيجة الاختبار</div><div class="cnt">' + esc(l.title) + '</div></div>';
    h += '<div class="slide" style="min-height:0;text-align:center">';
    h += '<div class="score">' + score + ' <small>/ ' + qs.length + '</small></div>';
    h += pass
      ? '<p style="color:var(--acc2);font-weight:700">🎉 ممتاز! الدرس اتسجل مكتمل' + (first ? ' وكسبت ' + (20 + score * 5) + ' نقطة' : '') + '</p>'
      : '<p style="color:var(--gold)">محتاج نص الأسئلة صح على الأقل. راجع الشرائح وجرب تاني، أنت قادر 💪</p>';
    h += '</div><div class="snav">';
    h += '<button class="btn ghost" onclick="location.hash=\'#/lesson/' + t.id + '/' + idx + '/0\'">راجع الدرس</button>';
    if (!pass) h += '<button class="btn" onclick="location.hash=\'#/lesson/' + t.id + '/' + idx + '/' + l.slides.length + '\'">أعد الاختبار</button>';
    else if (idx + 1 < t.lessons.length) h += '<button class="btn good" onclick="location.hash=\'#/lesson/' + t.id + '/' + (idx + 1) + '/0\'">الدرس التالي ›</button>';
    else h += '<button class="btn good" onclick="location.hash=\'#/track/' + t.id + '\'">رجوع للمسار ✓</button>';
    h += '</div>';
    app.innerHTML = h + nav('');
    window.scrollTo(0, 0);
    return;
  }
  const q = qs[qIdx];
  let h = '<div class="shead"><div class="tt">اختبار: ' + esc(l.title) + '</div>' +
    '<div class="cnt">سؤال ' + (qIdx + 1) + ' / ' + qs.length + '</div></div>';
  h += '<div class="slide" style="min-height:0"><h3>' + inl(q.q) + '</h3><div id="qopts">';
  q.o.forEach((o, i) => {
    h += '<button class="qopt" data-i="' + i + '">' + inl(o) + '</button>';
  });
  h += '</div><div id="qwhy"></div></div>';
  app.innerHTML = h + nav('');
  document.querySelectorAll('.qopt').forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    document.querySelectorAll('.qopt').forEach(x => {
      x.disabled = true;
      if (+x.dataset.i === q.a) x.classList.add('ok');
      else if (x === b) x.classList.add('bad');
    });
    const why = document.getElementById('qwhy');
    why.innerHTML = '<div class="why">' + (i === q.a ? '✔ صحيح. ' : '✖ غير صحيح. ') + inl(q.why) +
      '</div><button class="btn block" id="qnext">' + (qIdx + 1 < qs.length ? 'السؤال التالي ›' : 'شوف النتيجة') + '</button>';
    answers[qIdx] = i;
    document.getElementById('qnext').onclick = () => renderQuiz(t, l, idx, qIdx + 1, answers);
  });
  window.scrollTo(0, 0);
}
function finishLesson(t, l, idx) { // درس بدون اختبار (احتياطي)
  S.done[lkey(t.id, l.id)] = true; addXP('done:' + lkey(t.id, l.id), 20); save();
  location.hash = '#/track/' + t.id;
}

/* ---------- البحث ---------- */
function renderSearch() {
  let h = '<div class="top"><div class="brand">🔎 بحث في الدروس</div></div>';
  h += '<input class="sinput" id="sq" placeholder="اكتب: حلقات، numpy، سيرفر، بوت…">';
  h += '<div id="sres"></div>';
  app.innerHTML = h + nav('#/search');
  const inp = document.getElementById('sq');
  const res = document.getElementById('sres');
  const run = () => {
    const q = inp.value.trim();
    if (q.length < 2) { res.innerHTML = '<div class="empty">اكتب حرفين على الأقل</div>'; return; }
    let out = '';
    for (const t of TRACKS) t.lessons.forEach((l, i) => {
      const hay = (t.title + ' ' + l.title + ' ' + (l.kw || '')).toLowerCase();
      if (hay.includes(q.toLowerCase())) {
        const done = S.done[lkey(t.id, l.id)];
        out += '<a class="sres" href="#/lesson/' + t.id + '/' + i + '/0">' +
          '<div class="tt">' + (done ? '✅ ' : '') + esc(l.title) + '</div>' +
          '<div class="pp">' + t.icon + ' ' + esc(t.title) + ' — درس ' + (i + 1) + '</div></a>';
      }
    });
    res.innerHTML = out || '<div class="empty">لا نتائج لـ «' + esc(q) + '»</div>';
  };
  inp.oninput = run;
  inp.focus();
  run();
}

/* ---------- الاعتمادات والتراخيص ---------- */
function renderCredits() {
  const libs = [
    ['Pyodide (بايثون على WebAssembly)', '314.0.8', 'MPL-2.0', 'محرك بايثون المدمج الذي يشغّل الكود في المحرر بدون إنترنت'],
    ['CPython', '3.13', 'PSF-2.0', 'لغة بايثون نفسها داخل Pyodide'],
    ['NumPy', '2.4.6', 'BSD-3-Clause', 'المصفوفات والحوسبة العددية'],
    ['pandas', '3.0.2', 'BSD-3-Clause', 'تحليل البيانات والجداول'],
    ['Matplotlib', '3.10.8', 'PSF-based', 'الرسوم البيانية'],
    ['Pillow', '11.x', 'MIT-CMU', 'معالجة الصور'],
    ['esbuild', 'latest', 'MIT', 'تجميع واجهة التطبيق عند البناء'],
    ['Android SDK / AOSP', '34', 'Apache-2.0', 'قشرة التطبيق الأصلية'],
  ];
  let h = '<div class="top"><div class="brand">⚖ الاعتمادات والتراخيص</div></div>';
  h += '<div class="card"><b>المحتوى التعليمي</b><div class="small mut" style="margin-top:4px">كل الدروس والتمارين والاختبارات والرسوم التوضيحية في هذا التطبيق كُتبت خصيصا له بأسلوب أصلي، مستندة إلى مفاهيم عامة ومصادر مفتوحة (توثيق Python وMDN وغيرها) دون نسخ أي نص محمي بحقوق نشر.</div></div>';
  h += '<div class="card"><b>المكتبات مفتوحة المصدر المستخدمة</b><div class="small mut" style="margin-top:6px">شكرا لمجتمعات هذه المشاريع الرائعة:</div></div>';
  for (const [name, ver, lic, role] of libs) {
    h += '<div class="card" style="padding:12px 14px"><div class="mrow"><span><b>' + esc(name) + '</b> <span class="mut small">' + esc(ver) + '</span></span><span class="small" style="color:var(--acc2)">' + esc(lic) + '</span></div><div class="small mut">' + esc(role) + '</div></div>';
  }
  h += '<div class="card small mut">نصوص التراخيص الكاملة متاحة في المواقع الرسمية لكل مشروع. تراخيص BSD وMIT وApache وPSF تسمح بالاستخدام والتوزيع مع الإشارة، وMPL-2.0 تسمح بالدمج مع بقاء ملفات المكتبة نفسها تحت رخصتها — وهو ما يلتزم به هذا التطبيق إذ يستخدم Pyodide كما هو دون تعديل.</div>';
  h += '<button class="btn ghost block" onclick="location.hash=\'#/me\'">‹ رجوع</button>';
  app.innerHTML = h + nav('#/me');
}

/* ---------- تقدمي ---------- */
function renderMe() {
  const lv = levelFor(S.xp);
  let totalD = 0, totalL = 0;
  let h = '<div class="top"><div class="brand">🏆 تقدمي</div></div>';
  h += '<div class="card hero"><div class="xp">' + S.xp + '</div><div class="mut">نقطة خبرة — المستوى: <b style="color:var(--gold)">' + lv.name + '</b></div>';
  if (lv.next) {
    const pct = Math.min(100, Math.round((S.xp - lv.base) / (lv.next[0] - lv.base) * 100));
    h += '<div class="bar" style="max-width:320px;margin:10px auto 0"><i style="width:' + pct + '%"></i></div>' +
      '<div class="small mut" style="margin-top:4px">' + (lv.next[0] - S.xp) + ' نقطة لمستوى «' + lv.next[1] + '»</div>';
  } else h += '<div class="small mut">وصلت لأعلى مستوى 🏅</div>';
  h += '</div>';
  for (const t of TRACKS) {
    const p = trackProg(t); totalD += p.done; totalL += p.total;
    h += '<a class="card" style="display:block;text-decoration:none;color:inherit" href="#/track/' + t.id + '">' +
      '<div class="mrow"><span>' + t.icon + ' ' + esc(t.title) + '</span><span>' + p.done + '/' + p.total + '</span></div>' +
      '<div class="bar"><i style="width:' + p.pct + '%"></i></div></a>';
  }
  const all = Math.round(totalD / totalL * 100);
  h += '<div class="card"><div class="mrow"><span>الإجمالي</span><span>' + all + '%</span></div>' +
    '<div class="bar"><i style="width:' + all + '%"></i></div></div>';
  h += '<button class="btn ghost block" id="exp">📄 تصدير ملخص تقدمي</button>';
  h += '<a class="btn ghost block" href="#/credits" style="display:block;text-align:center;text-decoration:none">⚖ الاعتمادات والتراخيص</a>';
  h += '<button class="btn ghost block" id="rst" style="border-color:var(--red);color:var(--red)">🗑 مسح كل التقدم</button>';
  h += '<div class="card small mut">أكاديمية مصطفى — تعلم البرمجة من الصفر حتى الروبوتات والذكاء الاصطناعي والسيرفرات والبوتات. كل المحتوى ومحرر بايثون بكل مكتباته يعمل بدون إنترنت.</div>';
  app.innerHTML = h + nav('#/me');
  document.getElementById('exp').onclick = () => {
    let txt = 'تقدمي في أكاديمية مصطفى\nالنقاط: ' + S.xp + ' — المستوى: ' + lv.name + '\nالإكمال الإجمالي: ' + all + '%\n\n';
    for (const t of TRACKS) { const p = trackProg(t); txt += t.title + ': ' + p.done + '/' + p.total + ' (' + p.pct + '%)\n'; }
    const b64 = btoa(unescape(encodeURIComponent(txt)));
    if (window.Android && Android.saveFile) {
      const r = Android.saveFile('academy-progress.txt', 'text/plain', b64);
      toast(r === 'ok' ? 'اتحفظ في Downloads ✅' : 'تعذر الحفظ: ' + r);
    } else {
      const a = document.createElement('a');
      a.href = 'data:text/plain;base64,' + b64; a.download = 'academy-progress.txt'; a.click();
    }
  };
  document.getElementById('rst').onclick = () => {
    if (confirm('متأكد؟ هيمسح كل النقاط والدروس المكتملة')) { S = fresh(); save(); renderMe(); toast('اتمسح التقدم'); }
  };
}

/* ---------- لوحة أخطاء ظاهرة (تشخيص على الجهاز) ---------- */
window.__errBanner = msg => {
  let b = document.getElementById('errb');
  if (!b) { b = document.createElement('div'); b.id = 'errb'; b.className = 'errb'; document.body.appendChild(b); }
  b.textContent = '⚠ ' + msg + '  (دوس هنا للإخفاء)';
  b.style.display = 'block';
  b.onclick = () => { b.style.display = 'none'; };
};
window.addEventListener('error', e => {
  window.__errBanner((e.message || 'خطأ غير معروف') + (e.filename ? ' — ' + String(e.filename).split('/').pop() + ':' + e.lineno : ''));
});
window.addEventListener('unhandledrejection', e => {
  window.__errBanner('خطأ في عملية: ' + String(e.reason && e.reason.message || e.reason));
});

/* ---------- الموجّه ---------- */
let editorCleanup = null;
async function route() {
  if (editorCleanup) { try { editorCleanup(); } catch (e) {} editorCleanup = null; }
  const h = location.hash || '#/';
  const parts = h.slice(2).split('/');
  if (h === '#/' || h === '#') return renderHome();
  if (parts[0] === 'track') return renderTrack(parts[1]);
  if (parts[0] === 'lesson') return renderLesson(parts[1], +parts[2], +(parts[3] || 0));
  if (parts[0] === 'search') return renderSearch();
  if (parts[0] === 'ai') {
    const m = await import('./assistant.js');
    m.renderAssistant(app, toast, { S, save });
    return;
  }
  if (parts[0] === 'me') return renderMe();
  if (parts[0] === 'credits') return renderCredits();
  if (parts[0] === 'editor') {
    app.innerHTML = '<div class="boot">بيجهز المحرر…</div>' + nav('#/editor');
    try {
      const m = await import('./editor.js');
      editorCleanup = m.renderEditor(app, toast) || null;
    } catch (e) {
      app.innerHTML = '<div class="card"><b>⚠ المحرر ما اتفتحش</b>' +
        '<div class="small mut" style="margin-top:8px;direction:ltr;text-align:left">' +
        String(e && e.message || e).replace(/</g, '&lt;') + '</div>' +
        '<div class="small mut" style="margin-top:8px">ابعت صورة الشاشة دي ومعاها إصدار أندرويد عندك وهنصلحها.</div></div>' + nav('#/editor');
    }
    return;
  }
  renderHome();
}
window.addEventListener('hashchange', route);

window.__back = () => {
  const h = location.hash || '#/';
  const parts = h.slice(2).split('/');
  if (parts[0] === 'lesson' && +(parts[3] || 0) > 0) {
    location.hash = '#/lesson/' + parts[1] + '/' + parts[2] + '/' + (+parts[3] - 1);
    return true;
  }
  if (h !== '#/' && h !== '#') { location.hash = '#/'; return true; }
  return false;
};

route();
