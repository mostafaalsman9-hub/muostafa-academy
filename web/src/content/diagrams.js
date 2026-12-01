// رسوم SVG توضيحية مرسومة يدويا لدروس مختارة
// المفتاح: معرف الدرس، القيمة: {فهرس الشريحة: svg}
const C = {
  box: '#1a2340', box2: '#232f52', line: '#3a4a7a', txt: '#e8ecf8', mut: '#9aa7cc',
  acc: '#6aa5ff', green: '#4fd1a5', warn: '#f7b955', red: '#f47070', bg: 'none',
};
function box(x, y, w, h, label, fill = C.box, sub = '') {
  const lines = sub ? `<text x="${x + w / 2}" y="${y + h / 2 - 2}" text-anchor="middle" fill="${C.txt}" font-size="13" font-weight="600">${label}</text><text x="${x + w / 2}" y="${y + h / 2 + 16}" text-anchor="middle" fill="${C.mut}" font-size="11">${sub}</text>`
    : `<text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" fill="${C.txt}" font-size="13" font-weight="600">${label}</text>`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="${C.line}" stroke-width="1.5"/>${lines}`;
}
function arr(x1, y1, x2, y2, label = '', color = C.acc) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2" marker-end="url(#ah${color.slice(1)})"/>` +
    (label ? `<text x="${mx}" y="${my - 6}" text-anchor="middle" fill="${color}" font-size="11">${label}</text>` : '');
}
function defs() {
  return `<defs>${[C.acc, C.green, C.warn, C.red].map(c =>
    `<marker id="ah${c.slice(1)}" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 z" fill="${c}"/></marker>`).join('')}</defs>`;
}
function svg(w, h, body) {
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" xmlns="http://www.w3.org/2000/svg" font-family="inherit">${defs()}${body}</svg>`;
}

export const DIAGRAMS = {
  // كيف يعمل الإنترنت
  'w1': { 0: svg(340, 150,
    box(10, 55, 90, 44, 'متصفحك', C.box, 'العميل') +
    box(235, 15, 95, 36, 'DNS', C.box2) +
    box(235, 95, 95, 44, 'السيرفر', C.box, 'يستضيف الموقع') +
    arr(100, 66, 235, 33, 'ما عنوان الموقع؟') +
    arr(235, 45, 100, 70, 'IP = 1.2.3.4', C.green) +
    arr(100, 85, 235, 110, 'طلب HTTP') +
    arr(235, 125, 100, 95, 'HTML+CSS+JS', C.green)) },
  // fetch
  'w15': { 0: svg(340, 120,
    box(10, 40, 100, 40, 'صفحتك', C.box, 'fetch()') +
    box(230, 40, 100, 40, 'خادم API', C.box) +
    arr(110, 52, 230, 52, 'طلب GET') +
    arr(230, 70, 110, 70, 'رد JSON', C.green)) },
  // تقسيم train/test
  'a14': { 0: svg(340, 130,
    box(10, 15, 320, 34, 'كل البيانات (100%)', C.box2) +
    arr(120, 49, 90, 75) + arr(220, 49, 250, 75) +
    box(20, 78, 190, 40, 'تدريب 80%', C.box, 'النموذج يتعلم منها') +
    box(230, 78, 100, 40, 'اختبار 20%', '#3a2b1a', 'حكم نزيه') +
    `<text x="170" y="14" text-anchor="middle" fill="${C.mut}" font-size="11">خلط عشوائي قبل القسمة</text>`) },
  // شبكة عصبية
  'a15': { 2: svg(340, 170,
    [0, 1, 2].map(i => `<circle cx="45" cy="${45 + i * 45}" r="13" fill="${C.box2}" stroke="${C.line}"/>`).join('') +
    `<text x="45" y="160" text-anchor="middle" fill="${C.mut}" font-size="11">إدخال</text>` +
    [0, 1, 2, 3].map(i => `<circle cx="170" cy="${30 + i * 38}" r="13" fill="${C.box}" stroke="${C.acc}"/>`).join('') +
    `<text x="170" y="160" text-anchor="middle" fill="${C.mut}" font-size="11">طبقة مخفية</text>` +
    `<circle cx="295" cy="80" r="15" fill="${C.box}" stroke="${C.green}" stroke-width="2"/>` +
    `<text x="295" y="160" text-anchor="middle" fill="${C.mut}" font-size="11">إخراج</text>` +
    [0, 1, 2].map(i => [0, 1, 2, 3].map(j => `<line x1="58" y1="${45 + i * 45}" x2="157" y2="${30 + j * 38}" stroke="${C.line}" stroke-width="1"/>`).join('')).join('') +
    [0, 1, 2, 3].map(j => `<line x1="183" y1="${30 + j * 38}" x2="280" y2="80" stroke="${C.line}" stroke-width="1.5"/>`).join('')) },
  // النموذج اللغوي: توقع التالي
  'a17': { 0: svg(340, 110,
    box(10, 35, 60, 34, 'القط', C.box2) + box(76, 35, 60, 34, 'أكل', C.box2) + box(142, 35, 70, 34, 'السمكة', C.box2) +
    arr(212, 52, 250, 52, '؟') +
    box(250, 35, 80, 34, 'لأنه...', '#14332a', 'التوقع التالي') +
    `<text x="170" y="95" text-anchor="middle" fill="${C.mut}" font-size="11">النموذج يزن كل الكلمات السابقة ليتنبأ بالتالية</text>`) },
  // حلقة التحكم المغلقة
  'r10': { 0: svg(340, 140,
    box(125, 10, 90, 34, 'الهدف: 100', C.box2) +
    box(125, 70, 90, 34, 'المتحكم', C.box, 'P / PID') +
    box(255, 70, 75, 34, 'المحرك', C.box) +
    box(10, 70, 75, 34, 'الحساس', '#14332a') +
    arr(170, 44, 170, 70) + arr(215, 87, 255, 87, 'قوة') +
    `<line x1="292" y1="104" x2="292" y2="125" stroke="${C.acc}" stroke-width="2" marker-end="url(#ah6aa5ff)"/>` +
    `<line x1="292" y1="125" x2="47" y2="125" stroke="${C.green}" stroke-width="2"/>` +
    arr(47, 125, 47, 104) +
    arr(85, 87, 125, 87, 'القياس', C.green) +
    `<text x="170" y="138" text-anchor="middle" fill="${C.mut}" font-size="11">خطأ = هدف − قياس، والحلقة تعيد نفسها مئات المرات بالثانية</text>`) },
  // BFS موجة
  'r11': { 1: svg(340, 130,
    [0, 1, 2, 3, 4, 5].map(r => [0, 1, 2, 3, 4, 5, 6, 7].map(c => {
      const wall = (r === 2 && c > 1 && c < 6);
      const d = Math.abs(r - 4) + Math.abs(c - 0);
      const fill = wall ? '#3a2b1a' : (d <= 3 ? '#1a3050' : C.box);
      const t = wall ? '' : (d <= 3 ? `<text x="${20 + c * 40}" y="${25 + r * 26}" text-anchor="middle" fill="${C.acc}" font-size="10">${d}</text>` : '');
      return `<rect x="${2 + c * 40}" y="${8 + r * 26}" width="36" height="22" rx="4" fill="${fill}" stroke="${C.line}" stroke-width="1"/>${t}`;
    }).join('')).join('') +
    `<text x="170" y="125" text-anchor="middle" fill="${C.mut}" font-size="11">الموجة تنتشر من البداية (0) طبقة طبقة؛ الأرقام = المسافة</text>`) },
  // Nginx
  's11': { 0: svg(340, 130,
    box(10, 45, 80, 40, 'الزوار', C.box2) +
    box(140, 45, 80, 40, 'Nginx', '#14332a', '443/80') +
    box(265, 10, 65, 32, 'ملفات ثابتة', C.box) +
    box(265, 85, 65, 32, 'تطبيق بايثون', C.box, ':5000') +
    arr(90, 65, 140, 65, 'HTTPS') +
    arr(220, 55, 265, 30, 'static/') +
    arr(220, 75, 265, 100, 'باقي الطلبات')) },
  // Docker
  's13': { 1: svg(340, 110,
    box(10, 35, 90, 40, 'الصورة', C.box2, 'تطبيق+بيئة') +
    arr(100, 55, 130, 55, 'run') +
    box(130, 15, 60, 30, 'حاوية 1', C.box) + box(130, 60, 60, 30, 'حاوية 2', C.box) +
    box(235, 35, 95, 40, 'Volume', '#3a2b1a', 'بيانات تبقى') +
    arr(190, 40, 235, 48) + arr(190, 72, 235, 62)) },
  // CI/CD
  's16': { 0: svg(340, 100,
    box(5, 30, 72, 34, 'Push', C.box2) +
    box(95, 30, 72, 34, 'اختبارات', C.box) +
    box(185, 30, 60, 34, 'بناء', C.box) +
    box(263, 30, 72, 34, 'نشر', '#14332a') +
    arr(77, 47, 95, 47) + arr(167, 47, 185, 47) + arr(245, 47, 263, 47) +
    `<line x1="131" y1="64" x2="131" y2="82" stroke="${C.red}" stroke-width="2" marker-end="url(#ahf47070)"/>` +
    `<text x="131" y="95" text-anchor="middle" fill="${C.red}" font-size="10">فشل؟ لا نشر</text>`) },
  // webhook vs polling
  'o13': { 0: svg(340, 140,
    box(10, 15, 90, 32, 'بوتك', C.box) + box(240, 15, 90, 32, 'تيليجرام', C.box2) +
    arr(100, 25, 240, 25, 'جديد؟', C.warn) + arr(240, 38, 100, 38, 'لا/نعم', C.warn) +
    `<text x="170" y="62" text-anchor="middle" fill="${C.warn}" font-size="11">Polling: أنت تسأل كل لحظة</text>` +
    box(10, 80, 90, 32, 'خادمك', C.box) + box(240, 80, 90, 32, 'تيليجرام', C.box2) +
    arr(240, 96, 100, 96, 'رسالة فورية', C.green) +
    `<text x="170" y="132" text-anchor="middle" fill="${C.green}" font-size="11">Webhook: هو يطرق بابك فور وصولها</text>`) },
  // GIL
  'v6': { 1: svg(340, 120,
    box(10, 15, 95, 30, 'خيط 1', C.box) + box(10, 50, 95, 30, 'خيط 2', C.box) + box(10, 85, 95, 30, 'خيط 3', C.box) +
    arr(105, 30, 165, 30) + arr(105, 65, 165, 55) + arr(105, 100, 165, 80) +
    box(165, 40, 80, 40, 'GIL 🔒', '#3a2b1a', 'قفل واحد') +
    arr(245, 60, 285, 60) +
    box(285, 40, 48, 40, 'CPU', C.box2) +
    `<text x="170" y="112" text-anchor="middle" fill="${C.mut}" font-size="11">خيط واحد ينفذ بايثون في كل لحظة؛ الباقي ينتظر القفل</text>`) },
  // git
  'e12': { 0: svg(340, 130,
    box(10, 45, 85, 40, 'مجلد العمل', C.box2) +
    box(128, 45, 85, 40, 'المنطقة المؤقتة', C.box, 'git add') +
    box(246, 45, 85, 40, 'المستودع', '#14332a', 'git commit') +
    arr(95, 60, 128, 60, 'add') + arr(213, 60, 246, 60, 'commit') +
    arr(246, 80, 128, 80, 'checkout', C.warn) +
    `<text x="170" y="115" text-anchor="middle" fill="${C.mut}" font-size="11">ثلاث مناطق: عدّل، جهّز، ثم احفظ اللقطة</text>`) },
  // بنية طبقات التطبيق
  'v14': { 0: svg(340, 150,
    box(60, 8, 220, 28, 'الواجهة: تعرض وتستقبل', '#1a3050') +
    box(60, 44, 220, 28, 'المنطق: قواعد العمل', C.box) +
    box(60, 80, 220, 28, 'البيانات: تخزين واسترجاع', '#3a2b1a') +
    arr(170, 36, 170, 44) + arr(170, 72, 170, 80) +
    `<line x1="45" y1="8" x2="45" y2="108" stroke="${C.red}" stroke-width="2"/>` +
    `<text x="38" y="62" text-anchor="middle" fill="${C.red}" font-size="10" transform="rotate(-90 38 62)">لا تتجاوز طبقة لأختها</text>` +
    `<text x="170" y="138" text-anchor="middle" fill="${C.mut}" font-size="11">كل طبقة تعرف التي تحتها فقط: تغيير القاعدة لا يكسر الواجهة</text>`) },
  // معمارية DNS→HTTPS
  's14': { 0: svg(340, 110,
    box(10, 35, 60, 36, 'مهاجم', '#3a1a1a') +
    box(140, 35, 70, 36, 'جدار ناري', '#3a2b1a', 'ufw') +
    box(255, 35, 75, 36, 'SSH بمفتاح', '#14332a') +
    arr(70, 53, 140, 53, 'محاولة') +
    `<line x1="150" y1="40" x2="150" y2="70" stroke="${C.red}" stroke-width="3"/>` +
    `<text x="140" y="90" text-anchor="middle" fill="${C.red}" font-size="10">مرفوض: منفذ مغلق</text>`) },
  // مسار تعلم: من مبتدئ لمهندس
  'v15': { 3: svg(340, 100,
    box(5, 30, 75, 34, 'أساسيات', C.box2) +
    box(92, 30, 75, 34, 'احتراف لغة', C.box) +
    box(179, 30, 75, 34, 'أدوات مهندس', C.box) +
    box(266, 30, 70, 34, 'مشاريع', '#14332a') +
    arr(80, 47, 92, 47) + arr(167, 47, 179, 47) + arr(254, 47, 266, 47) +
    `<text x="170" y="88" text-anchor="middle" fill="${C.mut}" font-size="11">أنت هنا: كل مسار يبني على الذي قبله</text>`) },
  // كاش
  's17': { 1: svg(340, 120,
    box(10, 40, 70, 36, 'تطبيقك', C.box) +
    box(130, 8, 80, 32, 'كاش Redis', '#14332a', 'ذاكرة سريعة') +
    box(130, 72, 80, 32, 'قاعدة البيانات', C.box, 'أبطأ') +
    arr(80, 45, 130, 25, '1. اسأل الكاش') +
    `<line x1="130" y1="32" x2="95" y2="50" stroke="${C.green}" stroke-width="2" marker-end="url(#ah4fd1a5)"/>` +
    `<text x="103" y="35" text-anchor="middle" fill="${C.green}" font-size="10">موجودة ✓ فورية</text>` +
    arr(80, 62, 130, 85, '2. غائبة؟ اسأل القاعدة', C.warn) +
    `<text x="170" y="112" text-anchor="middle" fill="${C.mut}" font-size="10">ثم خزن النسخة في الكاش للطلبات القادمة</text>`) },
  // رؤية: صورة كمصفوفة
  'a18': { 0: svg(340, 120,
    box(10, 20, 100, 70, '🖼️ صورة', C.box2) +
    arr(110, 55, 150, 55, '=أرقام') +
    [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => {
      const v = (r > 0 && r < 3 && c > 0 && c < 3) ? 255 : 0;
      return `<rect x="${152 + c * 44}" y="${12 + r * 24}" width="40" height="20" rx="3" fill="${v ? '#3d5a99' : C.box}" stroke="${C.line}"/><text x="${172 + c * 44}" y="${26 + r * 24}" text-anchor="middle" fill="${C.txt}" font-size="10">${v}</text>`;
    }).join('')).join('')) },
  // embeddings
  'a16': { 2: svg(340, 130,
    `<circle cx="90" cy="45" r="4" fill="${C.acc}"/><text x="90" y="35" text-anchor="middle" fill="${C.txt}" font-size="11">ملك</text>` +
    `<circle cx="120" cy="65" r="4" fill="${C.acc}"/><text x="120" y="82" text-anchor="middle" fill="${C.txt}" font-size="11">ملكة</text>` +
    `<circle cx="240" cy="95" r="4" fill="${C.green}"/><text x="240" y="112" text-anchor="middle" fill="${C.txt}" font-size="11">تفاحة</text>` +
    `<circle cx="265" cy="80" r="4" fill="${C.green}"/><text x="265" y="72" text-anchor="middle" fill="${C.txt}" font-size="11">برتقالة</text>` +
    `<circle cx="180" cy="30" r="4" fill="${C.warn}"/><text x="180" y="20" text-anchor="middle" fill="${C.txt}" font-size="11">سيارة</text>` +
    `<text x="170" y="125" text-anchor="middle" fill="${C.mut}" font-size="11">كل كلمة نقطة؛ المتقارب معنى يتقارب مكانا</text>`) },
  // بوت: معمارية كاملة
  'o14': { 1: svg(340, 130,
    box(10, 50, 70, 34, 'المستخدمون', C.box2) +
    box(125, 50, 80, 34, 'تيليجرام', C.box) +
    box(245, 10, 85, 30, 'بوتك على VPS', '#14332a') +
    box(245, 88, 85, 30, 'قاعدة البيانات', C.box) +
    arr(80, 67, 125, 67, 'رسائل') +
    arr(205, 60, 245, 30, 'webhook') +
    arr(287, 40, 287, 88, 'حفظ') +
    `<line x1="262" y1="10" x2="312" y2="10" stroke="${C.green}" stroke-width="2"/>` +
    `<text x="287" y="5" text-anchor="middle" fill="${C.green}" font-size="10">systemd يراقبه 24/7</text>`) },
  // HTML DOM tree
  'w14': { 0: svg(340, 140,
    box(130, 8, 80, 26, 'html', C.box2) +
    box(60, 46, 70, 26, 'head', C.box) + box(210, 46, 70, 26, 'body', C.box) +
    box(190, 84, 50, 26, 'h1', '#14332a') + box(250, 84, 50, 26, 'p', '#14332a') +
    arr(150, 34, 95, 46) + arr(190, 34, 245, 46) + arr(232, 72, 215, 84) + arr(258, 72, 275, 84) +
    `<text x="170" y="132" text-anchor="middle" fill="${C.mut}" font-size="11">صفحتك شجرة: JavaScript يمشي فيها ويغير أي عقدة</text>`) },
};

// دمج الرسوم في الدروس
export function attachDiagrams(tracks) {
  for (const t of tracks) {
    for (const l of t.lessons) {
      const d = DIAGRAMS[l.id];
      if (!d) continue;
      for (const [idx, svgStr] of Object.entries(d)) {
        const i = Number(idx);
        if (l.slides[i]) l.slides[i].diagram = svgStr;
      }
    }
  }
}
