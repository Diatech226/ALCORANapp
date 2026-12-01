export interface Translations {
  appName: string;
  navSurahs: string;
  navSurahsShort: string;
  navReader: string;
  navReaderShort: string;
  navBookmarks: string;
  navResume: string;
  subtitleIndex: string;
  titleSurahs: string;
  lastReading: string;
  verseOf: (ayah: number, total: number) => string;
  surahProgress: string;
  continueReading: string;
  quickAccess: string;
  quickAccessSubtitle: string;
  searchPlaceholder: string;
  allJuz: string;
  filterAll: string;
  filterMeccan: string;
  filterMedinan: string;
  surahsDisplayed: (count: number) => string;
  noSurahFound: string;
  noSurahHint: string;
  resetFilters: string;
  modeNight: string;
  modeDay: string;
  backToSurahs: string;
  surahCountLabel: (num: number) => string;
  listenSurah: string;
  pauseAudio: string;
  jumpToVerse: string;
  verseLabel: (num: number) => string;
  versesCountLabel: (count: number) => string;
  surahPrefix: (num: number) => string;
  currentPosition: string;
  personalNote: string;
  edit: string;
  saveNote: string;
  save: string;
  cancel: string;
  notePlaceholder: string;
  noteTitleForVerse: (s: number, a: number) => string;
  changeSurah: string;
  readingSettings: string;
  appLanguageLabel: string;
  nightModeTitle: string;
  nightModeSubtitle: string;
  arabicSizeTitle: string;
  sizeCompact: string;
  sizeComfortable: string;
  sizeLarge: string;
  arabicFontTitle: string;
  latinFontTitle: string;
  fontPreviewTitle: string;
  reciterTitle: string;
  savedPositionLabel: string;
  retry: string;
  bookmarksTitle: string;
  bookmarksSubtitle: (total: number, withNotes: number) => string;
  savedReadingPosition: string;
  resumeAtVerse: string;
  searchBookmarksPlaceholder: string;
  allBookmarks: (count: number) => string;
  withNotesFilter: (count: number) => string;
  noBookmarksTitle: string;
  noBookmarksHint: string;
  browseSurahs: string;
  noFilteredBookmarks: string;
  showAll: string;
  readAction: string;
  savedOn: (date: string) => string;
  revelationLabel: (rev: 'Mecquoise' | 'Médinoise') => string;
  chooseLanguage: string;
  startReading: string;
  navigation: string;
  mobileNavigation: string;
  searchFilters: string;
  revelationFilter: string;
  clearSearch: string;
  juz: string;
  page: string;
  surahNavigation: string;
  verseTranslation: string;
  editionUnavailable: string;
  surahUnavailable: string;
  audioUnavailable: string;
  audioPlayer: string;
  previousVerse: string;
  nextVerse: string;
  playRecitation: string;
  closePlayer: string;
  copyVerse: string;
  deleteBookmark: string;
  addBookmark: string;
  removeBookmark: string;
  listenVerse: (n: number) => string;
  pauseVerse: (n: number) => string;
}

const FF_TRANSLATIONS: Translations = {
  appName: 'Alquraana Tedduɗo',
  navSurahs: 'Doggol Suraaji',
  navSurahsShort: 'Suraaji',
  navReader: 'Janngugol Sura',
  navReaderShort: 'Janngugol',
  navBookmarks: 'Maandorɗe',
  navResume: 'Jokkit',
  subtitleIndex:
    'Binndol Aarabeere Usmaaniya · Suraaji 114',
  titleSurahs: 'Doggol Suraaji',
  lastReading: 'Janngugol cakkitiingol',
  verseOf: (ayah, total) => `Aaya ${ayah} e nder ${total}`,
  surahProgress: 'Yahdu e nder sura oo',
  continueReading: 'Jokkit janngugol',
  quickAccess: 'Naatirde yaawnde',
  quickAccessSubtitle: 'Suraaji keewɗi janngeede',
  searchPlaceholder: 'Ɗaɓɓit sura (innde, limoore, firo)...',
  allJuz: 'Juzuuji fof (1–30)',
  filterAll: 'Fof (114)',
  filterMeccan: 'Makkaaji',
  filterMedinan: 'Madiinaaji',
  surahsDisplayed: (count) =>
    `Sura${count > 1 ? 'aji' : ''} ${count} hollitaa${count > 1 ? 'ɗi' : 'ɗum'}`,
  noSurahFound: 'Alaa sura nannduɗo e ɗaɓɓitaande maa',
  noSurahHint: 'Etto innde woɗnde walla limoore hakkunde 1 e 114.',
  resetFilters: 'Momtu cuɓe ɗee',
  modeNight: 'Jamma',
  modeDay: 'Ñalawma',
  backToSurahs: 'Rutto to doggol suraaji',
  surahCountLabel: (num) => `Sura ${num} e nder 114`,
  listenSurah: 'Heɗo sura oo',
  pauseAudio: 'Darno',
  jumpToVerse: 'Yah to aaya...',
  verseLabel: (num) => `Aaya ${num}`,
  versesCountLabel: (count) => `Aayeeji ${count}`,
  surahPrefix: (num) => `Sura ${num}`,
  currentPosition: 'Nokku jooni',
  personalNote: 'Tinndinoore hoore maa',
  edit: 'Waylu',
  saveNote: 'Danndu tinndinoore',
  save: 'Danndu',
  cancel: 'Haaytu',
  notePlaceholder: 'Winndu miijo maa walla tinndinoore...',
  noteTitleForVerse: (s, a) => `Tinndinoore e dow aaya ${s}:${a}`,
  changeSurah: 'Waylu sura',
  readingSettings: 'Teelte janngugol',
  appLanguageLabel: 'Ɗemngal kuutoragol',
  nightModeTitle: 'Mbaydi jamma (niɓɓere)',
  nightModeSubtitle: 'Deenki gite e janngugol jamma',
  arabicSizeTitle: 'Mawnugol binndol Aarabeere',
  sizeCompact: 'Tokoso',
  sizeComfortable: 'Hakkundeejo',
  sizeLarge: 'Mawɗo',
  arabicFontTitle: 'Mbaydi binndol Aarabeere',
  latinFontTitle: 'Mbaydi binndol Latin',
  fontPreviewTitle: 'Yiytere mbaydiiji binndol',
  reciterTitle: 'Janoowo daande (Audio)',
  savedPositionLabel: 'Nokku danndaaɗo',
  retry: 'Fuɗɗito',
  bookmarksTitle: 'Maandorɗe e tinndinooje',
  bookmarksSubtitle: (total, withNotes) =>
    `Aayeeji ${total} danndaaɗi · ${withNotes} ina jogii tinndinoore`,
  savedReadingPosition: 'Nokku janngugol danndaaɗo',
  resumeAtVerse: 'Jokkit e oo aaya',
  searchBookmarksPlaceholder: 'Ɗaɓɓit e maandorɗe maa...',
  allBookmarks: (count) => `Fof (${count})`,
  withNotesFilter: (count) => `E tinndinoore (${count})`,
  noBookmarksTitle: 'Alaa maandorde danndaande',
  noBookmarksHint:
    'So aɗa jannga, meeɗ maande maandorde sara aaya ngam danndude ɗum ɗoo e tinndinoore.',
  browseSurahs: 'Yiy doggol suraaji',
  noFilteredBookmarks: 'Alaa maandorde yahdunde e cuɓol ngol',
  showAll: 'Hollit fof',
  readAction: 'Janngude',
  savedOn: (date) => `Danndaa ñalnde ${date}`,
  revelationLabel: (rev) => (rev === 'Mecquoise' ? 'Makka' : 'Madiina'),
  chooseLanguage: "Suɓo ɗemngal maa",
  startReading: "Fuɗɗo janngugol",
  navigation: "Yahdu mawndu",
  mobileNavigation: "Yahdu e telefon",
  searchFilters: "Njiilaw e cuɓe",
  revelationFilter: "Seerndu e nokku jipporgal",
  clearSearch: "Momtu njiilaw",
  juz: "Juzu",
  page: "Hello",
  surahNavigation: "Yahdu hakkunde suuraaji",
  verseTranslation: "Firo aayeeje",
  editionUnavailable: "Firo ndee aaya heɓotaako.",
  surahUnavailable: "Horiima loowde suura.",
  audioUnavailable: "Hejtagol ngol waawa fuɗɗaade.",
  audioPlayer: "Kuutorgal heɗagol Alkur’aana",
  previousVerse: "Aaya ɓennunde",
  nextVerse: "Aaya aroore",
  playRecitation: "Fuɗɗo hejtagol",
  closePlayer: "Uddu kuutorgal heɗagol",
  copyVerse: "Natto aaya",
  deleteBookmark: "Momtu maandere",
  addBookmark: "Ɓeydu maandere",
  removeBookmark: "Ittu maandere",
  listenVerse: n => `Heɗo aaya ${n}`,
  pauseVerse: n => `Sabbo aaya ${n} seeɗa`,
};

const AR_TRANSLATIONS: Translations = {
  appName: 'القرآن الكريم',
  navSurahs: 'فهرس السور',
  navSurahsShort: 'السور',
  navReader: 'قراءة السورة',
  navReaderShort: 'القراءة',
  navBookmarks: 'العلامات',
  navResume: 'متابعة',
  subtitleIndex: 'المصحف الشريف بالرسم العثماني · ١١٤ سورة',
  titleSurahs: 'فهرس السور',
  lastReading: 'آخر قراءة',
  verseOf: (ayah, total) => `الآية ${ayah} من ${total}`,
  surahProgress: 'التقدم في السورة',
  continueReading: 'متابعة القراءة',
  quickAccess: 'وصول سريع',
  quickAccessSubtitle: 'سور يُكثر من تلاوتها',
  searchPlaceholder: 'ابحث عن سورة (بالاسم أو الرقم)...',
  allJuz: 'جميع الأجزاء (١–٣٠)',
  filterAll: 'الكل (١١٤)',
  filterMeccan: 'مكية',
  filterMedinan: 'مدنية',
  surahsDisplayed: (count) => `${count} سورة معروضة`,
  noSurahFound: 'لم يتم العثور على سورة مطابقة للبحث',
  noSurahHint: 'جرّب اسماً آخر أو رقماً بين 1 و 114.',
  resetFilters: 'إعادة ضبط التصفية',
  modeNight: 'الوضع الليلي',
  modeDay: 'الوضع النهاري',
  backToSurahs: 'العودة إلى فهرس السور',
  surahCountLabel: (num) => `السورة ${num} من ١١٤`,
  listenSurah: 'الاستماع للسورة',
  pauseAudio: 'إيقاف مؤقت',
  jumpToVerse: 'الانتقال إلى آية...',
  verseLabel: (num) => `الآية ${num}`,
  versesCountLabel: (count) => `${count} آية`,
  surahPrefix: (num) => `سورة رقم ${num}`,
  currentPosition: 'موضع القراءة',
  personalNote: 'ملاحظة شخصية',
  edit: 'تعديل',
  saveNote: 'حفظ الملاحظة',
  save: 'حفظ',
  cancel: 'إلغاء',
  notePlaceholder: 'اكتب تأملك أو ملاحظتك الشخصية...',
  noteTitleForVerse: (s, a) => `ملاحظة حول الآية ${s}:${a}`,
  changeSurah: 'تغيير السورة',
  readingSettings: 'إعدادات القراءة',
  appLanguageLabel: 'لغة التطبيق',
  nightModeTitle: 'الوضع الليلي (السمة الداكنة)',
  nightModeSubtitle: 'لراحة العين أثناء القراءة الليلية',
  arabicSizeTitle: 'حجم الخط العربي',
  sizeCompact: 'صغير',
  sizeComfortable: 'متوسط',
  sizeLarge: 'كبير',
  arabicFontTitle: 'خط النص العربي',
  latinFontTitle: 'خط النص اللاتيني',
  fontPreviewTitle: 'معاينة الخطوط',
  reciterTitle: 'القارئ',
  savedPositionLabel: 'الموضع المحفوظ',
  retry: 'إعادة المحاولة',
  bookmarksTitle: 'العلامات والملاحظات',
  bookmarksSubtitle: (total, withNotes) => `${total} آية محفوظة · ${withNotes} بملاحظة`,
  savedReadingPosition: 'موضع القراءة المحفوظ',
  resumeAtVerse: 'المتابعة من هذه الآية',
  searchBookmarksPlaceholder: 'ابحث في العلامات والملاحظات...',
  allBookmarks: (count) => `الكل (${count})`,
  withNotesFilter: (count) => `بملاحظات (${count})`,
  noBookmarksTitle: 'لا توجد علامات محفوظة',
  noBookmarksHint: 'أثناء القراءة، اضغط على أيقونة العلامة بجانب أي آية لحفظها هنا.',
  browseSurahs: 'تصفح السور',
  noFilteredBookmarks: 'لا توجد نتائج مطابقة',
  showAll: 'عرض الكل',
  readAction: 'قراءة',
  savedOn: (date) => `حُفظت في ${date}`,
  revelationLabel: (rev) => (rev === 'Mecquoise' ? 'مكية' : 'مدنية'),
  chooseLanguage: "اختر لغتك",
  startReading: "ابدأ القراءة",
  navigation: "التنقل الرئيسي",
  mobileNavigation: "التنقل على الهاتف",
  searchFilters: "البحث والتصفية",
  revelationFilter: "التصفية حسب مكان النزول",
  clearSearch: "مسح البحث",
  juz: "الجزء",
  page: "الصفحة",
  surahNavigation: "التنقل بين السور",
  verseTranslation: "ترجمة الآيات",
  editionUnavailable: "ترجمة هذه الآية غير متاحة.",
  surahUnavailable: "تعذر تحميل السورة.",
  audioUnavailable: "تعذر تشغيل التلاوة.",
  audioPlayer: "مشغل تلاوة القرآن",
  previousVerse: "الآية السابقة",
  nextVerse: "الآية التالية",
  playRecitation: "تشغيل التلاوة",
  closePlayer: "إغلاق مشغل التلاوة",
  copyVerse: "نسخ الآية",
  deleteBookmark: "احذف الإشارة",
  addBookmark: "أضف إشارة",
  removeBookmark: "أزل الإشارة",
  listenVerse: n => `استمع إلى الآية ${n}`,
  pauseVerse: n => `أوقف الآية ${n} مؤقتًا`,
};

const EN_TRANSLATIONS: Translations = {
  appName: "The Noble Quran",
  navSurahs: "Surah index",
  navSurahsShort: "Surahs",
  navReader: "Surah reader",
  navReaderShort: "Reading",
  navBookmarks: "Bookmarks",
  navResume: "Resume",
  subtitleIndex: "Uthmani Arabic text · 114 surahs",
  titleSurahs: "Surah index",
  lastReading: "Last read",
  surahProgress: "Progress in this surah",
  continueReading: "Continue reading",
  quickAccess: "Quick access",
  quickAccessSubtitle: "Frequently read surahs",
  searchPlaceholder: "Search by name or number…",
  allJuz: "All juz (1–30)",
  filterAll: "All (114)",
  filterMeccan: "Meccan",
  filterMedinan: "Medinan",
  noSurahFound: "No surahs match your search",
  noSurahHint: "Try another name or a number from 1 to 114.",
  resetFilters: "Reset filters",
  modeNight: "Dark mode",
  modeDay: "Light mode",
  backToSurahs: "Back to the surah index",
  listenSurah: "Listen to the surah",
  pauseAudio: "Pause",
  jumpToVerse: "Go to verse…",
  currentPosition: "Reading position",
  personalNote: "Personal note",
  edit: "Edit",
  saveNote: "Save note",
  save: "Save",
  cancel: "Cancel",
  notePlaceholder: "Write a reflection or personal reminder…",
  changeSurah: "Change surah",
  readingSettings: "Reading settings",
  appLanguageLabel: "Interface language",
  nightModeTitle: "Dark mode",
  nightModeSubtitle: "Adjust the display for reading at night",
  arabicSizeTitle: "Arabic text size",
  sizeCompact: "Small",
  sizeComfortable: "Medium",
  sizeLarge: "Large",
  arabicFontTitle: "Arabic font",
  latinFontTitle: "Latin font",
  fontPreviewTitle: "Font preview",
  reciterTitle: "Reciter",
  savedPositionLabel: "Saved position",
  retry: "Try again",
  bookmarksTitle: "Bookmarks and notes",
  savedReadingPosition: "Saved reading position",
  resumeAtVerse: "Resume at this verse",
  searchBookmarksPlaceholder: "Search bookmarks and notes…",
  noBookmarksTitle: "No saved bookmarks",
  noBookmarksHint: "Bookmark a verse while reading to find it here and add a note.",
  browseSurahs: "Browse surahs",
  noFilteredBookmarks: "No bookmarks match this filter",
  showAll: "Show all",
  readAction: "Read",
  verseOf: (ayah, total) => `Verse ${ayah} of ${total}`,
  surahsDisplayed: count => `Surahs shown: ${count}`,
  surahCountLabel: num => `Surah ${num} of 114`,
  verseLabel: num => `Verse ${num}`,
  versesCountLabel: count => `Verses: ${count}`,
  surahPrefix: num => `Surah ${num}`,
  noteTitleForVerse: (s, a) => `Note on verse ${s}:${a}`,
  bookmarksSubtitle: (total, withNotes) => `Saved: ${total} · With notes: ${withNotes}`,
  allBookmarks: count => `All (${count})`,
  withNotesFilter: count => `With notes (${count})`,
  savedOn: date => `Saved on ${date}`,
  revelationLabel: rev => rev === 'Mecquoise' ? 'Meccan' : 'Medinan' ,
  chooseLanguage: "Choose your language",
  startReading: "Start reading",
  navigation: "Main navigation",
  mobileNavigation: "Mobile navigation",
  searchFilters: "Search and filters",
  revelationFilter: "Filter by place of revelation",
  clearSearch: "Clear search",
  juz: "Juz",
  page: "Page",
  surahNavigation: "Surah navigation",
  verseTranslation: "Verse translation",
  editionUnavailable: "Translation unavailable for this verse.",
  surahUnavailable: "Unable to load the surah.",
  audioUnavailable: "Unable to play the recitation.",
  audioPlayer: "Quran audio player",
  previousVerse: "Previous verse",
  nextVerse: "Next verse",
  playRecitation: "Play recitation",
  closePlayer: "Close audio player",
  copyVerse: "Copy verse",
  deleteBookmark: "Delete bookmark",
  addBookmark: "Add bookmark",
  removeBookmark: "Remove bookmark",
  listenVerse: n => `Listen to verse ${n}`,
  pauseVerse: n => `Pause verse ${n}`,
};

export const LANGUAGES = [
  { id: 'en', nativeName: 'English', direction: 'ltr', translations: EN_TRANSLATIONS },
  { id: 'ar', nativeName: 'العربية', direction: 'rtl', translations: AR_TRANSLATIONS },
  { id: 'ff', nativeName: 'Fulfulde', direction: 'ltr', translations: FF_TRANSLATIONS },
] as const;

export type AppLanguage = (typeof LANGUAGES)[number]['id'];

export function isAppLanguage(value: unknown): value is AppLanguage {
  return LANGUAGES.some(language => language.id === value);
}

export function getLanguage(language: AppLanguage) {
  return LANGUAGES.find(option => option.id === language)!;
}

export function getTranslations(language: AppLanguage): Translations {
  return getLanguage(language).translations;
}
