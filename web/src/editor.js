// المحرر المدمج: جافاسكريبت وبايثون وHTML مع تشغيل حقيقي
import { EditorView, basicSetup } from "codemirror";
import { keymap } from "@codemirror/view";
import { indentWithTab } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { html } from "@codemirror/lang-html";
import { oneDark } from "@codemirror/theme-one-dark";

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

  let h = '<div class="top"><div class="brand">🧪 المحرر المدمج</div></div>';
  h += '<div class="etabs">' +
    '<button data-l="js">JavaScript</button><button data-l="py">Python</button><button data-l="html">HTML</button></div>';
  h += '<div class="ewrap"><div id="cmhost"></div></div>';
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
  h += '<div class="card small mut">كل شيء هنا يعمل بدون إنترنت: جافاسكريبت وHTML وبايثون بمحرك Pyodide المدمج ومكتبات numpy وpandas وmatplotlib وpillow. الإنترنت مطلوب فقط لتثبيت مكتبات إضافية من PyPI.</div>';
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

  /* ---- CodeMirror ---- */
  let view = null;
  window.__setEditorCode = t => { if (view) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: t } }); };
  let saveT = null;
  const langExt = l => l === 'py' ? python() : l === 'html' ? html() : javascript();
  function mount() {
    if (view) view.destroy();
    view = new EditorView({
      doc: codes[cur],
      extensions: [
        basicSetup, keymap.of([indentWithTab]), langExt(cur), oneDark,
        EditorView.updateListener.of(u => {
          if (u.docChanged) {
            codes[cur] = view.state.doc.toString();
            clearTimeout(saveT);
            saveT = setTimeout(() => localStorage.setItem(CODE_LS, JSON.stringify(codes)), 500);
          }
        }),
        EditorView.theme({}, { dark: true })
      ],
      parent: host
    });
    document.querySelectorAll('.etabs button').forEach(b => b.classList.toggle('on', b.dataset.l === cur));
    document.getElementById('pylibs').style.display = cur === 'py' ? 'block' : 'none';
    prev.style.display = cur === 'html' ? 'block' : 'none';
  }
  document.querySelectorAll('.etabs button').forEach(b => b.onclick = () => {
    if (b.dataset.l !== cur) { cur = b.dataset.l; mount(); }
  });
  mount();

  const keys = document.getElementById('ekeys');
  for (const k of KEYS) {
    const b = document.createElement('button');
    b.textContent = k;
    b.onclick = () => {
      const ins = k === 'Tab' ? '\t' : k === '⏎' ? '\n' : k;
      view.dispatch(view.state.replaceSelection(ins));
      view.focus();
    };
    keys.appendChild(b);
  }

  /* ---- رسائل النوافذ الداخلية ---- */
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

  /* ---- تشغيل جافاسكريبت ---- */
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

  /* ---- تشغيل HTML ---- */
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

  /* ---- بايثون (Pyodide) ---- */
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
            s.onerror = rej;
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
      py = await window.loadPyodide({ indexURL: window.__pyoBase || PYO_LOCAL });
      py.setStdout({ batched: s => s.split('\n').forEach(x => x !== '' && line(x)) });
      py.setStderr({ batched: s => s.split('\n').forEach(x => x !== '' && line(x, 'e')) });
      line('✔ بايثون جاهز (Pyodide)', 'ok');
      return py;
    })();
    try { await pyLoading; } catch (e) { pyLoading = null; throw e; }
    return py;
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
      line('▶ يعمل…', 'w');
      await p.runPythonAsync(code);
      line('— انتهى التنفيذ —', 'ok');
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
    clearOut();
    const code = view.state.doc.toString();
    if (cur === 'js') runJS(code);
    else if (cur === 'html') runHTML(code);
    else runPy(code);
  };
  document.getElementById('eclr').onclick = clearOut;
  document.getElementById('etpl').onclick = () => {
    codes[cur] = TPL[cur];
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: TPL[cur] } });
    localStorage.setItem(CODE_LS, JSON.stringify(codes));
    toast('رجعنا الكود التجريبي');
  };

  return () => {
    window.removeEventListener('message', onMsg);
    clearTimeout(jsTimer);
    const old = document.getElementById('jsbox'); if (old) old.remove();
    if (view) view.destroy();
    localStorage.setItem(CODE_LS, JSON.stringify(codes));
  };
}
