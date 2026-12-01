// المساعد الذكي: يعمل أوفلاين بالكامل (بحث في الدروس + خطط مذاكرة + اختبرني)
// واختياريا أونلاين بمفتاح المستخدم الخاص (يحفظ على الجهاز فقط)
import { TRACKS } from './content/index.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inl = s => esc(s).replace(/`([^`]+)`/g, '<code class="inl">$1</code>');

const PLAN_LS = 'academy.plan.v1';
const KEY_LS = 'academy.aikey.v1';

/* ---------- بناء فهرس المحتوى ---------- */
function slideText(s) {
  let t = (s.h || '') + ' ' + (s.p || '') + ' ' + (s.p2 || '') + ' ';
  if (s.list) t += s.list.join(' ') + ' ';
  if (s.tip) t += s.tip + ' ';
  if (s.warn) t += s.warn + ' ';
  if (s.table) t += s.table.head.join(' ') + ' ' + s.table.rows.map(r => r.join(' ')).join(' ') + ' ';
  if (s.code) t += (s.code.hint || '') + ' ';
  return t;
}
const CORPUS = [];
for (const t of TRACKS) t.lessons.forEach((l, li) => {
  CORPUS.push({ t, li, si: -1, title: l.title, text: l.title + ' ' + (l.kw || '') });
  l.slides.forEach((s, si) => CORPUS.push({ t, li, si, title: (s.h || l.title), text: slideText(s) }));
  l.quiz.forEach(q => CORPUS.push({ t, li, si: l.slides.length, title: l.title, text: q.q + ' ' + q.why }));
});

const STOP = ['ما', 'ماهي', 'ماذا', 'كيف', 'لماذا', 'ليه', 'لي', 'في', 'من', 'على', 'الى', 'إلي', 'عن', 'هو', 'هي', 'هذا', 'هذه', 'ذلك', 'التي', 'الذي', 'ايه', 'إيه', 'عاوز', 'عايز', 'يعني', 'لو', 'انا', 'أنا', 'انت', 'هل', 'او', 'أو', 'ثم', 'قد', 'كل', 'بعد', 'قبل', 'عند', 'مع', 'سؤال', 'اسئله', 'سؤالا', 'جدا', 'عندي', 'عندك', 'محتاج', 'ممكن', 'تمام', 'دلوقتي', 'حاجه', 'كده', 'ازاي', 'شويه', 'شوية', 'اللي', 'اللغه', 'the', 'is', 'a', 'an', 'of', 'to', 'in', 'and', 'or', 'how', 'why', 'what'];
function tokens(q) {
  return q.toLowerCase()
    .replace(/[ً-ْٰ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .split(/[^\w؀-ۿ]+/).filter(w => w.length > 1 && !STOP.includes(w))
    .map(w => w.replace(/^ال/, ''));
}
function norm(s) {
  return s.toLowerCase().replace(/[ً-ْٰ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
}
function search(q, n) {
  const tk = tokens(q);
  if (!tk.length) return [];
  const scored = [];
  for (const c of CORPUS) {
    const hay = norm(c.text), ttl = norm(c.title);
    let sc = 0;
    for (const w of tk) {
      if (ttl.includes(w)) sc += 4;
      let i = hay.indexOf(w);
      while (i !== -1) { sc += 1; i = hay.indexOf(w, i + w.length); }
    }
    if (sc >= 3) scored.push({ c, sc });
  }
  scored.sort((a, b) => b.sc - a.sc);
  return scored.slice(0, n || 3).map(x => x.c);
}
function excerpt(c, q) {
  const tk = tokens(q);
  const plain = c.text.replace(/\s+/g, ' ').trim();
  if (plain.length <= 230) return plain;
  let pos = 0;
  for (const w of tk) { const i = norm(plain).indexOf(w); if (i > 60) { pos = i - 50; break; } }
  return (pos > 0 ? '…' : '') + plain.slice(pos, pos + 230) + (pos + 230 < plain.length ? '…' : '');
}

/* ---------- خطة المذاكرة ---------- */
function loadPlan() { try { return JSON.parse(localStorage.getItem(PLAN_LS)); } catch (e) { return null; } }
function savePlan(p) { localStorage.setItem(PLAN_LS, JSON.stringify(p)); }
function buildPlan(trackId, daysPerWeek, minsPerDay, S) {
  const t = TRACKS.find(x => x.id === trackId);
  if (!t) return null;
  const rem = t.lessons.map((l, i) => ({ l, i })).filter(x => !S.done[t.id + ':' + x.l.id]);
  const days = [];
  let cur = { n: days.length + 1, items: [], mins: 0 };
  for (const { l, i } of rem) {
    if (cur.mins + l.mins > minsPerDay && cur.items.length) { days.push(cur); cur = { n: days.length + 1, items: [], mins: 0 }; }
    cur.items.push({ li: i, title: l.title, mins: l.mins });
    cur.mins += l.mins;
  }
  if (cur.items.length) days.push(cur);
  const p = { track: trackId, dpw: daysPerWeek, mpd: minsPerDay, days, created: Date.now() };
  savePlan(p);
  return p;
}

/* ---------- العرض ---------- */
export function renderAssistant(app, toast, ctx) {
  const { S, save } = ctx;
  const lkey = (t, l) => t + ':' + l;
  let history = []; // {role:'u'|'b', html}
  let quizState = null;

  const key = () => { try { return JSON.parse(localStorage.getItem(KEY_LS)) || {}; } catch (e) { return {}; } };

  let h = '<div class="top"><div class="brand">🤖 المساعد الذكي</div>' +
    '<button class="lvl" id="aiset" style="cursor:pointer;border:0;background:var(--card)">⚙ الإعدادات</button></div>';
  h += '<div class="card small mut">أشتغل <b>بدون إنترنت</b>: بجاوب من محتوى الدروس الـ 69، وبعمل خطط مذاكرة، وبختبرك. ولو عندك مفتاح API خاص بيك تقدر تشغل الوضع السحابي من الإعدادات (مفتاحك بيفضل على جهازك).</div>';
  h += '<div class="aichat" id="aichat"></div>';
  h += '<div class="aichips" id="aichips"></div>';
  h += '<div class="aibar"><input class="sinput" id="aiin" style="margin:0;flex:1" placeholder="اسأل عن أي درس أو اطلب خطة…">' +
    '<button class="btn" id="aisend">إرسال</button></div>';
  app.innerHTML = h;

  const chat = document.getElementById('aichat');
  const chips = document.getElementById('aichips');
  const inp = document.getElementById('aiin');

  function bubble(role, html) {
    history.push({ role, html });
    const d = document.createElement('div');
    d.className = 'aimsg ' + role;
    d.innerHTML = html;
    chat.appendChild(d);
    d.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }
  function setChips(list) {
    chips.innerHTML = list.map(c => '<button class="aichip" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('');
    chips.querySelectorAll('.aichip').forEach(b => b.onclick = () => handle(b.dataset.c));
  }
  function lessonLink(c) {
    const li = c.t.lessons[c.li];
    const slide = c.si >= 0 && c.si < c.t.lessons[c.li].slides.length ? c.si : 0;
    return '<a class="sres" style="margin-top:6px" href="#/lesson/' + c.t.id + '/' + c.li + '/' + slide + '">' +
      '<div class="tt">📖 ' + esc(li.title) + (c.si >= 0 && c.t.lessons[c.li].slides[c.si] && c.t.lessons[c.li].slides[c.si].h ? ' — ' + esc(c.t.lessons[c.li].slides[c.si].h) : '') + '</div>' +
      '<div class="pp">' + c.t.icon + ' ' + esc(c.t.title) + '</div></a>';
  }

  /* ----- الردود المحلية ----- */
  function replySearch(q) {
    const res = search(q, 3);
    if (!res.length) {
      bubble('b', 'مش لاقي إجابة دقيقة في الدروس عن «' + esc(q) + '». جرب صيغة تانية، أو ابحث في صفحة <a href="#/search" style="color:var(--acc2)">البحث</a>.' +
        (key().key ? '' : '<div class="small mut" style="margin-top:6px">💡 ولو شغلت الوضع السحابي من ⚙ الإعدادات هقدر أجاوب على أسئلة أوسع.</div>'));
      return;
    }
    let html = 'أقرب ما وجدت في الأكاديمية:<br><b>' + inl(res[0].title) + '</b><br>' + inl(excerpt(res[0], q)) + lessonLink(res[0]);
    if (res[1]) html += '<div class="small mut" style="margin-top:8px">شوف كمان:</div>' + lessonLink(res[1]);
    if (res[2]) html += lessonLink(res[2]);
    bubble('b', html);
  }

  function renderPlan(p) {
    const t = TRACKS.find(x => x.id === p.track);
    if (!t) { localStorage.removeItem(PLAN_LS); return showPlanBuilder(); }
    let done = 0, total = 0;
    let html = '<b>📅 خطتك: ' + esc(t.title) + '</b> — ' + p.dpw + ' أيام/أسبوع، ' + p.mpd + ' دقيقة/يوم<br>';
    for (const d of p.days) {
      const items = d.items.map(it => {
        total++;
        const isDone = S.done[t.id + ':' + t.lessons[it.li].id];
        if (isDone) done++;
        return (isDone ? '✅ ' : '⬜ ') + '<a href="#/lesson/' + t.id + '/' + it.li + '/0" style="color:inherit">' + esc(it.title) + '</a> <span class="mut">(' + it.mins + 'د)</span>';
      }).join('<br>');
      html += '<div class="planday"><b>اليوم ' + d.n + '</b> <span class="mut">(~' + d.mins + ' دقيقة)</span><br>' + items + '</div>';
    }
    html += '<div class="small mut">أنجزت ' + done + ' من ' + total + ' درسا في الخطة. العلامات بتتحدث تلقائيا لما تكمل الدروس.</div>';
    html += '<div style="margin-top:6px"><button class="aichip" data-c="__newplan">🔄 خطة جديدة</button> <button class="aichip" data-c="__delplan">🗑 مسح الخطة</button></div>';
    bubble('b', html);
    bindPlanButtons();
  }
  function bindPlanButtons() {
    chat.querySelectorAll('[data-c="__newplan"]').forEach(b => b.onclick = showPlanBuilder);
    chat.querySelectorAll('[data-c="__delplan"]').forEach(b => b.onclick = () => { localStorage.removeItem(PLAN_LS); bubble('b', 'اتمسحت الخطة. اطلب خطة جديدة في أي وقت.'); });
  }
  function showPlanBuilder() {
    let html = '<b>📅 هعملك خطة مذاكرة.</b> اختر المسار:<br><div style="margin:6px 0">';
    for (const t of TRACKS) {
      const rem = t.lessons.filter(l => !S.done[lkey(t.id, l.id)]).length;
      html += '<button class="aichip" data-plantrack="' + t.id + '">' + t.icon + ' ' + esc(t.title) + ' (' + rem + ' درس متبق)</button> ';
    }
    html += '</div>';
    bubble('b', html);
    chat.querySelectorAll('[data-plantrack]').forEach(b => b.onclick = () => {
      const tid = b.dataset.plantrack;
      let f = '<b>المسار: ' + esc(TRACKS.find(x => x.id === tid).title) + '</b><br>' +
        'كم يوم في الأسبوع؟ <select id="plandpw">' + [1, 2, 3, 4, 5, 6, 7].map(n => '<option' + (n === 4 ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><br>' +
        'كم دقيقة في اليوم؟ <select id="planmpd">' + [15, 20, 30, 45, 60, 90, 120].map(n => '<option' + (n === 30 ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><br>' +
        '<button class="btn" id="plango" style="margin-top:8px">اعمل الخطة 🚀</button>';
      bubble('b', f);
      document.getElementById('plango').onclick = () => {
        const dpw = +document.getElementById('plandpw').value;
        const mpd = +document.getElementById('planmpd').value;
        const p = buildPlan(tid, dpw, mpd, S);
        if (!p || !p.days.length) { bubble('b', 'مفيش دروس متبقية في المسار ده — مبروك الإتمام! 🎉'); return; }
        bubble('b', 'تمام! خطتك جاهزة: ' + p.days.length + ' يوم مذاكرة (حوالي ' + Math.ceil(p.days.length / dpw) + ' أسبوع). هتلاقيها دايما بكتابة «خطتي».');
        renderPlan(p);
      };
    });
  }

  /* ----- اختبرني ----- */
  function startQuiz(trackId) {
    let pool = [];
    for (const t of TRACKS) {
      if (trackId && t.id !== trackId) continue;
      t.lessons.forEach((l, li) => l.quiz.forEach((q, qi) => pool.push({ t, li, q })));
    }
    if (!pool.length) return bubble('b', 'لا أسئلة متاحة.');
    quizState = pool[Math.floor(Math.random() * pool.length)];
    const { t, li, q } = quizState;
    let html = '<b>❓ ' + inl(q.q) + '</b><div class="small mut">من درس «' + esc(t.lessons[li].title) + '»</div>';
    q.o.forEach((o, i) => { html += '<button class="qopt" data-aiopt="' + i + '" style="margin-top:6px">' + inl(o) + '</button>'; });
    bubble('b', html);
    chat.querySelectorAll('[data-aiopt]').forEach(b => b.onclick = () => {
      const i = +b.dataset.aiopt;
      const { q } = quizState;
      chat.querySelectorAll('[data-aiopt]').forEach(x => { x.disabled = true; if (+x.dataset.aiopt === q.a) x.classList.add('ok'); else if (x === b) x.classList.add('bad'); });
      bubble('b', (i === q.a ? '✔ صحيح! ' : '✖ غير صحيح. ') + inl(q.why) + '<br><button class="aichip" data-c="__quiz2">سؤال تاني 🎲</button>');
      chat.querySelectorAll('[data-c="__quiz2"]').forEach(x => x.onclick = () => startQuiz());
      quizState = null;
    });
  }

  /* ----- الوضع السحابي (مفتاح المستخدم) ----- */
  async function replyCloud(q) {
    const k = key();
    if (!k.key) { bubble('b', 'الوضع السحابي محتاج مفتاح API. افتح ⚙ الإعدادات وحط مفتاحك.'); return; }
    const ctxRes = search(q, 3);
    const ctxTxt = ctxRes.map(c => '[' + c.t.title + ' / ' + c.title + '] ' + c.text.slice(0, 400)).join('\n');
    const sys = 'أنت مساعد تعليمي داخل تطبيق "أكاديمية مصطفى" لتعليم البرمجة لطالب عربي مبتدئ. جاوب بالعربية البسيطة باختصار (أقل من 150 كلمة)، وشجع الطالب. المسارات: أساسيات، بايثون، ويب، ذكاء اصطناعي، روبوتات، سيرفرات، بوتات. مقتطفات من دروس التطبيق قد تفيدك:\n' + ctxTxt;
    const msgs = [{ role: 'system', content: sys }];
    for (const m of history.slice(-8)) {
      if (m.role === 'u') msgs.push({ role: 'user', content: m.html.replace(/<[^>]+>/g, '') });
    }
    msgs.push({ role: 'user', content: q });
    bubble('b', '<span class="mut">☁ بفكر…</span>');
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 25000);
      const r = await fetch(k.endpoint || 'https://api.openai.com/v1/chat/completions', {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + k.key },
        body: JSON.stringify({ model: k.model || 'gpt-4o-mini', messages: msgs, max_tokens: 500 }),
      });
      clearTimeout(to);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const txt = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '').trim();
      chat.lastChild.remove(); // شيل "بفكر"
      bubble('b', '☁ ' + esc(txt).replace(/\n/g, '<br>') + (ctxRes[0] ? '<div class="small mut" style="margin-top:6px">من الدروس:</div>' + lessonLink(ctxRes[0]) : ''));
    } catch (e) {
      chat.lastChild.remove();
      bubble('b', '☁ تعذر الاتصال بالخدمة السحابية (' + esc(e.message) + '). تأكد من الإنترنت والمفتاح، أو استخدم الوضع المحلي. وجربت المحلي تحت:');
      replySearch(q);
    }
  }

  /* ----- الإعدادات ----- */
  function showSettings() {
    const k = key();
    let html = '<b>⚙ إعدادات المساعد</b><br>' +
      '<label class="small"><input type="checkbox" id="aicloud" ' + (k.cloud ? 'checked' : '') + '> وضع السحابة (يحتاج إنترنت + مفتاح API خاص بك)</label><br>' +
      '<input class="sinput" id="aikey" type="password" placeholder="مفتاح API (مثال: sk-...)" value="' + esc(k.key || '') + '" style="margin-top:8px">' +
      '<input class="sinput" id="aiendpoint" placeholder="الخدمة (اختياري)" value="' + esc(k.endpoint || '') + '" style="margin-top:6px">' +
      '<input class="sinput" id="aimodel" placeholder="الموديل (افتراضي gpt-4o-mini)" value="' + esc(k.model || '') + '" style="margin-top:6px">' +
      '<div class="small mut" style="margin-top:6px">🔒 مفتاحك بيتحفظ على جهازك فقط (localStorage) وما بيتبعتش لأي سيرفر تاني غير الخدمة اللي انت محددها. لو الخدمة فاضية هنستخدم OpenAI. تقدر تمسحه في أي وقت.</div>' +
      '<button class="btn" id="aisave" style="margin-top:8px">حفظ</button> <button class="btn ghost" id="aiclear">مسح المفتاح</button>';
    bubble('b', html);
    document.getElementById('aisave').onclick = () => {
      const nk = {
        cloud: document.getElementById('aicloud').checked,
        key: document.getElementById('aikey').value.trim(),
        endpoint: document.getElementById('aiendpoint').value.trim(),
        model: document.getElementById('aimodel').value.trim(),
      };
      localStorage.setItem(KEY_LS, JSON.stringify(nk));
      bubble('b', 'اتحفظ ✅ ' + (nk.cloud && nk.key ? 'الوضع السحابي شغال.' : nk.cloud ? 'فعّلت السحابة لكن من غير مفتاح — حط مفتاحك الأول.' : 'شغال بالوضع المحلي المجاني.'));
    };
    document.getElementById('aiclear').onclick = () => {
      localStorage.removeItem(KEY_LS);
      bubble('b', 'اتمسح المفتاح من جهازك ✅');
    };
  }

  /* ----- موجّه الرسائل ----- */
  function handle(q) {
    q = (q || '').trim();
    if (!q) return;
    bubble('u', esc(q));
    const nq = norm(q);
    if (/^(سلام|اهلا|مرحبا|هاي|hello|hi|صباح|مساء)/.test(nq)) {
      bubble('b', 'أهلا بيك في أكاديمية مصطفى! 🎓 أنا مساعدك، أقدر:<br>• أجاوب على أسئلتك من محتوى الدروس<br>• أعملك <b>خطة مذاكرة</b> (اكتب: اعملي خطة)<br>• أختبرك بأسئلة سريعة (اكتب: اختبرني)<br>• ألخص تقدمك (اكتب: تقدمي)');
    } else if (/خطه|خطة|خطط|خطة مذاكره|جدول مذاكره|خطتي|plan/.test(nq)) {
      const p = loadPlan();
      if (p && !/جديد/.test(nq)) renderPlan(p); else showPlanBuilder();
    } else if (/اختبرني|اختبار سريع|سؤال عشوائي|امتحنّي|امتحنني/.test(nq)) {
      startQuiz();
    } else if (/تقدمي|نقاطي|مستواي|انجازي/.test(nq)) {
      let d = 0, tot = 0;
      for (const t of TRACKS) t.lessons.forEach(l => { tot++; if (S.done[lkey(t.id, l.id)]) d++; });
      bubble('b', '📊 نقطتك: <b>' + S.xp + ' XP</b> — أكملت <b>' + d + '</b> من ' + tot + ' درسا (' + Math.round(d / tot * 100) + '%). التفاصيل في صفحة <a href="#/me" style="color:var(--acc2)">تقدمي</a>.');
    } else if (/مين انت|تقدر تعمل ايه|مساعده|help|قدراتك/.test(nq)) {
      bubble('b', 'أنا مساعد مدمج في التطبيق:<br>• <b>محلي (مجاني وبدون إنترنت):</b> بدوّر في نصوص الدروس الـ 69 وبجيبلك أقرب شرح لسؤالك + خطط مذاكرة + اختبارات.<br>• <b>سحابي (اختياري):</b> بمفتاح API خاص بك من الإعدادات أجاوب بذكاء اصطناعي حقيقي مستند لدروس التطبيق.<br>مش بقدر أكتب مشاريع كاملة بدالك، لكن بوّجهك للدرس الصح 😉');
    } else if (key().cloud && key().key) {
      replyCloud(q);
    } else {
      replySearch(q);
    }
  }

  document.getElementById('aisend').onclick = () => { const v = inp.value; inp.value = ''; handle(v); };
  inp.onkeydown = e => { if (e.key === 'Enter') { const v = inp.value; inp.value = ''; handle(v); } };
  document.getElementById('aiset').onclick = showSettings;
  setChips(['📅 اعملي خطة مذاكرة', 'اختبرني 🎲', 'إزاي أبدأ من الصفر؟', 'يعني إيه API؟', 'تقدمي']);
  bubble('b', 'أهلا! أنا مساعدك الذكي 🤖 اسألني عن أي حاجة في البرمجة، أو اطلب «خطة مذاكرة» أو «اختبرني». أشتغل بدون إنترنت من محتوى الدروس نفسها.');
  return () => {};
}
