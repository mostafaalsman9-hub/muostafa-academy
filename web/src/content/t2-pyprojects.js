// مشاريع بايثون تطبيقية — 12 مشروعا كاملا قابلا للتشغيل
export const PYPROJECTS = {
  id: 'pyprojects', title: 'مشاريع بايثون تطبيقية', icon: '🛠', color: '#ef6c00',
  desc: '12 مشروعا كاملا من الصفر: ملفات، JSON، OOP، تحليل نصوص، ألعاب، Flask — شغلها وعدلها',
  lessons: [
    {
      id: 'pr1', title: 'مشروع: محلل نصوص', mins: 6, kw: 'مشروع نصوص عد كلمات تحليل',
      slides: [
        { h: 'الفكرة والمتطلبات',
          p: 'برنامج يقرأ نصا ويخرج تقريرا: عدد الكلمات، أكثرها تكرارا، متوسط طول الكلمة، أطول كلمة. مهارات: نصوص، قواميس، دوال، تنسيق مخرجات.' },
        { h: 'الكود الكامل',
          code: { lang: 'python', text: 'from collections import Counter\n\ndef analyze(text):\n    words = text.split()\n    counts = Counter(words)\n    print("عدد الكلمات:", len(words))\n    print("كلمات فريدة:", len(counts))\n    print("الأكثر تكرارا:", counts.most_common(3))\n    longest = max(words, key=len)\n    print("أطول كلمة:", longest, "-", len(longest), "حرفا")\n    print("متوسط الطول:", round(sum(map(len, words)) / len(words), 1))\n\nsample = "بايثون لغة قوية وبايثون سهلة ومن يتقن بايثون يفتح أبوابا كثيرة في البرمجة والذكاء الاصطناعي"\nanalyze(sample)' } },
        { h: 'تدريبات للتوسع',
          list: ['اقرأ النص من ملف بدل متغير', 'تجاهل كلمات الوقف (في، من، على) قبل العد', 'احفظ التقرير في ملف JSON', 'أضف رسم شريطي نصي بعلامات # لأعلى 5 كلمات'] },
      ],
      quiz: [
        { q: 'أي مكتبة تسهل عد التكرارات؟', o: ['math', 'collections.Counter', 'os', 'sys'], a: 1, why: 'Counter مبنية خصيصا لعد العناصر وتعطي most_common جاهزة.' },
        { q: 'ماذا يحدث عند استدعاء complete برقم خارج النطاق؟', o: ['ينهار البرنامج', 'لا شيء بفضل فحص الحدود', 'يحذف الكل', 'يعيد التشغيل'], a: 1, why: 'الفحص 1 <= n <= len يحمي من أرقام غير صالحة.' },
      ],
    },
    {
      id: 'pr2', title: 'مشروع: مدير مهام بملف JSON', mins: 7, kw: 'مشروع todo مهام json ملفات',
      slides: [
        { h: 'التصميم',
          p: 'قائمة مهام تُحفظ في ملف: إضافة، إنجاز، حذف، عرض. مهارات: قوائم وقواميس، JSON، معالجة أخطاء، تقسيم دوال.' },
        { h: 'الكود الكامل',
          code: { lang: 'python', text: 'import json\nfrom pathlib import Path\n\nFILE = Path("/tmp/todo.json")\n\ndef load():\n    if FILE.exists():\n        return json.loads(FILE.read_text(encoding="utf-8"))\n    return []\n\ndef save(tasks):\n    FILE.write_text(json.dumps(tasks, ensure_ascii=False, indent=2), encoding="utf-8")\n\ndef add(title):\n    tasks = load()\n    tasks.append({"title": title, "done": False})\n    save(tasks)\n\ndef complete(n):\n    tasks = load()\n    if 1 <= n <= len(tasks):\n        tasks[n-1]["done"] = True\n        save(tasks)\n\ndef show():\n    for i, t in enumerate(load(), 1):\n        mark = "✔" if t["done"] else "○"\n        print(mark, i, t["title"])\n\nadd("مراجعة درس الخوارزميات")\nadd("بناء مشروع جيت هب")\ncomplete(1)\nshow()' } },
        { h: 'تدريبات للتوسع',
          list: ['أضف أولوية (عالي/عادي) ورتب العرض بها', 'أضف تاريخ استحقاق وتنبيه للمتأخر', 'دالة delete مع تأكيد', 'حوّله لواجهة أوامر بـ input() وقائمة خيارات'] },
      ],
      quiz: [
        { q: 'لماذا نفصل load/save في دوال؟', o: ['شكل', 'كل تغيير يمر بمسار واحد موثوق ولا يتكرر كود الملفات', 'سرعة', 'لا سبب'], a: 1, why: 'فصل القراءة والكتابة يمنع تناقض الحالة ويسهل تغيير التخزين لاحقا.' },
        { q: 'ماذا يمثل "#" * (amt // 30)؟', o: ['خطأ', 'رسم شريطي نصي متناسب مع المبلغ', 'ضرب نص عشوائي', 'تعليق'], a: 1, why: 'تكرار النص يبني شريطا طوله يعكس القيمة — تصور بلا مكتبات.' },
      ],
    },
    {
      id: 'pr3', title: 'مشروع: محلل مصاريف', mins: 7, kw: 'مشروع مصاريف csv ميزانية تقرير',
      slides: [
        { h: 'الفكرة',
          p: 'سجل مصاريفك في CSV وتقارير فورية: إجمالي، حسب الفئة، أكبر مصروف، متوسط يومي. مهارات: CSV، قواميس، تاريخ، تنسيق أرقام.' },
        { h: 'الكود الكامل',
          code: { lang: 'python', text: 'import csv\nfrom collections import defaultdict\n\nrows = [\n    ["2026-11-28", "طعام", 120],\n    ["2026-11-28", "مواصلات", 35],\n    ["2026-11-29", "طعام", 90],\n    ["2026-11-29", "تعليم", 300],\n    ["2026-11-30", "مواصلات", 40],\n    ["2026-11-30", "طعام", 110],\n]\nwith open("/tmp/exp.csv", "w", newline="", encoding="utf-8") as f:\n    csv.writer(f).writerows([["date", "cat", "amount"]] + rows)\n\nby_cat = defaultdict(int)\ntotal = 0\ndays = set()\nwith open("/tmp/exp.csv", encoding="utf-8") as f:\n    for r in csv.DictReader(f):\n        amt = int(r["amount"])\n        by_cat[r["cat"]] += amt\n        total += amt\n        days.add(r["date"])\n\nprint("الإجمالي:", total, "جنيه")\nprint("المتوسط اليومي:", round(total / len(days)))\nfor cat, amt in sorted(by_cat.items(), key=lambda x: -x[1]):\n    bar = "#" * (amt // 30)\n    print(cat.ljust(10), str(amt).rjust(5), bar)' } },
        { h: 'تدريبات للتوسع',
          list: ['حدد ميزانية شهرية ونبّه عند تجاوز 80%', 'قارن شهرا بشهر', 'صدّر الرسم الحقيقي بـ matplotlib من المحرر', 'أضف فئات مخصصة من ملف إعدادات'] },
      ],
      quiz: [
        { q: 'أي بنية أنسب لتجميع مبالغ حسب الفئة؟', o: ['قائمة', 'defaultdict(int)', 'مجموعة', 'tuple'], a: 1, why: 'defaultdict يبدأ العد من صفر تلقائيا لكل فئة جديدة.' },
        { q: 'ماذا تضمن حلقة while في generate؟', o: ['السرعة', 'احتواء الكلمة على كل فئات الحروف المطلوبة', 'طولا أكبر', 'العشوائية'], a: 1, why: 'تعيد التوليد حتى تتحقق شروط القوة الدنيا.' },
      ],
    },
    {
      id: 'pr4', title: 'مشروع: مولد وفاحص كلمات المرور', mins: 6, kw: 'مشروع كلمة مرور secrets أمان قوة',
      slides: [
        { h: 'الكود الكامل',
          code: { lang: 'python', text: 'import secrets\nimport string\n\ndef generate(length=16):\n    alphabet = string.ascii_letters + string.digits + "!@#$%^&*"\n    # نضمن وجود نوع من كل فئة على الأقل\n    while True:\n        pw = "".join(secrets.choice(alphabet) for _ in range(length))\n        if (any(c.islower() for c in pw) and any(c.isupper() for c in pw)\n                and any(c.isdigit() for c in pw) and any(c in "!@#$%^&*" for c in pw)):\n            return pw\n\ndef strength(pw):\n    score = 0\n    score += min(len(pw), 12) // 3\n    score += any(c.isupper() for c in pw)\n    score += any(c.isdigit() for c in pw)\n    score += any(c in "!@#$%^&*" for c in pw)\n    levels = ["ضعيفة", "ضعيفة", "متوسطة", "جيدة", "قوية", "ممتازة"]\n    return levels[min(score, 5)]\n\npw = generate(14)\nprint("مولدة:", pw)\nprint("قوتها:", strength(pw))\nprint("123456 :", strength("123456"))' } },
        { h: 'لماذا secrets وليس random؟',
          warn: 'random مصمم للمحاكاة وقابل للتنبؤ. secrets يستخدم مولد عشوائية نظام التشغيل المخصص للأغراض الأمنية.' },
        { h: 'تدريبات للتوسع',
          list: ['خيار بلا رموز للمواقع التي ترفضها', 'احسب الإنتروبيا: length × log2(hجم الأبجدية)', 'افحص الكلمة ضد قائمة الأكثر شيوعا', 'اعمل مدير كلمات مرور مشفرا كاملا (تحدي)'] },
      ],
      quiz: [
        { q: 'لماذا secrets.choice بدل random.choice؟', o: ['أسرع', 'عشوائية آمنة غير قابلة للتنبؤ مناسبة للأمن', 'أقصر', 'لا فرق'], a: 1, why: 'random قابل للتنبؤ بمعرفة البذرة؛ secrets مبني على عشوائية النظام.' },
        { q: 'متى تفضل BeautifulSoup على HTMLParser؟', o: ['دائما', 'للزحف الجاد: واجهة أبسط وبحث جاهز', 'أبدا', 'للصور فقط'], a: 1, why: 'BeautifulSoup تختصر التحليل لسطور قليلة معقدة الأداء.' },
      ],
    },
    {
      id: 'pr5', title: 'مشروع: قارئ عناوين HTML', mins: 6, kw: 'مشروع html parsing تحليل صفحات',
      slides: [
        { h: 'تحليل HTML بدون مكتبات خارجية',
          code: { lang: 'python', text: 'from html.parser import HTMLParser\n\nclass TitleParser(HTMLParser):\n    def __init__(self):\n        super().__init__()\n        self.in_title = False\n        self.title = ""\n        self.links = []\n        self.headings = []\n        self._in_h = False\n    def handle_starttag(self, tag, attrs):\n        if tag == "title": self.in_title = True\n        if tag in ("h1", "h2"): self._in_h = True\n        if tag == "a":\n            for k, v in attrs:\n                if k == "href": self.links.append(v)\n    def handle_endtag(self, tag):\n        if tag == "title": self.in_title = False\n        if tag in ("h1", "h2"): self._in_h = False\n    def handle_data(self, data):\n        if self.in_title: self.title += data\n        if self._in_h: self.headings.append(data.strip())\n\nhtml = """<html><head><title>أكاديمية مصطفى</title></head>\n<body><h1>تعلم البرمجة</h1><h2>بايثون</h2>\n<a href="/lessons">الدروس</a><a href="/editor">المحرر</a></body></html>"""\n\np = TitleParser()\np.feed(html)\nprint("العنوان:", p.title)\nprint("العناوين الرئيسية:", p.headings)\nprint("الروابط:", p.links)' } },
        { h: 'مع صفحة حقيقية',
          code: { lang: 'python', text: 'import urllib.request\n\n# مع إنترنت:\n# html = urllib.request.urlopen("https://docs.python.org").read().decode()\n# ثم p.feed(html) كما في الشريحة السابقة\nprint("نفس المحلل يعمل على أي صفحة تنزلها")' },
          tip: 'للزحف الجاد: مكتبة BeautifulSoup أسهل بكثير: soup.find_all("a").' },
        { h: 'تدريبات للتوسع',
          list: ['استخرج كل الصور src وعدها', 'اكشف اللغة من وسم html lang', 'قارن سرعة parser بـ BeautifulSoup', 'اجمع عناوين أخبار من صفحة واحفظها CSV'] },
      ],
      quiz: [
        { q: 'ما نمط عمل HTMLParser؟', o: ['يحمل كل شيء للذاكرة', 'أحداث: يستدعي دوالك عند كل وسم يقابله', 'يرسم الصفحة', 'يشغل جافاسكريبت'], a: 1, why: 'محلل تدفقي: handle_starttag وhandle_data تستدعى أثناء القراءة.' },
        { q: 'في score_guess ماذا تعني ~؟', o: ['خطأ', 'الحرف موجود لكن في موضع آخر', 'حرف صحيح بمكانه', 'غير موجود'], a: 1, why: 'ثلاث حالات: مكان صحيح ✓، موجود بغير مكانه ~، غائب ✗.' },
      ],
    },
    {
      id: 'pr6', title: 'مشروع: لعبة كلمة السر', mins: 6, kw: 'مشروع لعبة تخمين منطق حلقات',
      slides: [
        { h: 'لعبة تخمين بأسلوب Wordle',
          code: { lang: 'python', text: 'def score_guess(secret, guess):\n    # ✓ حرف صحيح بمكانه، ~ موجود بمكان آخر، ✗ غير موجود\n    result = []\n    for i, ch in enumerate(guess):\n        if ch == secret[i]:\n            result.append("✓")\n        elif ch in secret:\n            result.append("~")\n        else:\n            result.append("✗")\n    return "".join(result)\n\nsecret = "كتاب"\nfor guess in ["قلمم", "كتات", "كتاب"]:\n    if len(guess) == len(secret):\n        print(guess, "→", score_guess(secret, guess))' },
          p: 'منطق اللعبة معزول في دالة نقية: سهل الاختبار وإعادة الاستخدام في أي واجهة.' },
        { h: 'لعبة أرقام كاملة بمحاولات',
          code: { lang: 'python', text: 'def play_round(secret, guesses):\n    for attempt, g in enumerate(guesses, 1):\n        if g == secret:\n            return "فزت في المحاولة " + str(attempt)\n        hint = "أعلى" if g < secret else "أقل"\n        print("محاولة", attempt, ":", g, "— الرقم", hint)\n    return "خسرت! كان " + str(secret)\n\nprint(play_round(42, [50, 25, 37, 42]))' },
          tip: 'في لعبة حقيقية استبدل القائمة بـ input() داخل while مع عداد محاولات.' },
        { h: 'تدريبات للتوسع',
          list: ['بحث ثنائي: الكمبيوتر يخمن رقمك في 7 محاولات', 'قائمة كلمات عربية من ملف واختيار عشوائي', 'نظام نقاط يقل مع المحاولات', 'واجهة رسومية لاحقا بـ HTML في المحرر'] },
      ],
      quiz: [
        { q: 'لماذا نعزل منطق اللعبة في دالة نقية؟', o: ['للسرعة', 'يسهل اختباره وإعادة استخدامه مع أي واجهة', 'للتشفير', 'لا سبب'], a: 1, why: 'فصل المنطق عن الإدخال والإخراج أساس تصميم قابل للاختبار.' },
        { q: 'ماذا لو أدخل المستخدم تعبيرا ناقصا مثل "5 +"؟', o: ['يعمل عادي', 'خطأ فهرسة — يلزم فحص بنية المدخلات', 'يعطي صفرا', 'يتجاهله'], a: 1, why: 'المحلل يفترض أزواج عملية/رقم؛ المدخلات السيئة تحتاج تحققا.' },
      ],
    },
    {
      id: 'pr7', title: 'مشروع: آلة حاسبة بمحلل تعبيرات', mins: 7, kw: 'مشروع آلة حاسبة parser تقييم تعبيرات',
      slides: [
        { h: 'بناء محلل بسيط: أولوية العمليات',
          code: { lang: 'python', text: 'def evaluate(expr):\n    tokens = expr.split()\n    # أولا الضرب والقسمة\n    stack = [float(tokens[0])]\n    i = 1\n    while i < len(tokens):\n        op, num = tokens[i], float(tokens[i+1])\n        if op == "*":\n            stack.append(stack.pop() * num)\n        elif op == "/":\n            stack.append(stack.pop() / num)\n        else:\n            stack.append(op)\n            stack.append(num)\n        i += 2\n    # ثم الجمع والطرح\n    result = stack[0]\n    i = 1\n    while i < len(stack):\n        op, num = stack[i], stack[i+1]\n        result = result + num if op == "+" else result - num\n        i += 2\n    return result\n\nprint(evaluate("2 + 3 * 4"))       # 14 وليس 20\nprint(evaluate("10 / 4 + 6 * 2"))  # 14.5' },
          p: 'مرحلتان: الأولى تطوي الضرب والقسمة، والثانية تجمع وتطرح — هكذا نحترم الأولوية.' },
        { h: 'مقارنة مع eval (في بيئة آمنة فقط)',
          code: { lang: 'python', text: 'expr = "2 + 3 * 4"\nprint(eval(expr))\n\n# eval أسرع للنماذج لكنه ينفذ أي كود — للتعلم فقط\n# محللنا أعلاه آمن: يقبل أرقاما وعمليات فقط\nprint("محللنا يحمينا من مدخلات خبيثة")' },
          warn: 'تذكر درس v11: لا eval مع مدخلات مستخدمين حقيقيين أبدا.' },
        { h: 'تدريبات للتوسع',
          list: ['أضف الأقواس بعودية', 'أضف الأس ^ قبل الضرب', 'معالجة أخطاء: قسمة على صفر وتعبير ناقص', 'حوّله لآلة حاسبة رسومية في محرر HTML'] },
      ],
      quiz: [
        { q: 'لماذا مرحلتان في المحلل؟', o: ['للجمال', 'لفرض أولوية الضرب والقسمة على الجمع والطرح', 'للسرعة', 'لا سبب'], a: 1, why: 'طي العمليات الأعلى أولوية أولا يجعل 2+3*4 تعطي 14.' },
        { q: 'كيف تضيف حدا أقصى 3 كتب للعضو؟', o: ['داخل Book', 'فحص len(member.borrowed) في Library.borrow قبل الإعارة', 'في print', 'لا يمكن'], a: 1, why: 'قواعد الاستعارة من مسؤولية المكتبة المديرة.' },
      ],
    },
    {
      id: 'pr8', title: 'مشروع: نظام مكتبة OOP', mins: 7, kw: 'مشروع مكتبة oop كلاس استعارة',
      slides: [
        { h: 'النمذجة أولا',
          p: 'كيانات: كتاب (عنوان، مؤلف، متاح؟)، عضو (اسم، كتب مستعارة)، مكتبة (تدير الاثنين). العلاقات تحدد أين يعيش كل منطق.' },
        { h: 'الكود الكامل',
          code: { lang: 'python', text: 'from dataclasses import dataclass, field\n\n@dataclass\nclass Book:\n    title: str\n    author: str\n    available: bool = True\n\n@dataclass\nclass Member:\n    name: str\n    borrowed: list = field(default_factory=list)\n\nclass Library:\n    def __init__(self):\n        self.books = []\n    def add_book(self, book):\n        self.books.append(book)\n    def borrow(self, member, title):\n        for b in self.books:\n            if b.title == title and b.available:\n                b.available = False\n                member.borrowed.append(title)\n                return "تمت الاستعارة: " + title\n        return "غير متاح حاليا"\n    def return_book(self, member, title):\n        member.borrowed.remove(title)\n        for b in self.books:\n            if b.title == title:\n                b.available = True\n        return "تم الإرجاع"\n    def status(self):\n        for b in self.books:\n            print(("متاح " if b.available else "معار "), b.title, "-", b.author)\n\nlib = Library()\nlib.add_book(Book("مدخل بايثون", "أحمد"))\nlib.add_book(Book("فن الخوارزميات", "سارة"))\nm = Member("مصطفى")\nprint(lib.borrow(m, "فن الخوارزميات"))\nprint(lib.borrow(m, "فن الخوارزميات"))\nlib.status()\nprint(lib.return_book(m, "فن الخوارزميات"))' } },
        { h: 'تدريبات للتوسع',
          list: ['حد أقصى 3 كتب للعضو مع رسالة رفض', 'غرامة تأخير بتاريخ استحقاق', 'احفظ الحالة في JSON عند كل تغيير', 'ابحث بالعنوان الجزئي أو المؤلف'] },
      ],
      quiz: [
        { q: 'أين يعيش منطق "هل الكتاب متاح"؟', o: ['في Member', 'في Book كحالة وفي Library كقواعد استعارة', 'في main', 'في print'], a: 1, why: 'البيانات مع كيانها وقواعد العمل في الكائن المدير — فصل المسؤوليات.' },
        { q: 'كم إزاحة ممكنة في شيفرة قيصر الإنجليزية؟', o: ['10', '26', '100', 'لا نهائية'], a: 1, why: 'الأبجدية 26 حرفا فالإزاحات الفعالة 26 فقط — فضاء مفاتيح ضئيل.' },
      ],
    },
    {
      id: 'pr9', title: 'مشروع: تشفير قيصر وكسره', mins: 6, kw: 'مشروع تشفير قيصر تردد حروف',
      slides: [
        { h: 'شيفرة قيصر: إزاحة الحروف',
          code: { lang: 'python', text: 'def caesar(text, shift):\n    result = []\n    for ch in text:\n        if "a" <= ch <= "z":\n            result.append(chr((ord(ch) - 97 + shift) % 26 + 97))\n        else:\n            result.append(ch)\n    return "".join(result)\n\nsecret = caesar("attack at dawn", 3)\nprint("مشفر:", secret)\nprint("مفكوك:", caesar(secret, -3))' } },
        { h: 'كسرها بتحليل التردد',
          code: { lang: 'python', text: 'from collections import Counter\n\ndef caesar(text, shift):\n    result = []\n    for ch in text:\n        if "a" <= ch <= "z":\n            result.append(chr((ord(ch) - 97 + shift) % 26 + 97))\n        else:\n            result.append(ch)\n    return "".join(result)\n\ndef crack(cipher):\n    # e أكثر حرف إنجليزي شيوعا؛ نجرب كل الإزاحات\n    best, best_shift = "", 0\n    freq = Counter(c for c in cipher if c.isalpha())\n    most = freq.most_common(1)[0][0]\n    best_shift = (ord(most) - ord("e")) % 26\n    return caesar(cipher, -best_shift), best_shift\n\ntext, shift = crack("wklv lv d vhfuhw phvvdjh")\nprint("الإزاحة المكتشفة:", shift)\nprint("النص:", text)' },
          p: 'التحليل الإحصائي يكسر التشفير البسيط — لهذا ولّى عصر هذه الشيفرات.' },
        { h: 'تدريبات للتوسع',
          list: ['شفرة Vigenère بكلمة مفتاح', 'ادعم الحروف العربية بقائمة يونيكود', 'قارن ترددات نص عربي حقيقي', 'هذا تاريخي تعليمي فقط — الأمان الحديث: درس v11'] },
      ],
      quiz: [
        { q: 'لماذا تكسر شيفرة قيصر بسهولة؟', o: ['قديمة', '25 إزاحة ممكنة فقط وتحليل التردد يكشفها إحصائيا', 'لأنها نصية', 'لا تكسر'], a: 1, why: 'فضاء المفاتيح ضئيل واللغة لها بصمة إحصائية ثابتة.' },
        { q: 'ماذا يقيس statistics.stdev؟', o: ['المتوسط', 'تشتت القيم حول المتوسط', 'أكبر قيمة', 'عدد القيم'], a: 1, why: 'الانحراف المعياري يخبرك كم تتباعد الدرجات عن مركزها.' },
      ],
    },
    {
      id: 'pr10', title: 'مشروع: دفتر درجات بإحصاءات', mins: 6, kw: 'مشروع درجات إحصاء statistics طلاب',
      slides: [
        { h: 'الكود الكامل',
          code: { lang: 'python', text: 'import statistics\n\ngrades = {\n    "سارة": [90, 85, 92],\n    "محمد": [70, 75, 68],\n    "علي": [95, 88, 91],\n}\n\ndef report(grades):\n    all_scores = [s for scores in grades.values() for s in scores]\n    print("عدد الطلاب:", len(grades))\n    print("متوسط الفصل:", round(statistics.mean(all_scores), 1))\n    print("الوسيط:", statistics.median(all_scores))\n    print("الانحراف المعياري:", round(statistics.stdev(all_scores), 1))\n    print()\n    ranked = sorted(grades.items(),\n                    key=lambda kv: -statistics.mean(kv[1]))\n    for i, (name, scores) in enumerate(ranked, 1):\n        avg = statistics.mean(scores)\n        grade = "ممتاز" if avg >= 85 else "جيد جدا" if avg >= 75 else "مقبول"\n        print(i, name, round(avg, 1), grade)\n\nreport(grades)' } },
        { h: 'قراءة الانحراف المعياري',
          p: 'انحراف صغير = درجات متقاربة حول المتوسط. انحراف كبير = تفاوت واسع. نفس المتوسط قد يخفي قصتين مختلفتين تماما — لا تعتمد على المتوسط وحده أبدا.' },
        { h: 'تدريبات للتوسع',
          list: ['وزن مختلف لكل اختبار (النهائي 50%)', 'اكتشف الطلاب المتدهورين: آخر درجة أقل من متوسطهم بـ10', 'صدّر تقرير PDF لاحقا بمكتبة reportlab', 'ارسم توزيع الدرجات بـ matplotlib من المحرر'] },
      ],
      quiz: [
        { q: 'متوسطان متساويان وانحرافان مختلفان، ماذا يعني؟', o: ['لا شيء', 'توزيعان مختلفان: متقارب أو متباعد حول المركز', 'خطأ حسابي', 'بيانات ناقصة'], a: 1, why: 'الانحراف المعياري يقيس التشتت وهو قصة مستقلة عن المتوسط.' },
        { q: 'لماذا نتخطى المجلدات بـ is_dir؟', o: ['للسرعة', 'حتى لا نحرك المجلدات نفسها ونكسر البنية', 'خطأ برمجي', 'للحجم'], a: 1, why: 'ننظم الملفات فقط؛ نقل مجلد داخل آخر قد يدمر التصنيف.' },
      ],
    },
    {
      id: 'pr11', title: 'مشروع: منظم مجلد التنزيلات', mins: 6, kw: 'مشروع ملفات تنظيم os shutil أتمتة',
      slides: [
        { h: 'الكود الكامل',
          code: { lang: 'python', text: 'from pathlib import Path\nimport shutil\n\nRULES = {\n    "صور": [".jpg", ".png", ".gif"],\n    "مستندات": [".pdf", ".docx", ".txt"],\n    "موسيقى": [".mp3", ".wav"],\n    "فيديو": [".mp4", ".mkv"],\n}\n\ndef organize(folder):\n    folder = Path(folder)\n    moved = 0\n    for f in folder.iterdir():\n        if f.is_dir():\n            continue\n        for cat, exts in RULES.items():\n            if f.suffix.lower() in exts:\n                dest = folder / cat\n                dest.mkdir(exist_ok=True)\n                shutil.move(str(f), str(dest / f.name))\n                moved += 1\n                print(f.name, "→", cat)\n                break\n    print("نقل", moved, "ملفا")\n\n# تجربة آمنة في مجلد مؤقت\nimport tempfile\ntest = Path(tempfile.mkdtemp())\nfor name in ["pic.jpg", "doc.pdf", "song.mp3", "movie.mp4", "script.py"]:\n    (test / name).touch()\norganize(test)' } },
        { h: 'قبل التشغيل على مجلد حقيقي',
          warn: 'أي أتمتة تحرك ملفات: جرب على نسخة أولا، واطبع ما سيحدث (وضع معاينة dry-run) قبل التنفيذ الفعلي.' },
        { h: 'تدريبات للتوسع',
          list: ['وضع --dry-run يطبع بلا نقل', 'قواعد من ملف إعدادات JSON', 'جدولة يومية بـ schedule (درس o9)', 'تعامل مع تكرار الأسماء بإلحاق رقم'] },
      ],
      quiz: [
        { q: 'ما أهم قاعدة قبل أتمتة نقل ملفات؟', o: ['السرعة', 'معاينة جافة ونسخة تجريبية قبل اللمس الفعلي', 'التشفير', 'الضغط'], a: 1, why: 'خطأ في القواعد قد يشتت مئات الملفات؛ المعاينة تجعل الخطأ رخيصا.' },
        { q: 'ماذا يعيد request.get_json؟', o: ['نصا خاما', 'قاموسا من جسم الطلب بصيغة JSON', 'ملفا', 'كود حالة'], a: 1, why: 'get_json يحول جسم الطلب JSON لقاموس بايثون جاهز.' },
      ],
    },
    {
      id: 'pr12', title: 'مشروع التخرج: مدونة Flask كاملة', mins: 8, kw: 'مشروع flask مدونة ويب تخرج تطبيق',
      slides: [
        { h: 'المواصفات',
          p: 'مدونة: مقالات في ذاكرة (ثم قاعدة بيانات)، صفحة رئيسية، مقال منفرد، إضافة مقال، JSON API. تختبرها بـ test_client — نمط العمل الاحترافي.' },
        { h: 'الكود الكامل',
          code: { lang: 'python', text: 'from flask import Flask, request, jsonify\n\napp = Flask(__name__)\nPOSTS = [{"id": 1, "title": "أول مقال", "body": "مرحبا بالعالم"}]\n\n@app.route("/")\ndef home():\n    items = "".join(\n        "<li><a href=\'/post/" + str(p["id"]) + "\'>" + p["title"] + "</a></li>"\n        for p in POSTS)\n    return "<h1>مدونتي</h1><ul>" + items + "</ul>"\n\n@app.route("/post/<int:pid>")\ndef show_post(pid):\n    for p in POSTS:\n        if p["id"] == pid:\n            return "<h1>" + p["title"] + "</h1><p>" + p["body"] + "</p>"\n    return "غير موجود", 404\n\n@app.route("/api/posts", methods=["GET", "POST"])\ndef api_posts():\n    if request.method == "POST":\n        data = request.get_json(force=True)\n        post = {"id": len(POSTS) + 1, "title": data["title"], "body": data["body"]}\n        POSTS.append(post)\n        return jsonify(post), 201\n    return jsonify(POSTS)\n\n# اختبار احترافي بدون تشغيل خادم\nc = app.test_client()\nprint(c.get("/").status_code)\nprint(c.get("/post/1").status_code)\nr = c.post("/api/posts", json={"title": "مقال جديد", "body": "محتوى"})\nprint(r.status_code, r.get_json())\nprint(len(c.get("/api/posts").get_json()), "مقالات")' } },
        { h: 'شغله كخادم حقيقي',
          code: { lang: 'python', text: '# احفظ الكود في app.py ثم:\n# flask --app app run\n# أو أضف في النهاية:\n# app.run(debug=True)\nprint("الاختبار أعلاه يثبت الصحة قبل أي تشغيل")' },
          tip: 'debug=True يعيد التحميل تلقائيا ويعرض الأخطاء — للتطوير فقط، ممنوع في الإنتاج.' },
        { h: 'الخطوة التالية لهذا المشروع',
          list: ['انقل POSTS لـ SQLite (درس e14)', 'مصادقة مستخدمين بجلسات', 'قوالب Jinja بدل نصوص HTML المركبة', 'انشرها على خادم (مسار السيرفرات) — مشروع محفظة كامل'] },
      ],
      quiz: [
        { q: 'ما فائدة test_client؟', o: ['تسريع الخادم', 'اختبار كل المسارات برمجيا دون تشغيل خادم فعلي', 'ضغط الملفات', 'تشفير'], a: 1, why: 'اختبارات سريعة ثابتة تعمل في أي بيئة CI.' },
        { q: 'ماذا تعني الاستجابة 201؟', o: ['خطأ', 'تم الإنشاء بنجاح — الكود الصحيح لعملية POST ناجحة', 'إعادة توجيه', 'غير موجود'], a: 1, why: 'أكواد الحالة الدقيقة توثق واجهة API لكل مستهلكيها.' },
      ],
    },
  ],
};

export default PYPROJECTS;
