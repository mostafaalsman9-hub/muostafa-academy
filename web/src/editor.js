// المحرر المدمج: جافاسكريبت وبايثون وHTML مع تشغيل حقيقي وملفات مشاريع حقيقية على الجهاز
import { FS, hasBridge, normPath, joinPath, baseName, dirName, textToB64, b64ToBytes, bytesToB64, isTextB64, b64ToText } from './files.js';

const PYO_LOCAL = new URL('vendor/pyodide/', location.href).href;
const PYO_CDN = 'https://cdn.jsdelivr.net/npm/pyodide@314.0.8/';
const CODE_LS = 'academy.code';

const TPL = {
  js:
"// جرّب: اكتب كود جافاسكريبت واضغط تشغيل\n" +
"const name = 'يا بطل';\n" +
"console.log('أهلا ' + name + ' 👋');\n" +
"for (let i = 1; i <= 5; i++) console.log('سطر رقم ' + i);\n" +
"console.log('مجموع الأرقام من 1 لـ 100 =', Array.from({length:100},(_,i)=>i+1).reduce((a,b)=>a+b,0));\n",
  py:
"# جرّب: اكتب كود بايثون واضغط تشغيل\n" +
"name = \"يا بطل\"\n" +
"print(\"أهلا\", name, \"👋\")\n" +
"for i in range(1, 6):\n" +
"    print(\"سطر رقم\", i)\n" +
"print(\"مجموع الأرقام من 1 لـ 100 =\", sum(range(1, 101)))\n",
  html:
"<!DOCTYPE html>\n<html dir=\"rtl\" lang=\"ar\">\n<head>\n<meta charset=\"utf-8\">\n" +
"<style>\n  body{font-family:sans-serif;padding:16px}\n  button{padding:8px 16px;font-size:15px}\n</style>\n</head>\n<body>\n" +
"<h1>صفحتي الأولى 🎨</h1>\n<p>عدّل الكود واضغط تشغيل</p>\n" +
"<button onclick=\"document.body.style.background='#fff8d6'\">اضغطني</button>\n" +
"</body>\n</html>\n"
};

const KEYS = ['Tab','⏎','{','}','(',')','[',']',';',':','=','"',"'",'#','/','+','-','*','<','>','!','_','|','%','.'];
const EXT2LANG = { py: 'py', js: 'js', mjs: 'js', html: 'html', htm: 'html', css: 'html', txt: 'txt', md: 'txt', json: 'txt', sql: 'txt', sh: 'txt', csv: 'txt', svg: 'txt' };
const extOf = n => { const i = n.lastIndexOf('.'); return i < 0 ? '' : n.slice(i + 1).toLowerCase(); };
const langOf = path => EXT2LANG[extOf(path)] || 'txt';
const fileIcon = it => it.dir ? '📁' : ({ py: '🐍', js: '📜', html: '🌐', css: '🎨', md: '📝', json: '🧾', png: '🖼', jpg: '🖼', jpeg: '🖼', gif: '🖼' })[extOf(it.name)] || '📄';

/* ---------- تحميل CodeMirror بأمان، مع بديل textarea ---------- */
async function loadCM() {
  const [cm, vw, cmd, lj, lp, lh, th] = await Promise.all([
    import('codemirror'), import('@codemirror/view'), import('@codemirror/commands'),
    import('@codemirror/lang-javascript'), import('@codemirror/lang-python'),
    import('@codemirror/lang-html'), import('@codemirror/theme-one-dark')
  ]);
  return { cm, vw, cmd, lj, lp, lh, th };
}

function makeTextareaEditor(host, doc, onChange) {
  const ta = document.createElement('textarea');
  ta.className = 'etarea';
  ta.dir = 'ltr';
  ta.spellcheck = false;
  ta.value = doc;
  ta.addEventListener('input', () => onChange(ta.value));
  ta.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = ta.selectionStart, epos = ta.selectionEnd;
      ta.value = ta.value.slice(0, s) + '\t' + ta.value.slice(epos);
      ta.selectionStart = ta.selectionEnd = s + 1;
      onChange(ta.value);
    }
  });
  host.innerHTML = '';
  host.appendChild(ta);
  return {
    get: () => ta.value,
    set: t => { ta.value = t; },
    insert: t => {
      const s = ta.selectionStart, epos = ta.selectionEnd;
      ta.value = ta.value.slice(0, s) + t + ta.value.slice(epos);
      ta.selectionStart = ta.selectionEnd = s + t.length;
      onChange(ta.value);
    },
    focus: () => ta.focus(),
    destroy: () => ta.remove()
  };
}

function makeCMEditor(CM, host, doc, lang, onChange) {
  const { cm, vw, cmd, lj, lp, lh, th } = CM;
  const langExt = lang === 'py' ? lp.python() : (lang === 'html' || lang === 'css') ? lh.html() : lang === 'js' ? lj.javascript() : [];
  const view = new cm.EditorView({
    doc,
    extensions: [
      cm.basicSetup, vw.keymap.of([cmd.indentWithTab]), langExt, th.oneDark,
      cm.EditorView.updateListener.of(u => { if (u.docChanged) onChange(view.state.doc.toString()); }),
      cm.EditorView.theme({}, { dark: true })
    ],
    parent: host
  });
  return {
    get: () => view.state.doc.toString(),
    set: t => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: t } }),
    insert: t => { view.dispatch(view.state.replaceSelection(t)); },
    focus: () => view.focus(),
    destroy: () => view.destroy()
  };
}

export function renderEditor(app, toast) {
  let codes;
  try { codes = JSON.parse(localStorage.getItem(CODE_LS)) || {}; } catch (e) { codes = {}; }
  for (const k of ['js', 'py', 'html']) if (typeof codes[k] !== 'string') codes[k] = TPL[k];

  let cur = 'js';
  const pend = sessionStorage.getItem('academy.try');
  if (pend) {
    try { const p = JSON.parse(pend); if (p && codes[p.lang] !== undefined && p.code) { cur = p.lang; codes[p.lang] = p.code; } } catch (e) {}
    sessionStorage.removeItem('academy.try');
  }

  /* ---------- الحالة ---------- */
  let open = null;          // {path, lang, saved} لما يكون في ملف مفتوح
  let dirty = false;
  let drawerDir = '';
  let drawerOpen = false;

  /* ---------- الواجهة ---------- */
  let h = '<div class="top"><div class="brand">🧪 المحرر المدمج</div></div>';
  h += '<div class="efbar">' +
    '<button class="btn ghost sm" id="efbtn">📁 ملفاتي</button>' +
    '<span class="efcur" id="efcur" dir="ltr"></span>' +
    '<button class="btn good sm" id="efsave" style="display:none">💾 حفظ</button>' +
    '<button class="btn ghost sm" id="efclose" style="display:none">✖</button></div>';
  h += '<div class="efdraw" id="efdraw" style="display:none"></div>';
  h += '<div class="etabs" id="etabs">' +
    '<button data-l="js">JavaScript</button><button data-l="py">Python</button><button data-l="html">HTML</button></div>';
  h += '<div class="ewrap"><div id="cmhost"><div class="boot">بيجهز المحرر…</div></div></div>';
  h += '<div class="ekeys" id="ekeys"></div>';
  h += '<div class="ebar"><button class="btn good" id="erun">▶ تشغيل</button>' +
    '<button class="btn ghost" id="eclr">مسح المخرجات</button>' +
    '<button class="btn ghost" id="etpl">↺ المثال</button></div>';
  h += '<div id="pylibs" style="display:none">' +
    '<div class="small mut" style="margin-top:10px">مكتبات مدمجة (تعمل بدون إنترنت):</div>' +
    '<div class="libs"><button class="chip" data-p="numpy">numpy</button><button class="chip" data-p="pandas">pandas</button><button class="chip" data-p="matplotlib">matplotlib</button><button class="chip" data-p="pillow">pillow</button></div>' +
    '<div class="ebar" style="margin-top:8px"><input class="sinput" id="pip" style="margin:0;flex:1;padding:8px 12px;font-size:13px" placeholder="مكتبة إضافية (مثال: pyfiglet)">' +
    '<button class="btn ghost" id="pipbtn">تثبيت</button></div></div>';
  h += '<div class="out mono" id="eout"><span class="mut">المخرجات هتظهر هنا…</span></div>';
  h += '<iframe class="preview" id="eprev" style="display:none" sandbox="allow-scripts"></iframe>';
  h += '<div class="card small mut">المحرر بيشتغل بملفات حقيقية على جهازك من زر 📁 ملفاتي: أنشئ ملفات ومجلدات، استورد وصدّر، وشغّل بايثون على مشروع كامل بأكتر من ملف. كل شيء يعمل بدون إنترنت.</div>';
  app.innerHTML = h;

  const out = document.getElementById('eout');
  const prev = document.getElementById('eprev');
  const host = document.getElementById('cmhost');
  let cleared = true;
  const line = (txt, cls) => {
    if (cleared) { out.innerHTML = ''; cleared = false; }
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.textContent = txt;
    out.appendChild(d);
    out.scrollTop = out.scrollHeight;
  };
  const clearOut = () => { out.innerHTML = '<span class="mut">المخرجات هتظهر هنا…</span>'; cleared = true; };

  /* ---------- المحرر (CodeMirror أو بديل) ---------- */
  let ed = null;
  let cmFailed = null;
  const curLang = () => open ? open.lang : cur;
  const curDoc = () => open ? open.text : codes[cur];

  async function mount() {
    if (ed) { try { ed.destroy(); } catch (e) {} ed = null; }
    host.innerHTML = '<div class="boot">بيجهز المحرر…</div>';
    if (!cmFailed && !window.__forceTextarea) {
      try {
        if (!window.__cmLib) window.__cmLib = await loadCM();
        host.innerHTML = '';
        ed = makeCMEditor(window.__cmLib, host, curDoc(), curLang(), onEdit);
      } catch (e) {
        cmFailed = String(e && e.message || e);
      }
    }
    if (!ed) {
      ed = makeTextareaEditor(host, curDoc(), onEdit);
      if (cmFailed) line('⚠ المحرر المتقدم مش متاح على جهازك، شغالين بالمحرر المبسط. (' + cmFailed + ')', 'w');
    }
    refreshChrome();
  }
  function onEdit(text) {
    dirty = true;
    if (open) open.text = text;
    else {
      codes[cur] = text;
      clearTimeout(onEdit._t);
      onEdit._t = setTimeout(() => localStorage.setItem(CODE_LS, JSON.stringify(codes)), 500);
    }
    refreshDirty();
  }
  function refreshDirty() {
    const el = document.getElementById('efcur');
    if (!el) return;
    if (open) el.textContent = (dirty ? '● ' : '') + open.path;
    else el.textContent = '';
  }
  function refreshChrome() {
    document.querySelectorAll('#etabs button').forEach(b => b.classList.toggle('on', !open && b.dataset.l === cur));
    document.getElementById('etabs').style.display = open ? 'none' : 'flex';
    document.getElementById('pylibs').style.display = curLang() === 'py' ? 'block' : 'none';
    prev.style.display = (!open && cur === 'html') || (open && open.lang === 'html') ? 'block' : 'none';
    document.getElementById('efsave').style.display = open ? '' : 'none';
    document.getElementById('efclose').style.display = open ? '' : 'none';
    document.getElementById('etpl').style.display = open ? 'none' : '';
    refreshDirty();
  }
  window.__setEditorCode = t => { if (ed) { ed.set(t); onEdit(t); } };

  document.querySelectorAll('#etabs button').forEach(b => b.onclick = () => {
    if (b.dataset.l !== cur) { cur = b.dataset.l; mount(); }
  });

  const keys = document.getElementById('ekeys');
  for (const k of KEYS) {
    const b = document.createElement('button');
    b.textContent = k;
    b.onclick = () => { if (ed) { ed.insert(k === 'Tab' ? '\t' : k === '⏎' ? '\n' : k); ed.focus(); } };
    keys.appendChild(b);
  }

  /* ---------- مدير الملفات ---------- */
  const draw = document.getElementById('efdraw');
  async function renderDrawer() {
    if (!drawerOpen) { draw.style.display = 'none'; return; }
    draw.style.display = 'block';
    let items = [];
    let err = '';
    try { items = await FS.list(drawerDir); } catch (e) { err = String(e && e.message || e); }
    let x = '<div class="efrow efhead">' +
      '<span class="efpath" dir="ltr">/' + (drawerDir || '') + '</span>' +
      (drawerDir ? '<button class="btn ghost sm" data-act="up">⬆</button>' : '') +
      '<button class="btn ghost sm" data-act="newfile">＋ ملف</button>' +
      '<button class="btn ghost sm" data-act="newdir">＋ مجلد</button>' +
      '<button class="btn ghost sm" data-act="import">📥 استيراد</button></div>';
    if (err) x += '<div class="small" style="color:var(--bad)">' + err + '</div>';
    if (!items.length && !err) x += '<div class="small mut" style="padding:10px 4px">فاضي هنا. اعمل ملف جديد أو استورد واحد من جهازك.</div>';
    for (const it of items) {
      x += '<div class="efrow" data-path="' + it.path.replace(/"/g, '&quot;') + '" data-dir="' + (it.dir ? 1 : 0) + '">' +
        '<span class="efname">' + fileIcon(it) + ' ' + it.name.replace(/</g, '&lt;') + (it.dir ? '' : ' <span class="mut small">' + it.size + 'B</span>') + '</span>' +
        '<span class="efacts">' +
        '<button class="btn ghost sm" data-act="rename" title="إعادة تسمية">✏️</button>' +
        (it.dir ? '' : '<button class="btn ghost sm" data-act="export" title="تصدير">📤</button>') +
        '<button class="btn ghost sm" data-act="del" title="مسح">🗑</button>' +
        '</span></div>';
    }
    draw.innerHTML = x;
    draw.querySelectorAll('.efrow[data-path] .efname').forEach(el => el.onclick = () => {
      const row = el.closest('.efrow');
      const p = row.dataset.path;
      if (row.dataset.dir === '1') { drawerDir = p; renderDrawer(); }
      else openFile(p);
    });
    draw.querySelectorAll('[data-act]').forEach(b => b.onclick = async ev => {
      ev.stopPropagation();
      const act = b.dataset.act;
      const row = b.closest('.efrow[data-path]');
      const p = row ? row.dataset.path : null;
      const isDir = row && row.dataset.dir === '1';
      try {
        if (act === 'up') { drawerDir = dirName(drawerDir); }
        else if (act === 'newfile') {
          const name = prompt('اسم الملف الجديد (مثال: main.py):');
          if (!name) return;
          const path = joinPath(drawerDir, name);
          await FS.writeText(path, extOf(name) === 'py' ? '# مشروعي\n' : '');
          toast('اتعمل ' + baseName(path));
        } else if (act === 'newdir') {
          const name = prompt('اسم المجلد الجديد:');
          if (!name) return;
          await FS.mkdir(joinPath(drawerDir, name));
          toast('اتعمل المجلد');
        } else if (act === 'import') {
          const f = await FS.importFile();
          if (!f) return;
          await FS.writeB64(joinPath(drawerDir, f.name), f.b64);
          toast('اتستورد ' + f.name);
        } else if (act === 'rename') {
          const name = prompt('الاسم الجديد:', baseName(p));
          if (!name || name === baseName(p)) return;
          const to = joinPath(dirName(p), name);
          if (open && (open.path === p || (isDir && open.path.startsWith(p + '/')))) closeFile(true);
          await FS.rename(p, to);
          toast('اتغير الاسم');
        } else if (act === 'export') {
          const done = await FS.exportFile(p, baseName(p));
          if (done) toast('اتصدّر ' + baseName(p));
        } else if (act === 'del') {
          if (!confirm('تمسح ' + baseName(p) + (isDir ? ' وكل اللي جواه' : '') + '؟')) return;
          if (open && (open.path === p || (isDir && open.path.startsWith(p + '/')))) closeFile(true);
          await FS.del(p);
          toast('اتمسح');
        }
      } catch (e) { toast('خطأ: ' + String(e && e.message || e)); }
      renderDrawer();
    });
  }
  document.getElementById('efbtn').onclick = () => { drawerOpen = !drawerOpen; renderDrawer(); };

  async function openFile(path) {
    path = normPath(path);
    try {
      const b64 = await FS.readB64(path);
      if (!isTextB64(b64)) { toast('ملف ثنائي، مش نص: ممكن تصدّره بس'); return; }
      open = { path, lang: langOf(path), text: b64ToText(b64) };
      dirty = false;
      await mount();
      toast('اتفتح ' + baseName(path));
    } catch (e) { toast('معرفتش أفتح الملف: ' + String(e && e.message || e)); }
  }
  async function saveFile(silent) {
    if (!open) return true;
    try {
      await FS.writeText(open.path, open.text);
      dirty = false;
      refreshDirty();
      if (!silent) toast('اتحفظ ' + baseName(open.path));
      return true;
    } catch (e) { toast('معرفتش أحفظ: ' + String(e && e.message || e)); return false; }
  }
  function closeFile(force) {
    if (open && dirty && !force && !confirm('في تعديلات مش محفوظة في ' + baseName(open.path) + '. تقفل من غير حفظ؟')) return;
    open = null; dirty = false;
    mount();
  }
  document.getElementById('efsave').onclick = () => saveFile(false);
  document.getElementById('efclose').onclick = () => closeFile(false);

  /* ---------- رسائل النوافذ الداخلية ---------- */
  const onMsg = e => {
    const d = e.data;
    if (!d || d.__acad !== 1) return;
    if (d.t === 'err') line('✖ ' + d.d, 'e');
    else if (d.t === 'warn') line('⚠ ' + d.d, 'w');
    else line(String(d.d));
  };
  window.addEventListener('message', onMsg);

  const fmt = v => {
    if (typeof v === 'string') return v;
    try { return JSON.stringify(v); } catch (e) { return String(v); }
  };

  /* ---------- تشغيل جافاسكريبت ---------- */
  let jsTimer = null;
  function runJS(code) {
    prev.style.display = 'none';
    const old = document.getElementById('jsbox'); if (old) old.remove();
    const f = document.createElement('iframe');
    f.id = 'jsbox'; f.style.display = 'none';
    f.setAttribute('sandbox', 'allow-scripts');
    const parts = [
      '<' + 'script>',
      'var send=function(t,d){parent.postMessage({__acad:1,t:t,d:d},"*")};',
      'var fmt=function(v){if(typeof v==="string")return v;try{return JSON.stringify(v)}catch(e){return String(v)}};',
      'console.log=function(){send("log",Array.prototype.map.call(arguments,fmt).join(" "))};',
      'console.error=function(){send("err",Array.prototype.map.call(arguments,fmt).join(" "))};',
      'console.warn=function(){send("warn",Array.prototype.map.call(arguments,fmt).join(" "))};',
      'window.onerror=function(m,s,l){send("err",m+" (سطر "+l+")")};',
      'window.addEventListener("unhandledrejection",function(e){send("err","وعد مرفوض: "+e.reason)});',
      '(async function(){',
      code.replace(/<\/script/gi, '<\\/script'),
      '})().then(function(){send("log","— انتهى التنفيذ —")}).catch(function(e){send("err",(e&&e.stack)||String(e))});',
      '<' + '/script>'
    ];
    f.srcdoc = parts.join('\n');
    document.body.appendChild(f);
    clearTimeout(jsTimer);
    jsTimer = setTimeout(() => { f.remove(); }, 8000);
  }

  /* ---------- تشغيل HTML ---------- */
  function runHTML(code) {
    prev.style.display = 'block';
    const hook = '<' + 'script>' +
      'var send=function(t,d){parent.postMessage({__acad:1,t:t,d:d},"*")};' +
      'window.onerror=function(m,s,l){send("err",m+" (سطر "+l+")")};' +
      'console.error=function(m){send("err",m)};' +
      '<' + '/script>';
    let doc = code;
    if (/<\/body>/i.test(doc)) doc = doc.replace(/<\/body>/i, hook + '</body>');
    else doc += hook;
    prev.srcdoc = doc;
    line('✔ تم تحديث المعاينة', 'ok');
  }

  /* ---------- بايثون (Pyodide) ---------- */
  let py = null, pyLoading = null;
  const pyLoaded = new Set();
  const selected = new Set();
  async function ensurePy() {
    if (py) return py;
    if (pyLoading) return pyLoading;
    pyLoading = (async () => {
      if (!window.loadPyodide) {
        line('⏳ أول مرة: بجهّز محرك بايثون (مدمج في التطبيق)…');
        let base = PYO_LOCAL;
        try {
          await new Promise((res, rej) => {
            const s = document.createElement('script');
            s.src = base + 'pyodide.js';
            s.onload = res;
            s.onerror = () => rej(new Error('load failed'));
            document.head.appendChild(s);
          });
        } catch (e) {
          base = PYO_CDN;
          line('⏳ بحمّل محرك بايثون من الإنترنت (حوالي 12 ميجا)…');
          await new Promise((res, rej) => {
            const s = document.createElement('script');
            s.src = base + 'pyodide.js';
            s.onload = res;
            s.onerror = () => rej(new Error('تعذر تحميل Pyodide — تأكد من الإنترنت'));
            document.head.appendChild(s);
          });
        }
        window.__pyoBase = base;
      }
      try {
        py = await window.loadPyodide({ indexURL: window.__pyoBase || PYO_LOCAL });
      } catch (e) {
        throw new Error('محرك بايثون ما اشتغلش على جهازك: ' + String(e && e.message || e) + ' — جرّب وأنت متصل بالإنترنت أول مرة، أو افتح التطبيق تاني.');
      }
      py.setStdout({ batched: s => s.split('\n').forEach(x => x !== '' && line(x)) });
      py.setStderr({ batched: s => s.split('\n').forEach(x => x !== '' && line(x, 'e')) });
      line('✔ بايثون جاهز (Pyodide)', 'ok');
      return py;
    })();
    try { await pyLoading; } catch (e) { pyLoading = null; throw e; }
    return py;
  }

  /* مزامنة ملفات المشروع مع بايثون */
  async function syncToPy(p) {
    const files = await FS.listRecursive('');
    p.FS.mkdirTree('/projects');
    for (const f of files) {
      const full = '/projects/' + f.path;
      const d = full.slice(0, full.lastIndexOf('/'));
      if (d) { try { p.FS.mkdirTree(d); } catch (e) {} }
      p.FS.writeFile(full, b64ToBytes(f.b64));
    }
    return files.length;
  }
  async function syncFromPy(p) {
    const changed = [];
    const walk = async (d, rel) => {
      let names;
      try { names = p.FS.readdir(d); } catch (e) { return; }
      for (const n of names) {
        if (n === '.' || n === '..') continue;
        const fp = d + '/' + n, rp = rel ? rel + '/' + n : n;
        let st;
        try { st = p.FS.stat(fp); } catch (e) { continue; }
        if (p.FS.isDir(st.mode)) { await walk(fp, rp); continue; }
        const b64 = bytesToB64(p.FS.readFile(fp));
        let curB64 = null;
        try { curB64 = await FS.readB64(rp); } catch (e) {}
        if (curB64 !== b64) { await FS.writeB64(rp, b64); changed.push(rp); }
      }
    };
    await walk('/projects', '');
    return changed;
  }

  async function runPy(code) {
    try {
      const p = await ensurePy();
      const want = [...selected].filter(x => !pyLoaded.has(x));
      for (const pkg of want) {
        line('⏳ بحمّل مكتبة ' + pkg + '…');
        await p.loadPackage(pkg);
        pyLoaded.add(pkg);
        line('✔ ' + pkg + ' جاهزة', 'ok');
      }
      if (open) {
        await saveFile(true);
        line('⏳ بجهّز ملفات المشروع داخل بايثون…');
        await syncToPy(p);
        const runPath = '/projects/' + open.path;
        const dir = runPath.slice(0, runPath.lastIndexOf('/')) || '/projects';
        line('▶ بشغّل ' + open.path + ' …', 'w');
        await p.runPythonAsync(
          'import os, sys, runpy\n' +
          'os.chdir(' + JSON.stringify(dir) + ')\n' +
          'if "/projects" not in sys.path: sys.path.insert(0, "/projects")\n' +
          'runpy.run_path(' + JSON.stringify(runPath) + ', run_name="__main__")\n'
        );
        line('— انتهى التنفيذ —', 'ok');
        const changed = await syncFromPy(p);
        if (changed.length) {
          line('💾 اتحدثت على جهازك: ' + changed.join('، '), 'ok');
          if (drawerOpen) renderDrawer();
        }
      } else {
        line('▶ يعمل…', 'w');
        await p.runPythonAsync(code);
        line('— انتهى التنفيذ —', 'ok');
      }
    } catch (e) {
      const m = String(e && e.message || e);
      line('✖ ' + m.split('\n').slice(-6).join('\n'), 'e');
    }
  }

  document.querySelectorAll('#pylibs .chip').forEach(c => c.onclick = () => {
    const p = c.dataset.p;
    if (selected.has(p)) { selected.delete(p); c.classList.remove('on'); }
    else { selected.add(p); c.classList.add('on'); }
  });
  document.getElementById('pipbtn').onclick = async () => {
    const pkg = document.getElementById('pip').value.trim();
    if (!pkg) return;
    try {
      const p = await ensurePy();
      line('⏳ بثبّت ' + pkg + ' من PyPI…');
      if (!pyLoaded.has('micropip')) { await p.loadPackage('micropip'); pyLoaded.add('micropip'); }
      await p.runPythonAsync('import micropip\nawait micropip.install(' + JSON.stringify(pkg) + ')');
      line('✔ اتثبتت ' + pkg, 'ok');
    } catch (e) { line('✖ فشل التثبيت: ' + String(e && e.message || e).split('\n').pop(), 'e'); }
  };

  document.getElementById('erun').onclick = () => {
    if (!ed) return;
    clearOut();
    const code = ed.get();
    if (open) {
      if (open.lang === 'py') runPy(code);
      else if (open.lang === 'js') runJS(code);
      else if (open.lang === 'html') runHTML(code);
      else line('التشغيل متاح لملفات بايثون وجافاسكريبت وHTML بس. الملف ده للتخزين والتعديل.', 'w');
      return;
    }
    if (cur === 'js') runJS(code);
    else if (cur === 'html') runHTML(code);
    else runPy(code);
  };
  document.getElementById('eclr').onclick = clearOut;
  document.getElementById('etpl').onclick = () => {
    codes[cur] = TPL[cur];
    if (ed) ed.set(TPL[cur]);
    localStorage.setItem(CODE_LS, JSON.stringify(codes));
    toast('رجعنا الكود التجريبي');
  };

  mount();

  return () => {
    window.removeEventListener('message', onMsg);
    clearTimeout(jsTimer);
    const old = document.getElementById('jsbox'); if (old) old.remove();
    if (ed) { try { ed.destroy(); } catch (e) {} }
    localStorage.setItem(CODE_LS, JSON.stringify(codes));
  };
}
