// نظام ملفات المشاريع: يستخدم جسر أندرويد الحقيقي داخل التطبيق،
// وبديل localStorage في المتصفح العادي (للتطوير والاختبارات)
const LS_KEY = 'academy.fs.v1';

export function hasBridge() {
  return typeof window.Android === 'object' && window.Android && typeof window.Android.fsList === 'function';
}

/* ---------- ترميز base64 آمن لليونيكود ---------- */
export function bytesToB64(bytes) {
  let s = '';
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(s);
}
export function b64ToBytes(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
export function textToB64(t) { return bytesToB64(new TextEncoder().encode(t)); }
export function b64ToText(b64) { return new TextDecoder('utf-8', { fatal: true }).decode(b64ToBytes(b64)); }
export function isTextB64(b64) {
  try { b64ToText(b64); return true; } catch (e) { return false; }
}

/* ---------- تطبيع المسارات ---------- */
export function normPath(p) {
  const parts = String(p || '').replace(/\\/g, '/').split('/').filter(x => x && x !== '.');
  const out = [];
  for (const x of parts) { if (x === '..') out.pop(); else out.push(x); }
  return out.join('/');
}
export function joinPath(dir, name) { return normPath((dir ? dir + '/' : '') + name); }
export function baseName(p) { const n = normPath(p); const i = n.lastIndexOf('/'); return i < 0 ? n : n.slice(i + 1); }
export function dirName(p) { const n = normPath(p); const i = n.lastIndexOf('/'); return i < 0 ? '' : n.slice(0, i); }

/* ---------- بديل المتصفح (localStorage) ---------- */
const shim = {
  load() {
    try { return JSON.parse(localStorage.getItem(LS_KEY)) || { dirs: [''], files: {} }; }
    catch (e) { return { dirs: [''], files: {} }; }
  },
  save(st) { localStorage.setItem(LS_KEY, JSON.stringify(st)); },
  ensureDirs(st, path) {
    let cur = '';
    for (const part of normPath(path).split('/').filter(Boolean)) {
      cur = cur ? cur + '/' + part : part;
      if (!st.dirs.includes(cur)) st.dirs.push(cur);
    }
  }
};

/* ---------- واجهة موحدة ---------- */
export const FS = {
  real: hasBridge(),

  async list(dir) {
    dir = normPath(dir);
    if (hasBridge()) {
      const r = JSON.parse(window.Android.fsList(dir));
      if (!r.ok) throw new Error(r.err || 'fsList failed');
      return r.items.map(it => ({ name: it.name, dir: !!it.dir, size: it.size | 0, path: joinPath(dir, it.name) }));
    }
    const st = shim.load();
    const items = [];
    for (const d of st.dirs) if (d && dirName(d) === dir) items.push({ name: baseName(d), dir: true, size: 0, path: d });
    for (const p of Object.keys(st.files)) if (dirName(p) === dir) items.push({ name: baseName(p), dir: false, size: b64ToBytes(st.files[p]).length, path: p });
    items.sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name) : a.dir ? -1 : 1));
    return items;
  },

  async readB64(path) {
    path = normPath(path);
    if (hasBridge()) {
      const r = JSON.parse(window.Android.fsRead(path));
      if (!r.ok) throw new Error(r.err || 'fsRead failed');
      return r.b64;
    }
    const st = shim.load();
    if (!(path in st.files)) throw new Error('not found');
    return st.files[path];
  },

  async readText(path) { return b64ToText(await this.readB64(path)); },

  async writeB64(path, b64) {
    path = normPath(path);
    if (!path) throw new Error('empty path');
    if (hasBridge()) {
      const r = JSON.parse(window.Android.fsWrite(path, b64));
      if (!r.ok) throw new Error(r.err || 'fsWrite failed');
      return;
    }
    const st = shim.load();
    shim.ensureDirs(st, dirName(path));
    st.files[path] = b64;
    shim.save(st);
  },

  async writeText(path, text) { return this.writeB64(path, textToB64(text)); },

  async mkdir(path) {
    path = normPath(path);
    if (!path) return;
    if (hasBridge()) {
      const r = JSON.parse(window.Android.fsMkdir(path));
      if (!r.ok) throw new Error(r.err || 'fsMkdir failed');
      return;
    }
    const st = shim.load();
    shim.ensureDirs(st, path);
    shim.save(st);
  },

  async del(path) {
    path = normPath(path);
    if (hasBridge()) {
      const r = JSON.parse(window.Android.fsDelete(path));
      if (!r.ok) throw new Error(r.err || 'fsDelete failed');
      return;
    }
    const st = shim.load();
    st.dirs = st.dirs.filter(d => d !== path && !d.startsWith(path + '/'));
    for (const p of Object.keys(st.files)) if (p === path || p.startsWith(path + '/')) delete st.files[p];
    shim.save(st);
  },

  async rename(from, to) {
    from = normPath(from); to = normPath(to);
    if (!from || !to || from === to) return;
    if (hasBridge()) {
      const r = JSON.parse(window.Android.fsRename(from, to));
      if (!r.ok) throw new Error(r.err || 'fsRename failed');
      return;
    }
    const st = shim.load();
    if (from in st.files) { st.files[to] = st.files[from]; delete st.files[from]; }
    const movePref = (arr) => arr.map(d => (d === from ? to : d.startsWith(from + '/') ? to + d.slice(from.length) : d));
    st.dirs = movePref(st.dirs);
    const nf = {};
    for (const [p, v] of Object.entries(st.files)) nf[p === from ? to : p.startsWith(from + '/') ? to + p.slice(from.length) : p] = v;
    st.files = nf;
    shim.ensureDirs(st, dirName(to));
    shim.save(st);
  },

  async listRecursive(dir) {
    dir = normPath(dir);
    const out = [];
    const walk = async (d) => {
      for (const it of await this.list(d)) {
        if (it.dir) await walk(it.path);
        else out.push({ path: it.path, b64: await this.readB64(it.path), size: it.size });
      }
    };
    await walk(dir);
    return out;
  },

  /* استيراد ملف من الجهاز */
  importFile() {
    return new Promise((resolve, reject) => {
      if (hasBridge()) {
        const t = setTimeout(() => { cleanup(); reject(new Error('timeout')); }, 120000);
        const cleanup = () => { clearTimeout(t); try { delete window.__fsImportCb; } catch (e) { window.__fsImportCb = undefined; } };
        window.__fsImportCb = (r) => {
          cleanup();
          if (r && r.ok) resolve({ name: r.name, b64: r.b64 });
          else if (r && r.err === 'cancelled') resolve(null);
          else reject(new Error((r && r.err) || 'import failed'));
        };
        window.Android.fsImport();
        return;
      }
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.onchange = async () => {
        const f = inp.files && inp.files[0];
        if (!f) return resolve(null);
        const buf = new Uint8Array(await f.arrayBuffer());
        resolve({ name: f.name, b64: bytesToB64(buf) });
      };
      inp.click();
    });
  },

  /* تصدير ملف إلى الجهاز */
  exportFile(path, suggestedName) {
    return new Promise((resolve, reject) => {
      if (hasBridge()) {
        const t = setTimeout(() => { cleanup(); reject(new Error('timeout')); }, 120000);
        const cleanup = () => { clearTimeout(t); try { delete window.__fsExportCb; } catch (e) { window.__fsExportCb = undefined; } };
        window.__fsExportCb = (r) => {
          cleanup();
          if (r && r.ok) resolve(true);
          else if (r && r.err === 'cancelled') resolve(false);
          else reject(new Error((r && r.err) || 'export failed'));
        };
        window.Android.fsExport(path);
        return;
      }
      this.readB64(path).then(b64 => {
        const blob = new Blob([b64ToBytes(b64)]);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = suggestedName || baseName(path);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        resolve(true);
      }).catch(reject);
    });
  }
};
