/*!
 * ar-search-core.js — منطق البحث العربي في ملف واحد، بدون أي مكتبة خارجية.
 * يعمل في المتصفح (<script> -> window.ArSearchCore) وفي Node (module.exports).
 * الحجم: ~٢٢ كيلوبايت غير مضغوط، ~٧ كيلوبايت مضغوط.
 *
 * الاستخدام:
 *   const idx = ArSearchCore.createIndex(items, { id:'id', name:'ar', nameEn:'en', desc:'desc' });
 *   idx.search('مستشفي')        -> [{ item, score, why }]
 *   idx.suggest('مستشفي')       -> 'مستشفى' أو null
 *   idx.nearest('ديناصور')      -> أقرب العناصر لما مفيش نتائج
 *   ArSearchCore.normalize('أحمد')  -> 'احمد'
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ArSearchCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ============================================================
     ١) التطبيع — نفس الدالة على النص المخزَّن وعلى الاستعلام
     ============================================================ */
  var NMAP = Object.create(null);
  (function () {
    var i, r;
    // تشكيل + تطويل + محارف صفرية العرض
    [[0x0610, 0x061A], [0x064B, 0x065F], [0x0670, 0x0670], [0x06D6, 0x06ED], [0x0640, 0x0640], [0x200C, 0x200D], [0xFEFF, 0xFEFF]]
      .forEach(function (x) { for (i = x[0]; i <= x[1]; i++) NMAP[i] = ''; });
    // الهمزات -> ألف
    [0x0622, 0x0623, 0x0625, 0x0671].forEach(function (c) { NMAP[c] = '\u0627'; });
    NMAP[0x0649] = '\u064A';  // ى -> ي
    NMAP[0x0629] = '\u0647';  // ة -> ه
    NMAP[0x0624] = '\u0648';  // ؤ -> و
    NMAP[0x0626] = '\u064A';  // ئ -> ي
    NMAP[0x0621] = '';        // ء
    for (i = 0x0660; i <= 0x0669; i++) NMAP[i] = String.fromCharCode(i - 0x0660 + 48); // ٠-٩
    for (i = 0x06F0; i <= 0x06F9; i++) NMAP[i] = String.fromCharCode(i - 0x06F0 + 48); // ۰-۹
    // لاتيني بأحرف مشكولة
    var lat = '\u00C0\u00C1\u00C2\u00C3\u00C4\u00C5\u00E0\u00E1\u00E2\u00E3\u00E4\u00E5\u00C7\u00E7\u00C8\u00C9\u00CA\u00CB\u00E8\u00E9\u00EA\u00EB\u00CC\u00CD\u00CE\u00CF\u00EC\u00ED\u00EE\u00EF\u00D1\u00F1\u00D2\u00D3\u00D4\u00D5\u00D6\u00D8\u00F2\u00F3\u00F4\u00F5\u00F6\u00F8\u00D9\u00DA\u00DB\u00DC\u00F9\u00FA\u00FB\u00FC\u00DD\u00FD\u00FF\u015E\u015F\u011E\u011F\u0130\u0131\u0152\u0153\u0160\u0161\u017D\u017E\u00DF\u00E6';
    var base = 'AAAAAAaaaaaaCcEEEEeeeeIIIIiiiiNnOOOOOOooooooUUUUuuuuYyySsGgIiOEoeSsZzssa';
    for (i = 0; i < lat.length; i++) NMAP[lat.charCodeAt(i)] = base.charAt(i);
  })();

  function normalize(s) {
    if (s == null) return '';
    s = String(s);
    var out = '', i, c, code, m, sp = true;
    for (i = 0; i < s.length; i++) {
      code = s.charCodeAt(i);
      if (code < 128) {
        if (code >= 65 && code <= 90) out += String.fromCharCode(code + 32);
        else if ((code >= 97 && code <= 122) || (code >= 48 && code <= 57)) out += s.charAt(i);
        else { if (!sp) { out += ' '; sp = true; } continue; }
        sp = false; continue;
      }
      m = NMAP[code];
      if (m === undefined) {
        if (code >= 0x00C0 && code <= 0x024F) {
          m = s.charAt(i).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
          NMAP[code] = m;
        } else if ((code >= 0x0621 && code <= 0x064A) || (code >= 0x066E && code <= 0x06D3) || (code >= 0x0750 && code <= 0x077F)) {
          out += s.charAt(i); sp = false; continue;
        } else { if (!sp) { out += ' '; sp = true; } continue; }
      }
      if (m === '') continue;
      if (m === ' ') { if (!sp) { out += ' '; sp = true; } continue; }
      out += m; sp = false;
    }
    return out.replace(/ $/, '');
  }

  /* ============================================================
     ٢) جذع خفيف: «ال» والبادئات واللواحق الشائعة
     ============================================================ */
  var PREF = ['وال', 'بال', 'كال', 'فال', 'ال'];
  var SUFF = ['هما', 'هم', 'هن', 'كم', 'كن', 'نا', 'ات', 'ون', 'ين', 'ان', 'ها', 'ه', 'ي', 'ك'];

  function stripAl(t) {
    if (!t || t.length < 4) return t;
    for (var i = 0; i < PREF.length; i++) {
      var p = PREF[i];
      if (t.indexOf(p) === 0 && t.length - p.length >= 3) return t.slice(p.length);
    }
    return t;
  }
  function stem(t) {
    if (!t || t.length < 4) return t;
    var s = stripAl(t), i, x;
    for (i = 0; i < SUFF.length; i++) {
      x = SUFF[i];
      if (s.length - x.length >= 4 && s.slice(-x.length) === x) return s.slice(0, -x.length);
    }
    return s;
  }

  /* ============================================================
     ٣) هيكل صوتي: يربط العربي باللاتيني بدون قاموس
        نيوتن = ntn = newton · سيمونز ≈ smnz ≈ smns = simons
     ============================================================ */
  var AR2SK = {
    '\u0627': '', '\u0628': 'b', '\u062A': 't', '\u062B': 't', '\u062C': 'j', '\u062D': 'h',
    '\u062E': 'k', '\u062F': 'd', '\u0630': 'z', '\u0631': 'r', '\u0632': 'z', '\u0633': 's',
    '\u0634': 'x', '\u0635': 's', '\u0636': 'd', '\u0637': 't', '\u0638': 'z', '\u0639': '',
    '\u063A': 'g', '\u0641': 'f', '\u0642': 'k', '\u0643': 'k', '\u0644': 'l', '\u0645': 'm',
    '\u0646': 'n', '\u0647': 'h', '\u0648': '', '\u064A': '', '\u0621': '', '\u0649': ''
  };
  function skeleton(t) {
    if (!t) return '';
    t = String(t).toLowerCase();
    var out = '', i, c;
    for (i = 0; i < t.length; i++) {
      c = t.charAt(i);
      if (AR2SK.hasOwnProperty(c)) { out += AR2SK[c]; continue; }
      if (/[0-9]/.test(c)) { out += c; continue; }
      out += c;
    }
    return out.replace(/sh|ch/g, 'x').replace(/ph/g, 'f').replace(/th/g, 't')
              .replace(/kh/g, 'k').replace(/gh/g, 'g').replace(/ck|q|c/g, 'k')
              .replace(/[aeiouwy]/g, '').replace(/(.)\1+/g, '$1');
  }

  /* ============================================================
     ٤) مسافة تحرير محدودة (Levenshtein) بتخرج بدري
     ============================================================ */
  function lev(a, b, max) {
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var prev = new Array(lb + 1), cur = new Array(lb + 1), i, j, best, tmp;
    for (j = 0; j <= lb; j++) prev[j] = j;
    for (i = 1; i <= la; i++) {
      cur[0] = i; best = i;
      for (j = 1; j <= lb; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      tmp = prev; prev = cur; cur = tmp;
    }
    return prev[lb];
  }

  /* ============================================================
     ٥) كلمات الوقف
     ============================================================ */
  var STOP = {};
  ('من في على عن الى إلى مع او أو ثم قد كان كانت يكون تكون هذا هذه ذلك تلك التي الذي الذين هو هي هم هن انا أنا انت أنت انتم نحن ما لا لم لن كل بعض غير بين عند حتى إذا اذا كما لكن بل ولا وما وهو وهي وقد فقد إن أن اي أي كيف متى اين أين هل نعم هناك هنا ايضا أيضا جدا فقط حول ضمن خلال بعد قبل فوق تحت امام أمام خلف ضد نحو دون سوى منذ لدى عليه عليها فيه فيها منه منها له لها به بها')
    .split(/\s+/).forEach(function (w) { STOP[normalize(w)] = 1; });

  /* ============================================================
     ٦) المرادفات والمصطلحات — قواميس صغيرة قابلة للتوسيع
     ============================================================ */
  // مرادفات عربية (كل سطر مجموعة لنفس المعنى)
  var SYN_GROUPS = [
    ['سفينه', 'مركب', 'باخره', 'قارب', 'زورق', 'سفن'],
    ['سياره', 'عربيه', 'مركبه', 'اوتوموبيل'],
    ['طايره', 'طائره', 'طيارة'],
    ['قطار', 'قاطره', 'مترو', 'سكه حديد'],
    ['دراجه', 'بسكليت', 'عجله'],
    ['متحف', 'متاحف', 'معرض'],
    ['معبد', 'معابد', 'هيكل'],
    ['مسجد', 'جامع', 'مساجد'],
    ['كنيسه', 'كنيس', 'كاتدرائيه'],
    ['قلعه', 'حصن', 'برج'],
    ['هرم', 'اهرام', 'اهرامات'],
    ['مقبره', 'قبر', 'ضريح'],
    ['تمثال', 'نصب', 'نحت'],
    ['لوحه', 'لوحات', 'رسم', 'رسومات'],
    ['كتاب', 'كتب', 'مؤلفات'],
    ['روايه', 'روايات', 'قصه'],
    ['شاعر', 'شعراء', 'قصيده'],
    ['موسيقى', 'مزيكا', 'طرب', 'الحان'],
    ['اله', 'اداه', 'الات', 'أدوات'],
    ['حاسوب', 'كمبيوتر', 'حاسب', 'لابتوب'],
    ['موبايل', 'هاتف', 'تليفون', 'جوال'],
    ['برنامج', 'تطبيق', 'ابليكيشن'],
    ['انترنت', 'شبكه', 'ويب'],
    ['سلاح', 'اسلحه', 'بندقيه'],
    ['دبابه', 'دبابات', 'مدرعه'],
    ['مدفع', 'مدافع', 'هاون'],
    ['حرب', 'معركه', 'معارك', 'قتال'],
    ['جيش', 'جيوش', 'قوات'],
    ['طبيب', 'دكتور', 'مستشفي', 'عياده'],
    ['دواء', 'عقار', 'علاج', 'ادويه'],
    ['مرض', 'امراض', 'وباء'],
    ['قلب', 'قلوب'],
    ['مخ', 'دماغ', 'عقل'],
    ['عظم', 'عظام', 'هيكل عظمي'],
    ['شجره', 'اشجار', 'نبات', 'نباتات'],
    ['زهره', 'زهور', 'ورده', 'ورود'],
    ['فاكهه', 'فواكه', 'ثمره'],
    ['سمكه', 'اسماك'],
    ['طير', 'طيور', 'عصفور'],
    ['حيوان', 'حيوانات', 'كائن'],
    ['حشره', 'حشرات'],
    ['جبل', 'جبال', 'قمه'],
    ['نهر', 'انهار'],
    ['بحر', 'بحار'],
    ['محيط', 'محيطات'],
    ['بحيره', 'بحيرات'],
    ['جزيره', 'جزر'],
    ['صحرا', 'صحاري'],
    ['كهف', 'كهوف'],
    ['بركان', 'براكين'],
    ['زلزال', 'زلازل', 'هزه ارضيه'],
    ['مطر', 'امطار'],
    ['ثلج', 'جليد'],
    ['رياح', 'عواصف', 'اعصار'],
    ['طاقه', 'كهرباء', 'قوه'],
    ['نفط', 'بترول', 'وقود'],
    ['غاز', 'غازات'],
    ['ذهب', 'فضه', 'معادن'],
    ['حجر', 'صخور', 'صخره'],
    ['معدن', 'معادن', 'خام'],
    ['مدينه', 'مدن'],
    ['قريه', 'قرى'],
    ['دوله', 'بلاد', 'بلد'],
    ['عاصمه', 'عواصم'],
    ['مدرسه', 'مدارس'],
    ['جامعه', 'جامعات', 'كليه'],
    ['مكتبه', 'مكتبات'],
    ['سوق', 'اسواق', 'تجاره'],
    ['بنك', 'بنوك', 'مصرف'],
    ['مال', 'فلوس', 'نقود'],
    ['عمله', 'عملات'],
    ['شركه', 'شركات', 'مؤسسه'],
    ['مطبخ', 'طبخ', 'اكل', 'طعام'],
    ['خبز', 'عيش'],
    ['لبن', 'حليب', 'جبن'],
    ['لحم', 'لحوم'],
    ['قهوه', 'بن'],
    ['شاي', 'شاى'],
    ['رياضه', 'تمارين'],
    ['كوره', 'كورة القدم', 'ملعب'],
    ['ملابس', 'هدوم', 'ازياء'],
    ['بيت', 'منزل', 'شقه', 'منازل'],
    ['اثاث', 'أثاث', 'كنبه', 'سرير'],
    ['خشب', 'اخشاب', 'نجاره'],
    ['حديد', 'صلب', 'فولاذ'],
    ['مياه', 'ماء', 'ميه'],
    ['ضوء', 'نور', 'اضاءه'],
    ['صوت', 'اصوات'],
    ['صوره', 'صور', 'تصوير', 'كاميرا'],
    ['فن', 'فنون', 'فنان'],
    ['تاريخ', 'حضاره', 'عصور'],
    ['لغه', 'لغات', 'لسان'],
    ['رقم', 'ارقام', 'عدد', 'اعداد'],
    ['دائره', 'مثلث', 'مربع', 'شكل هندسي'],
    ['معادله', 'معادلات', 'داله'],
    ['فيروس', 'فيروسات', 'بكتيريا'],
    ['خليه', 'خلايا'],
    ['جين', 'جينات', 'وراثه'],
    ['دم', 'دماء'],
    ['عصب', 'اعصاب'],
    ['عضله', 'عضلات'],
    ['عين', 'عيون', 'بصر'],
    ['اذن', 'سمع'],
    ['جلد', 'بشره'],
    ['سن', 'اسنان'],
    ['طفل', 'اطفال'],
    ['رجل', 'رجال', 'شخص'],
    ['امرأه', 'نساء', 'ست'],
    ['ملك', 'ملوك', 'ملكه'],
    ['رئيس', 'رؤساء', 'زعيم'],
    ['عالم', 'علماء', 'باحث'],
    ['فيلسوف', 'فلاسفه', 'فلسفه'],
    ['نبي', 'انبياء', 'رسول'],
    ['جائزه', 'جايزه', 'نوبل']
  ];
  var SYN = Object.create(null);
  SYN_GROUPS.forEach(function (g) {
    var ns = g.map(normalize);
    ns.forEach(function (t) {
      var list = SYN[t] || (SYN[t] = []);
      ns.forEach(function (u) { if (u !== t && list.indexOf(u) < 0) list.push(u); });
    });
  });

  // مصطلحات عربي -> إنجليزي (وعكسه يُشتق تلقائيًا)
  var TERMS = {
    'متحف': 'museum', 'معبد': 'temple', 'مسجد': 'mosque', 'كنيسه': 'church', 'قلعه': 'castle fortress',
    'هرم': 'pyramid', 'مقبره': 'tomb', 'تمثال': 'statue', 'لوحه': 'painting', 'رسم': 'drawing painting',
    'نحت': 'sculpture', 'فن': 'art', 'موسيقى': 'music', 'اله موسيقيه': 'musical instrument',
    'بيانو': 'piano', 'جيتار': 'guitar', 'كمان': 'violin', 'طبل': 'drum', 'ناي': 'flute',
    'اغنيه': 'song', 'اوبرا': 'opera', 'كتاب': 'book', 'روايه': 'novel', 'شاعر': 'poet poetry',
    'قصيده': 'poem', 'مسرحيه': 'play drama', 'مكتبه': 'library', 'جامعه': 'university',
    'مدرسه': 'school', 'سفينه': 'ship boat vessel', 'قارب': 'boat', 'مركب': 'ship boat vehicle',
    'سياره': 'car automobile', 'طائره': 'aircraft airplane plane', 'قطار': 'train railway locomotive',
    'دراجه': 'bicycle bike', 'صاروخ': 'rocket missile', 'قمر': 'moon satellite lunar',
    'شمس': 'sun solar', 'نجم': 'star stellar', 'كوكبه': 'planet', 'مجره': 'galaxy',
    'سديم': 'nebula', 'مريخ': 'mars', 'زحل': 'saturn', 'مشتري': 'jupiter', 'عطارد': 'mercury',
    'زهره': 'venus flower', 'جبل': 'mountain mount', 'نهر': 'river', 'بحر': 'sea ocean',
    'محيط': 'ocean', 'بحيره': 'lake', 'جزيره': 'island', 'صحرا': 'desert', 'كهف': 'cave',
    'شلال': 'waterfall', 'بركان': 'volcano', 'زلزال': 'earthquake', 'تربه': 'soil',
    'صخر': 'rock stone', 'معدن': 'mineral metal', 'ذهب': 'gold', 'فضه': 'silver', 'حديد': 'iron',
    'نحاس': 'copper', 'الماس': 'diamond', 'رخام': 'marble', 'نبات': 'plant flora',
    'شجره': 'tree', 'زهره': 'flower', 'فاكهه': 'fruit', 'خضار': 'vegetable', 'بذره': 'seed',
    'سمكه': 'fish', 'طير': 'bird', 'كلب': 'dog', 'قطه': 'cat', 'حصان': 'horse', 'اسد': 'lion',
    'فيل': 'elephant', 'نمر': 'tiger', 'دب': 'bear', 'ذئب': 'wolf', 'ثعبان': 'snake',
    'تمساح': 'crocodile', 'قرش': 'shark', 'حوت': 'whale', 'نحله': 'bee', 'نمله': 'ant',
    'فراشه': 'butterfly', 'عنكبوت': 'spider', 'انسان': 'human', 'قلب': 'heart', 'مخ': 'brain',
    'كبد': 'liver', 'كليه': 'kidney', 'رئه': 'lung', 'معده': 'stomach', 'عظم': 'bone',
    'عضله': 'muscle', 'عصب': 'nerve', 'عين': 'eye', 'اذن': 'ear', 'جلد': 'skin', 'دم': 'blood',
    'خليه': 'cell', 'جين': 'gene', 'فيروس': 'virus', 'بكتيريا': 'bacteria', 'سرطان': 'cancer',
    'لقاح': 'vaccine', 'دواء': 'drug medicine', 'مرض': 'disease', 'طبيب': 'physician doctor',
    'مستشفي': 'hospital', 'طاقه': 'energy power', 'كهرباء': 'electricity electric',
    'نفط': 'oil petroleum', 'غاز': 'gas', 'فحم': 'coal', 'شمعه': 'candle lamp', 'بطاريه': 'battery',
    'محرك': 'engine motor', 'توربين': 'turbine', 'مولد': 'generator', 'حاسوب': 'computer',
    'هاتف': 'phone telephone', 'شاشه': 'screen display', 'انترنت': 'internet', 'شبكه': 'network',
    'برنامج': 'software program', 'تطبيق': 'application app', 'خادم': 'server',
    'قاعده بيانات': 'database', 'خوارزميه': 'algorithm', 'ذكاء اصطناعي': 'artificial intelligence ai',
    'روبوت': 'robot', 'كاميرا': 'camera', 'رادار': 'radar', 'ليزر': 'laser', 'سلاح': 'weapon gun',
    'بندقيه': 'rifle gun', 'مسدس': 'pistol handgun', 'مدفع': 'cannon artillery', 'دبابه': 'tank',
    'قنبله': 'bomb', 'سيف': 'sword', 'رمح': 'spear', 'درع': 'shield armor', 'حرب': 'war',
    'معركه': 'battle', 'جيش': 'army', 'اسطول': 'fleet navy', 'برج': 'tower', 'نصب': 'monument',
    'مسرح': 'theater', 'ملعب': 'stadium', 'مطار': 'airport', 'محطه': 'station', 'ميناء': 'port harbor',
    'جسر': 'bridge', 'كوبري': 'bridge', 'نفق': 'tunnel', 'سد': 'dam', 'بئر': 'well',
    'قناه': 'canal channel', 'فلسفه': 'philosophy', 'فيلسوف': 'philosopher', 'دين': 'religion',
    'اله': 'god deity', 'نبي': 'prophet', 'صلاه': 'prayer', 'صيام': 'fasting', 'حج': 'pilgrimage',
    'قران': 'quran', 'انجيل': 'gospel bible', 'توراه': 'torah', 'مال': 'money', 'بنك': 'bank',
    'سوق': 'market', 'تجاره': 'trade commerce', 'شركه': 'company', 'ضرائب': 'tax', 'قرض': 'loan',
    'تامين': 'insurance', 'بورصه': 'stock exchange', 'عمله': 'currency coin', 'ميزانيه': 'budget',
    'تضخم': 'inflation', 'مطبخ': 'kitchen cuisine', 'طعام': 'food', 'خبز': 'bread', 'لحم': 'meat',
    'دجاج': 'chicken', 'بيض': 'egg', 'لبن': 'milk dairy', 'جبن': 'cheese', 'قهوه': 'coffee',
    'شاي': 'tea', 'سكر': 'sugar', 'ملح': 'salt', 'عسل': 'honey', 'زيت': 'oil', 'ارز': 'rice',
    'مكرونه': 'pasta', 'شوكولاته': 'chocolate', 'حلوى': 'dessert sweet', 'عصير': 'juice',
    'نبيذ': 'wine', 'رياضه': 'sport', 'كوره القدم': 'football soccer', 'كره السله': 'basketball',
    'تنس': 'tennis', 'سباحه': 'swimming', 'ملاكمه': 'boxing', 'مصارعه': 'wrestling',
    'ماراثون': 'marathon', 'اولمبياد': 'olympic', 'بطوله': 'championship', 'لاعب': 'player',
    'ملابس': 'clothing clothes', 'فستان': 'dress', 'قميص': 'shirt', 'بنطلون': 'trousers pants',
    'حذاء': 'shoe', 'قبعه': 'hat', 'حقيبه': 'bag', 'ساعه': 'watch hour clock', 'نظاره': 'glasses',
    'خاتم': 'ring', 'قلاده': 'necklace', 'بيت': 'house home', 'شقه': 'apartment', 'قصر': 'palace',
    'اثاث': 'furniture', 'سرير': 'bed', 'كرسي': 'chair', 'ترابيزه': 'table', 'باب': 'door',
    'نافذه': 'window', 'سلم': 'stairs ladder', 'مفتاح': 'key', 'قفل': 'lock', 'مدينه': 'city',
    'قريه': 'village', 'شارع': 'street', 'ميدان': 'square', 'حي': 'district', 'دوله': 'country state',
    'عاصمه': 'capital', 'حدود': 'border', 'مصر': 'egypt', 'اسكندريه': 'alexandria',
    'القاهره': 'cairo', 'الاقصر': 'luxor', 'اسوان': 'aswan', 'الجيزه': 'giza',
    'نهر النيل': 'nile', 'فرعون': 'pharaoh', 'ملك': 'king', 'ملكه': 'queen',
    'امبراطور': 'emperor', 'خليفه': 'caliph', 'سلطان': 'sultan', 'رئيس': 'president',
    'وزير': 'minister', 'قائد': 'commander leader', 'جنرال': 'general', 'عالم': 'scientist scholar',
    'مخترع': 'inventor', 'مهندس': 'engineer', 'كاتب': 'writer author', 'رسام': 'painter',
    'ممثل': 'actor', 'مغني': 'singer', 'ملحن': 'composer', 'رياضيات': 'mathematics math',
    'جبر': 'algebra', 'هندسه': 'geometry engineering', 'تفاضل': 'calculus', 'احصاء': 'statistics',
    'احتمال': 'probability', 'عدد': 'number', 'رقم': 'number digit', 'معادله': 'equation',
    'دائره': 'circle', 'مثلث': 'triangle', 'مربع': 'square', 'زاويه': 'angle', 'خط': 'line',
    'نقطه': 'point', 'سطح': 'surface area', 'حجم': 'volume', 'كيمياء': 'chemistry',
    'عنصر': 'element', 'ذره': 'atom', 'جزيء': 'molecule', 'تفاعل': 'reaction', 'حمض': 'acid',
    'قلوي': 'base alkali', 'فيزياء': 'physics', 'جاذبيه': 'gravity', 'ضوء': 'light',
    'صوت': 'sound', 'موجه': 'wave', 'حراره': 'heat temperature', 'مغناطيسيه': 'magnetism',
    'مناخ': 'climate', 'طقس': 'weather', 'مطر': 'rain', 'ثلج': 'snow', 'رياح': 'wind',
    'اعصار': 'hurricane cyclone', 'جفاف': 'drought', 'فيضان': 'flood',
    'احتباس حراري': 'global warming', 'تاريخ': 'history', 'حضاره': 'civilization',
    'امبراطوريه': 'empire', 'ثوره': 'revolution', 'استقلال': 'independence', 'معاهده': 'treaty',
    'عصر': 'era age', 'قرن': 'century', 'سنه': 'year', 'شهر': 'month', 'يوم': 'day',
    'دقيقه': 'minute', 'ثانيه': 'second', 'موسم': 'season', 'تقويم': 'calendar', 'لغه': 'language',
    'حرف': 'letter', 'كلمه': 'word', 'جمله': 'sentence', 'نحو': 'grammar', 'شعر': 'poetry',
    'قصه': 'story', 'اسطوره': 'myth', 'خرافه': 'legend myth', 'حكمه': 'wisdom', 'مثل': 'proverb',
    'خطابه': 'speech', 'حيوان': 'animal', 'حشره': 'insect', 'نبات': 'plant', 'شجره': 'tree',
    'غابه': 'forest', 'مرج': 'meadow', 'بذره': 'seed', 'جذر': 'root', 'ورقه': 'leaf',
    'فصيله': 'family', 'نوع': 'species', 'جنس': 'genus', 'سلاله': 'breed', 'طائر': 'bird',
    'ثدي': 'mammal', 'زواحف': 'reptile', 'برمائيات': 'amphibian', 'اسماك': 'fish',
    'حشره': 'insect', 'عناكب': 'arachnid', 'رخويات': 'mollusc', 'قشريات': 'crustacean'
  };
  var TERMS_N = Object.create(null);
  var TERMS_REV = Object.create(null);
  Object.keys(TERMS).forEach(function (ar) {
    var na = normalize(ar), en = TERMS[ar];
    TERMS_N[na] = en;
    en.split(' ').forEach(function (w) {
      if (w.length < 2) return;
      var r = TERMS_REV[w] || (TERMS_REV[w] = []);
      if (r.indexOf(na) < 0) r.push(na);
    });
  });

  /* ============================================================
     ٧) بناء الفهرس
     ============================================================ */
  function push(map, key, id) {
    var a = map[key];
    if (!a) { map[key] = [id]; return; }
    if (a[a.length - 1] !== id) a.push(id);
  }

  function makeBuckets(vocab) {
    var b = Object.create(null), i, t;
    for (i = 0; i < vocab.length; i++) {
      t = vocab[i];
      if (!t || t.charCodeAt(0) === 0xA7) continue;
      (b['a' + t.charCodeAt(0) + '_' + t.length] || (b['a' + t.charCodeAt(0) + '_' + t.length] = [])).push(t);
      if (t.length > 1) (b['b' + t.charCodeAt(1) + '_' + t.length] || (b['b' + t.charCodeAt(1) + '_' + t.length] = [])).push(t);
    }
    return b;
  }

  function fields(opt) {
    return {
      id: (opt && opt.id) || 'id',
      name: (opt && opt.name) || 'name',
      nameEn: (opt && opt.nameEn) || 'nameEn',
      desc: (opt && opt.desc) || 'desc',
      pop: (opt && opt.pop) || 'pop'
    };
  }

  function addDocs(index, items) {
    var F = index.fields, base = index.items.length, i, j;
    for (i = 0; i < items.length; i++) {
      var it = items[i], id = base + i;
      var ar = normalize(it[F.name] || ''), en = normalize(it[F.nameEn] || '');
      var desc = normalize(it[F.desc] || '');
      var ta = ar ? ar.split(' ') : [], te = en ? en.split(' ') : [];
      var toks = ta.concat(te), st = [], sk = [];
      for (j = 0; j < toks.length; j++) {
        st[j] = stem(toks[j]); sk[j] = skeleton(toks[j]);
        push(index.post, toks[j], id);
        if (st[j] && st[j] !== toks[j]) push(index.post, st[j], id);
        if (sk[j] && sk[j].length >= 3) push(index.skmap, sk[j], id);
      }
      if (desc) {
        var td = desc.split(' ');
        for (j = 0; j < td.length; j++) {
          if (td[j].length < 3) continue;
          push(index.dpost, td[j], id);
          var sd = stem(td[j]);
          if (sd && sd !== td[j]) push(index.dpost, sd, id);
        }
      }
      var pop = Number(it[F.pop]) || 0;
      index.items.push(it);
      index.norm.push({
        ar: ar, en: en, arSt: (ar && ar.indexOf(' ') < 0) ? stripAl(ar) : '',
        enSt: (en && en.indexOf(' ') < 0) ? stripAl(en) : '',
        ntoks: ta.length || te.length,
        pop: pop > 0 ? Math.min(90, Math.log(1 + pop) * 9) : 0
      });
    }
    index.vocab = Object.keys(index.post).sort();
    index.buckets = makeBuckets(index.vocab);
    index.ready = true;
    return index;
  }

  function createIndex(items, opt) {
    var index = {
      fields: fields(opt), items: [], norm: [],
      post: Object.create(null), dpost: Object.create(null), skmap: Object.create(null),
      vocab: [], buckets: Object.create(null), names: null
    };
    return addDocs(index, items || []);
  }

  /* ============================================================
     ٨) توسيع الاستعلام: مرادفات + مصطلحات + جذع
     ============================================================ */
  function expand(t) {
    var out = [{ v: t, k: 0 }];
    var st = stem(t);
    if (st && st !== t) out.push({ v: st, k: 1 });
    (SYN[t] || []).forEach(function (s) { if (!has(out, s)) out.push({ v: s, k: 2 }); });
    var term = TERMS_N[t] || TERMS_N[st];
    if (term) term.split(' ').forEach(function (w) {
      var n = normalize(w);
      if (n && !has(out, n)) out.push({ v: n, k: 3 });
    });
    var rev = TERMS_REV[t] || TERMS_REV[st];
    if (rev) rev.forEach(function (ar) { if (!has(out, ar)) out.push({ v: ar, k: 3 }); });
    return out;
  }
  function has(arr, v) { for (var i = 0; i < arr.length; i++) if (arr[i].v === v) return true; return false; }

  var KIND_W = { 0: 10, 1: 9.5, 2: 7.5, 3: 7.5 };
  var QUAL = { 0: 1, 1: 0.95, 2: 0.6, 3: 0.6 };

  function addTerm(local, ids, w, q) {
    if (!ids) return;
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], prev = local.get(id);
      if (prev === undefined || w > prev[0]) local.set(id, [w, q]);
    }
  }

  /* ============================================================
     ٩) البحث
     ============================================================ */
  // درجات الترتيب: اسم مطابق > بداية الاسم > كل كلمات الاسم > جزء من الاسم > وصف
  var TIER = { EXACT: 1000, STARTS: 500, ALLTOK: 300, PARTIAL: 120, SYNONYM: 60, DESC: 25 };

  function search(index, query, opt) {
    opt = opt || {};
    var limit = opt.limit || 30;
    var qn = normalize(query);
    var t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (!qn) return { q: '', results: [], total: 0, ms: 0 };

    var qt = qn.split(' '), terms = [], i, j, k;
    for (i = 0; i < qt.length; i++) {
      if (!qt[i]) continue;
      if (STOP[qt[i]] && qt.length > 1) continue;
      terms.push(qt[i]);
    }
    if (!terms.length) terms = qt;

    var total = new Map(), qual = new Map(), inName = new Map(), inDesc = new Map();

    for (j = 0; j < terms.length; j++) {
      var T = terms[j], ex = expand(T), local = new Map(), strong = false;
      for (k = 0; k < ex.length; k++) {
        if (index.post[ex[k].v]) strong = true;
        addTerm(local, index.post[ex[k].v], KIND_W[ex[k].k], QUAL[ex[k].k]);
      }
      // بادئة (كما يكتب المستخدم)
      var pt = prefix(index.vocab, T, 60);
      for (k = 0; k < pt.length; k++) {
        if (pt[k] === T) continue;
        addTerm(local, index.post[pt[k]], 3 + 3 * (T.length / pt[k].length), 0.5 * (T.length / pt[k].length));
      }
      // هيكل صوتي (عربي <-> إنجليزي)
      var sk = skeleton(T);
      if (sk && sk.length >= 4 && index.skmap[sk]) addTerm(local, index.skmap[sk], 4, 0.4);
      // تقريب إملائي
      if ((!strong || local.size < 3) && T.length >= 3) {
        var md = T.length >= 6 ? 2 : 1, cand = fuzzyCand(index, T, md);
        for (k = 0; k < cand.length; k++) {
          var d = lev(T, cand[k], md);
          if (d <= md) addTerm(local, index.post[cand[k]], d === 1 ? 5 : 3.5, d === 1 ? 0.3 : 0.21);
        }
      }
      local.forEach(function (val, id) {
        total.set(id, (total.get(id) || 0) + val[0] * (1 + 0.12 * Math.min(8, T.length)));
        qual.set(id, (qual.get(id) || 0) + val[1]);
        inName.set(id, 1);
      });
      // الوصف
      var dpost = index.dpost[T] || index.dpost[stem(T)];
      if (dpost) {
        for (k = 0; k < dpost.length; k++) {
          var did = dpost[k];
          if (!inName.get(did)) { total.set(did, (total.get(did) || 0) + 2); inDesc.set(did, 1); }
        }
      }
    }

    var ids = Array.from(total.keys()), out = [], nq = terms.length;
    for (i = 0; i < ids.length; i++) {
      var id = ids[i], N = index.norm[id], s = total.get(id), ql = qual.get(id) || 0;
      var matched = inName.get(id) ? 1 : 0;
      // تغطية الاستعلام
      s *= (0.35 + 0.65 * Math.min(1, (ql || 0.3) / nq));
      // درجات الترتيب
      var exact = (N.ar === qn || N.en === qn || (N.arSt && N.arSt === qn) || (N.enSt && N.enSt === qn));
      // «بداية الاسم» لازم تكون بداية كلمة كاملة: cat لا تطابق catherine
      var starts = startsWord(N.ar, qn) || startsWord(N.en, qn);
      if (exact) s += TIER.EXACT;
      else if (starts) s += TIER.STARTS;
      else if (matched && ql >= nq * 0.9) s += TIER.ALLTOK;
      else if (matched) s += TIER.PARTIAL + 300 * Math.min(1, ql / Math.max(1, N.ntoks));
      else s += TIER.DESC;
      if (ql > 0 && ql < nq * 0.5 && !exact && !starts) s += TIER.SYNONYM * 0; // (مدمج فوق)
      s += N.pop;
      out.push({ i: id, s: s });
    }
    out.sort(function (a, b) { return b.s - a.s; });
    var t1 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    return {
      q: qn, total: out.length, ms: t1 - t0,
      results: out.slice(0, limit).map(function (x) {
        return { item: index.items[x.i], score: Math.round(x.s), index: x.i };
      })
    };
  }

  function startsWord(name, q) {
    if (!name || name.indexOf(q) !== 0) return false;
    return name.length === q.length || name.charAt(q.length) === ' ';
  }

  function prefix(vocab, p, limit) {
    var lo = 0, hi = vocab.length, mid, res = [];
    while (lo < hi) { mid = (lo + hi) >> 1; if (vocab[mid] < p) lo = mid + 1; else hi = mid; }
    for (var i = lo; i < vocab.length && res.length < limit; i++) {
      if (vocab[i].lastIndexOf(p, 0) !== 0) break;
      res.push(vocab[i]);
    }
    return res;
  }

  function fuzzyCand(index, t, maxD) {
    var cand = [], L, k1, k2;
    for (L = t.length - maxD; L <= t.length + maxD; L++) {
      k1 = 'a' + t.charCodeAt(0) + '_' + L; k2 = 'b' + (t.length > 1 ? t.charCodeAt(1) : 0) + '_' + L;
      if (index.buckets[k1]) cand = cand.concat(index.buckets[k1]);
      if (index.buckets[k2]) cand = cand.concat(index.buckets[k2]);
    }
    return cand.slice(0, 4000);
  }

  /* ============================================================
     ١٠) «هل تقصد» + أقرب نتائج
     ============================================================ */
  function suggest(index, query) {
    var qn = normalize(query), toks = qn.split(' '), changed = false, out = [];
    for (var t = 0; t < toks.length; t++) {
      var w = toks[t];
      if (!w || STOP[w]) { out.push(w); continue; }
      if (index.post[w] || SYN[w] || TERMS_N[w]) { out.push(w); continue; }
      var maxD = w.length >= 6 ? 2 : 1, cand = fuzzyCand(index, w, maxD), best = null, bestD = 99, bestF = -1;
      for (var i = 0; i < cand.length; i++) {
        var d = lev(w, cand[i], maxD);
        var f = index.post[cand[i]] ? index.post[cand[i]].length : 0;
        if (d < bestD || (d === bestD && f > bestF)) { bestD = d; bestF = f; best = cand[i]; }
      }
      if (best && bestD <= maxD) { out.push(best); changed = true; } else out.push(w);
    }
    return changed ? out.join(' ') : null;
  }

  function nearest(index, query, limit) {
    limit = limit || 5;
    var qn = normalize(query), toks = qn.split(' ').filter(function (x) { return x && !STOP[x]; });
    var score = new Map(), i, j, t;
    for (t = 0; t < toks.length; t++) {
      var w = toks[t], maxD = w.length >= 6 ? 2 : 1, cand = fuzzyCand(index, w, maxD);
      for (i = 0; i < cand.length; i++) {
        if (lev(w, cand[i], maxD) > maxD) continue;
        var ids = index.post[cand[i]] || [];
        for (j = 0; j < ids.length; j++) score.set(ids[j], (score.get(ids[j]) || 0) + 1);
      }
      var sk = skeleton(w);
      if (sk && sk.length >= 3 && index.skmap[sk]) {
        var sids = index.skmap[sk];
        for (j = 0; j < sids.length; j++) score.set(sids[j], (score.get(sids[j]) || 0) + 0.5);
      }
    }
    return Array.from(score.entries()).sort(function (a, b) { return b[1] - a[1]; })
      .slice(0, limit).map(function (x) { return index.items[x[0]]; });
  }

  /* ============================================================
     ١١) واجهة الوحدة
     ============================================================ */
  function Api(items, opt) {
    var index = createIndex(items, opt);
    return {
      index: index,
      add: function (more) { addDocs(index, more); return this; },
      search: function (q, o) { return search(index, q, o); },
      suggest: function (q) { return suggest(index, q); },
      nearest: function (q, n) { return nearest(index, q, n); },
      normalize: normalize
    };
  }
  Api.createIndex = function (items, opt) { return Api(items, opt); };   // نفس الواجهة القابلة للاستدعاء
  Api.search = function (index, q, o) { return search(index, q, o); };
  Api.suggest = suggest;
  Api.nearest = nearest;
  Api.normalize = normalize;
  Api.stem = stem;
  Api.skeleton = skeleton;
  Api.lev = lev;
  Api.SYNONYMS = SYN;
  Api.TERMS = TERMS;
  return Api;
});
