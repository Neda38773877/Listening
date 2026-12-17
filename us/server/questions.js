// Every question exists in all three languages under one stable id, so the
// meaning stays identical for both partners whichever language they read.
// Serbian is Latin script. Wording is kept gender-neutral (Serbian verbs/adjectives
// avoid gendered past forms) and always warm, never pressuring or comparing.
const Q = (id, cat, en, fa, sr) => ({ id, cat, text: { en, fa, sr } });

export const QUESTIONS = [
  // — emotional connection
  Q('e1', 'emotional', 'What makes you feel most loved by your partner?',
    'چه چیزی در رفتار عشقت بیشتر از همه به تو احساس دوست‌داشته‌شدن می‌دهد؟',
    'Šta ti daje najjači osećaj ljubavi od osobe koju voliš?'),
  Q('e2', 'emotional', 'When do you feel closest to your partner?',
    'کِی بیشتر از همیشه به عشقت احساس نزدیکی می‌کنی؟',
    'Kada se osećaš najbliže osobi koju voliš?'),
  Q('e3', 'emotional', 'What makes you feel safe and at ease with your partner?',
    'چه چیزی کنار عشقت به تو احساس امنیت و آرامش می‌دهد؟',
    'Šta ti uz osobu koju voliš daje osećaj sigurnosti i mira?'),
  Q('e4', 'emotional', 'When do you feel most understood by your partner?',
    'کِی بیشتر از همیشه احساس می‌کنی عشقت تو را درک می‌کند؟',
    'Kada ti se čini da te osoba koju voliš najbolje razume?'),
  Q('e5', 'emotional', 'What do you love to hear from your partner?',
    'چه حرفی را بیشتر از همه دوست داری از عشقت بشنوی؟',
    'Šta najviše voliš da čuješ od osobe koju voliš?'),
  // — appreciation & gratitude
  Q('a1', 'appreciation', 'What is something about your partner that you deeply appreciate?',
    'چه چیزی در عشقت هست که عمیقاً قدرش را می‌دانی؟',
    'Šta kod osobe koju voliš iskreno ceniš?'),
  Q('a2', 'appreciation', 'What is one little thing your partner does that makes you smile?',
    'چه کار کوچکی از عشقت باعث می‌شود لبخند بزنی؟',
    'Koja mala stvar osobe koju voliš ti izmami osmeh?'),
  Q('a3', 'appreciation', 'Which quality of your partner do you admire most?',
    'کدام ویژگی عشقت را بیشتر از همه تحسین می‌کنی؟',
    'Kojoj osobini osobe koju voliš se najviše diviš?'),
  Q('a4', 'appreciation', 'What in our relationship are you grateful for today?',
    'امروز بابت چه چیزی در رابطه‌ی ما سپاسگزاری؟',
    'Zbog čega danas osećaš zahvalnost u našoj vezi?'),
  Q('a5', 'appreciation', 'What makes you feel proud of your partner?',
    'چه چیزی باعث می‌شود به عشقت افتخار کنی؟',
    'Šta kod osobe koju voliš budi u tebi osećaj ponosa?'),
  // — understanding each other's needs
  Q('n1', 'needs', 'What is one small way your partner could make your day better?',
    'عشقت با چه کار کوچکی می‌تواند روزت را بهتر کند؟',
    'Šta bi osoba koju voliš mogla malim gestom da učini da ti dan bude bolji?'),
  Q('n2', 'needs', 'After a long day, how do you love to be supported?',
    'بعد از یک روز طولانی، دوست داری عشقت چطور کنارت باشد؟',
    'Posle dugog dana, kako voliš da te neko podrži?'),
  Q('n3', 'needs', 'What brings your energy and calm back, and how can we make room for it?',
    'چه چیزی انرژی و آرامش را به تو برمی‌گرداند و چطور می‌توانیم برایش جا باز کنیم؟',
    'Šta ti vraća energiju i mir, i kako možemo da napravimo mesta za to?'),
  Q('n4', 'needs', 'How do you most enjoy being shown affection: words, touch, time together, help, or small gifts?',
    'محبت را به کدام شکل بیشتر دوست داری: حرف، لمس، وقت گذراندن با هم، کمک یا هدیه‌ی کوچک؟',
    'Kako najviše voliš da ti se pokaže nežnost: rečima, dodirom, zajedničkim vremenom, pomoći ili malim poklonom?'),
  Q('n5', 'needs', 'What is a small wish of yours that would mean a lot if it came true?',
    'چه آرزوی کوچکی داری که اگر برآورده شود برایت خیلی معنا دارد؟',
    'Koja mala želja bi ti mnogo značila kada bi se ostvarila?'),
  // — shared memories
  Q('m1', 'memories', 'What is your favorite memory of us?',
    'خاطره‌ی محبوبت از ما دو نفر چیست؟',
    'Koje je tvoje omiljeno sećanje na nas?'),
  Q('m2', 'memories', 'What do you remember with a smile from our first days together?',
    'از روزهای اول آشنایی‌مان چه چیزی را با لبخند به یاد می‌آوری؟',
    'Čega se sa osmehom prisećaš iz naših prvih dana?'),
  Q('m3', 'memories', 'Which moment had us laughing together until it hurt?',
    'کدام لحظه بود که با هم آن‌قدر خندیدیم که اشک درآمد؟',
    'Kog trenutka se sećaš kad smo se zajedno smejali do suza?'),
  Q('m4', 'memories', 'What is the most beautiful place we have been to together?',
    'زیباترین جایی که با هم رفته‌ایم کجاست؟',
    'Koje je najlepše mesto na kom smo zajedno bili?'),
  Q('m5', 'memories', 'Is there a song, film or place that reminds you of us?',
    'آهنگ، فیلم یا جایی هست که تو را یاد ما بیندازد؟',
    'Postoji li pesma, film ili mesto koje te podseća na nas?'),
  // — romance & affection
  Q('r1', 'romance', 'What would your perfect evening together look like?',
    'یک شب بی‌نقص برای ما دو نفر چه شکلی است؟',
    'Kako izgleda savršeno veče za nas dvoje?'),
  Q('r2', 'romance', 'If you could write a short love note to your partner right now, what would it say?',
    'اگر همین حالا می‌توانستی یک نامه‌ی عاشقانه‌ی کوتاه برای عشقت بنویسی، چه می‌نوشتی؟',
    'Koja bi bila kratka ljubavna poruka za osobu koju voliš, da je pišeš upravo sada?'),
  Q('r3', 'romance', 'What small romantic gesture always melts your heart?',
    'کدام کار کوچک عاشقانه همیشه دلت را نرم می‌کند؟',
    'Koji mali romantičan gest te uvek raznježi?'),
  Q('r4', 'romance', 'What is your favorite way for us to say hello or goodbye?',
    'بهترین شکل سلام و خداحافظی ما دو نفر از نظر تو چیست؟',
    'Koji je tvoj omiljeni način da se pozdravimo ili oprostimo?'),
  Q('r5', 'romance', 'What do you find most charming about your partner?',
    'چه چیزی در عشقت برایت از همه دلنشین‌تر است؟',
    'Šta kod osobe koju voliš smatraš najšarmantnijim?'),
  // — dreams & future
  Q('d1', 'dreams', 'What would you love us to do together soon?',
    'دوست داری به‌زودی با هم چه کاری انجام دهیم؟',
    'Šta bi ti bilo drago da uradimo zajedno uskoro?'),
  Q('d2', 'dreams', 'What is one thing you would like us to experience together?',
    'دوست داری چه تجربه‌ای را با هم داشته باشیم؟',
    'Koje iskustvo bi ti bilo drago da zajedno doživimo?'),
  Q('d3', 'dreams', 'How do you picture our life together in five years?',
    'زندگی مشترک ما را پنج سال دیگر چطور تصور می‌کنی؟',
    'Kako zamišljaš naš zajednički život za pet godina?'),
  Q('d4', 'dreams', 'Which values do you most want our life together to be built on?',
    'دوست داری زندگی مشترک ما بر پایه‌ی کدام ارزش‌ها ساخته شود؟',
    'Na kojim vrednostima najviše želiš da gradimo naš zajednički život?'),
  Q('d5', 'dreams', 'What is something new you would love us to learn or try together?',
    'چه چیز تازه‌ای را دوست داری با هم یاد بگیریم یا امتحان کنیم؟',
    'Šta novo bi ti bilo zanimljivo da zajedno naučimo ili probamo?'),
  // — everyday happiness
  Q('v1', 'everyday', 'What is your favorite thing about our everyday life together?',
    'چه چیزی از زندگی روزمره‌ی ما را بیشتر از همه دوست داری؟',
    'Šta ti je najdraže u našem svakodnevnom životu?'),
  Q('v2', 'everyday', 'What is your favorite little ritual of ours?',
    'محبوب‌ترین آیین کوچک ما دو نفر چیست؟',
    'Koji je tvoj omiljeni mali ritual među nama?'),
  Q('v3', 'everyday', 'What does a cozy day with your partner look like?',
    'یک روز دنج کنار عشقت چه شکلی است؟',
    'Kako izgleda jedan udoban dan uz osobu koju voliš?'),
  Q('v4', 'everyday', 'What is your favorite meal or treat to share together?',
    'چه غذا یا خوراکی را بیشتر از همه دوست داری با هم قسمت کنیم؟',
    'Koje jelo ili poslasticu najradije delimo zajedno?'),
  Q('v5', 'everyday', 'What makes our home feel truly ours?',
    'چه چیزی خانه‌ی ما را واقعاً «مال ما» می‌کند؟',
    'Šta čini naš dom zaista našim?'),
  // — teamwork & growth (research-based: turning toward, stress-buffering, rituals of connection)
  Q('g1', 'growth', 'What is one small thing your partner did recently that showed you they notice you and care?',
    'عشقت اخیراً چه کار کوچکی کرد که نشان داد تو را می‌بیند و برایش مهمی؟',
    'Koja mala stvar koju je osoba koju voliš nedavno učinila ti je pokazala da te primećuje i da joj je stalo?'),
  Q('g2', 'growth', 'What helps you feel that we are a team when life gets busy or stressful?',
    'چه چیزی در روزهای شلوغ و پراسترس به تو این حس را می‌دهد که ما هم‌تیمی هستیم؟',
    'Šta ti u užurbanim i stresnim danima daje osećaj da smo tim?'),
  Q('g3', 'growth', 'What is one thing you would like us to do more often because it brings us closer?',
    'چه کاری را دوست داری بیشتر با هم انجام دهیم چون ما را به هم نزدیک‌تر می‌کند؟',
    'Šta bi ti značilo da češće radimo zajedno, jer nas zbližava?'),
  Q('g4', 'growth', 'How do you like us to reconnect after a day apart?',
    'بعد از یک روز دوری، دوست داری چطور دوباره به هم وصل شویم؟',
    'Kako voliš da se ponovo povežemo nakon dana provedenog odvojeno?'),
  Q('g5', 'growth', 'What small habit would you like us to build together this month?',
    'این ماه دوست داری چه عادت کوچکی را با هم شروع کنیم؟',
    'Koju malu naviku bi ti bilo drago da zajedno izgradimo ovog meseca?'),
];

export const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

// One tiny, concrete action per theme (from well-studied couple practices: 6-second kiss, specific appreciation,
// turning toward small bids, stress-reducing conversation, rituals of connection). Never a task list, never scored.
export const CATEGORY_TIPS = {
  emotional: { en: 'Hug or kiss your partner for a full six seconds today — long enough to really feel it.',
    fa: 'امروز یک آغوش یا بوسه‌ی کامل شش‌ثانیه‌ای بده؛ آن‌قدر طولانی که واقعاً حسش کنید.',
    sr: 'Danas zagrli ili poljubi osobu koju voliš punih šest sekundi — dovoljno dugo da se zaista oseti.' },
  appreciation: { en: 'Tell your partner one specific thing you appreciated today, in person or by message.',
    fa: 'امروز یک چیز مشخص را که قدرش را دانستی به عشقت بگو، حضوری یا با پیام.',
    sr: 'Danas osobi koju voliš reci jednu konkretnu stvar koju kod nje ceniš — uživo ili porukom.' },
  needs: { en: 'Ask “What would help you most today?” — then listen without trying to fix anything.',
    fa: 'بپرس «امروز چه چیزی بیشتر از همه کمکت می‌کند؟» و بدون اینکه بخواهی مشکلی را حل کنی، فقط گوش بده.',
    sr: 'Pitaj „Šta bi ti danas najviše pomoglo?“ — pa slušaj, bez pokušaja da išta popravljaš.' },
  memories: { en: 'Send your partner a photo or a memory of the two of you, just because.',
    fa: 'یک عکس یا خاطره از خودتان دو نفر برای عشقت بفرست، فقط همین‌طوری.',
    sr: 'Pošalji osobi koju voliš fotografiju ili sećanje na vas dvoje, samo tako.' },
  romance: { en: 'Do one small, unexpected loving thing: a note, a favorite treat, a long hug.',
    fa: 'یک کار کوچک و دوست‌داشتنی که انتظارش را ندارد انجام بده: یک یادداشت، خوراکی مورد علاقه‌اش، یک آغوش طولانی.',
    sr: 'Uradi jednu malu, neočekivanu nežnost: poruku, omiljenu poslasticu, dug zagrljaj.' },
  dreams: { en: 'Spend five minutes talking about one thing you both look forward to.',
    fa: 'پنج دقیقه درباره‌ی چیزی صحبت کنید که هر دو منتظرش هستید.',
    sr: 'Pet minuta razgovarajte o nečemu čemu se oboje radujete.' },
  everyday: { en: 'When your partner says something to you today, put your phone down and turn toward them.',
    fa: 'امروز وقتی عشقت چیزی به تو گفت، گوشی را بگذار کنار و رو به او بچرخ.',
    sr: 'Kada ti osoba koju voliš danas nešto kaže, spusti telefon i okreni se prema njoj.' },
  growth: { en: 'Say thank you for one thing your partner does that you usually take for granted.',
    fa: 'بابت یک کاری که عشقت انجام می‌دهد و معمولاً عادی‌اش می‌گیری تشکر کن.',
    sr: 'Zahvali se za jednu stvar koju osoba koju voliš radi, a koju obično uzimaš zdravo za gotovo.' },
};

// ---- deterministic, per-couple order -------------------------------------
// Categories are interleaved so consecutive days always feel different, and no
// question repeats until all of them have been used.
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const orderCache = new Map();
export function orderFor(seedKey) {
  if (orderCache.has(seedKey)) return orderCache.get(seedKey);
  const rand = rng(hash(seedKey));
  const cats = [...new Set(QUESTIONS.map((q) => q.cat))];
  const byCat = shuffle([...cats], rand).map((c) => shuffle(QUESTIONS.filter((q) => q.cat === c), rand));
  const order = [];
  for (let round = 0; round < 5; round++) for (const list of byCat) if (list[round]) order.push(list[round].id);
  orderCache.set(seedKey, order);
  return order;
}

export function questionForDay(seedKey, dayNumber) {
  const order = orderFor(seedKey);
  const idx = ((dayNumber % order.length) + order.length) % order.length;
  return QUESTION_BY_ID.get(order[idx]);
}
