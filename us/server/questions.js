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
  Q('d4', 'dreams', 'Describe a place where you dream of waking up together.',
    'جایی را توصیف کن که دوست داری در آن با هم از خواب بیدار شویم.',
    'Opiši mesto na kome sanjaš da se zajedno budimo.'),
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
  // — fun & playful
  Q('p1', 'playful', 'If your partner had a magical superpower, which one would you pick for them?',
    'اگر عشقت یک ابرقدرت جادویی داشت، دوست داشتی کدام باشد؟',
    'Kad bi osoba koju voliš imala magičnu supermoć, koja bi ti se najviše dopala?'),
  Q('p2', 'playful', 'What is our favorite nickname or inside joke?',
    'محبوب‌ترین لقب یا شوخی مخصوص ما دو نفر چیست؟',
    'Koji je naš omiljeni nadimak ili šala koju razumemo samo nas dvoje?'),
  Q('p3', 'playful', 'If our story were a film, what would it be called, and what genre would it be?',
    'اگر داستان ما یک فیلم بود، اسمش چه می‌شد و از چه ژانری بود؟',
    'Da je naša priča film, kako bi se zvao i kog bi bio žanra?'),
  Q('p4', 'playful', 'If we could spend one week anywhere in the world, where would we go?',
    'اگر می‌توانستیم یک هفته هر جای دنیا باشیم، کجا می‌رفتیم؟',
    'Da možemo nedelju dana da provedemo bilo gde na svetu, kuda bismo otišli?'),
  Q('p5', 'playful', 'If we were a pair of animals, which would we be, and why?',
    'اگر ما دو حیوان بودیم، کدام حیوان‌ها بودیم و چرا؟',
    'Kad bismo bili par životinja, koje bismo bile i zašto?'),
];

export const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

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
