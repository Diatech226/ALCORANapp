import { createContext, useContext } from 'react';
import { InterfaceLanguage } from './types/quran';

export const LanguageContext = createContext<InterfaceLanguage>('fr');
const rows = `
Tajwîd classique|Classical tajwid|التجويد التقليدي|Tajwiid aada
Sourates affichées : {n}|Surahs shown: {n}|السور المعروضة: {n}|Suuraaji kolliraaɗi: {n}
Signets enregistrés : {n}|Saved bookmarks: {n}|الإشارات المحفوظة: {n}|Maantore danndaaɗe: {n}
Avec une note : {n}|With a note: {n}|مع ملاحظة: {n}|E binndol: {n}
Langue de l’interface|Interface language|لغة الواجهة|Ɗemngal kuutorgal
Choisissez votre langue|Choose your language|اختر لغتك|Suɓo ɗemngal maa
Le Noble Coran|The Noble Quran|القرآن الكريم|Alkur'aana Tedduɗo
Navigation principale|Main navigation|التنقل الرئيسي|Yahdu mawndu
Liste des Sourates|List of surahs|قائمة السور|Doggol suuraaji
Lecture de la Sourate|Surah reader|قراءة السورة|Janngugol suura
Signets (|Bookmarks (|الإشارات (|Maantore (
Reprendre|Resume|متابعة|Jokku
Navigation mobile|Mobile navigation|التنقل على الهاتف|Yahdu e telefon
Sourates|Surahs|السور|Suuraaji
Lecture|Reading|القراءة|Janngugol
Signets|Bookmarks|الإشارات|Maantore
Vos repères personnels|Your saved references|مراجعك المحفوظة|Maantore maa
Signets et notes|Bookmarks and notes|الإشارات والملاحظات|Maantore e binndanɗe
verset|verse|آية|aaya
enregistré|saved|محفوظة|danndaama
avec note personnelle|with a personal note|مع ملاحظة شخصية|e binndol keeriiŋol
Dernière position de lecture|Last reading position|موضع القراءة الأخير|Nokku janngugol cakkitiiɗo
Position de lecture sauvegardée|Saved reading position|موضع القراءة المحفوظ|Nokku janngugol danndaaɗo
Verset|Verse|الآية|Aaya
sur|of|من|e
· Juz|· Juz|· الجزء|· Juzu
Reprendre à ce verset|Resume at this verse|متابعة القراءة من هذه الآية|Jokku e ndee aaya
Filtrer les signets|Filter bookmarks|تصفية الإشارات|Seerndu maantore
Rechercher dans vos signets et notes...|Search bookmarks and notes…|ابحث في الإشارات والملاحظات…|Yiylo e maantore e binndanɗe…
Rechercher dans les signets|Search bookmarks|البحث في الإشارات|Yiylo e maantore
Effacer la recherche|Clear search|مسح البحث|Momtu njiilaw
Tous (|All (|الكل (|Kala (
Avec notes (|With notes (|مع ملاحظات (|E binndanɗe (
Aucun signet enregistré|No saved bookmarks|لا توجد إشارات محفوظة|Alaa maantore danndaaɗe
Parcourir les sourates|Browse surahs|تصفح السور|Yiylo e suuraaji
Aucun signet ne correspond à ce filtre|No bookmarks match this filter|لا توجد إشارات تطابق هذا المرشح|Hay maantore goote jaabaa cuɓol ngol
Tout afficher|Show all|عرض الكل|Hollu kala
Liste des signets|Bookmark list|قائمة الإشارات|Doggol maantore
· Enregistré le|· Saved on|· حُفظ في|· Danndaama e
Lire|Read|اقرأ|Janngu
Note personnelle|Personal note|ملاحظة شخصية|Binndol keeriiŋol
Ajouter une réflexion personnelle...|Add a personal reflection…|أضف تأملاً شخصيًا…|Ɓeydu miijo maa…
Annuler|Cancel|إلغاء|Haaytu
Enregistrer|Save|حفظ|Danndu
Lecteur audio du Coran|Quran audio player|مشغل تلاوة القرآن|Kuutorgal heɗagol Alkur'aana
· Verset|· Verse|· الآية|· Aaya
Verset précédent|Previous verse|الآية السابقة|Aaya ɓennunde
Mettre en pause|Pause|إيقاف مؤقت|Sabbo seeɗa
Lire la récitation|Play recitation|تشغيل التلاوة|Fuɗɗo hejtagol
Verset suivant|Next verse|الآية التالية|Aaya aroore
Fermer le lecteur audio|Close audio player|إغلاق مشغل التلاوة|Uddu kuutorgal heɗagol
Saint Coran · Arabe & Français|Holy Quran · Arabic and translations|القرآن الكريم · النص العربي والترجمات|Alkur'aana · Arabre e firooji
Texte arabe uthmanique et traduction française de Muhammad Hamidullah · 114 sourates|Uthmani Arabic text and translations · 114 surahs|النص العثماني والترجمات · ١١٤ سورة|Binndi Arabre Uthmaani e firooji · suuraaji 114
Reprise de lecture|Continue reading|متابعة القراءة|Jokku janngugol
Dernière lecture|Last read|آخر قراءة|Janngugol sakkitiingol
Progression dans la sourate|Surah reading progress|تقدم القراءة في السورة|Yahrude janngugol e suura
Poursuivre la lecture|Continue reading|تابع القراءة|Jokku janngugol
Accès rapide|Quick access|وصول سريع|Naatugol yaawngol
Sourates fréquemment méditées|Surahs for reflection|سور للتأمل|Suuraaji ngam miijagol
Recherche et filtres|Search and filters|البحث والتصفية|Njiilaw e cuɓe
Rechercher une sourate (nom, numéro, traduction)...|Search for a surah (name or number)…|ابحث عن سورة بالاسم أو الرقم…|Yiylo suura e innde walla limoore…
Rechercher une sourate|Search for a surah|البحث عن سورة|Yiylo suura
Filtrer par Juz|Filter by juz|التصفية حسب الجزء|Seerndu e juzu
Tous les Juz (1–30)|All juz (1–30)|جميع الأجزاء (١–٣٠)|Juzuuli fof (1–30)
Juz|Juz|الجزء|Juzu
Filtrer par lieu de révélation|Filter by place of revelation|التصفية حسب مكان النزول|Seerndu e nokku jipporgal
Toutes (114)|All (114)|الكل (١١٤)|Kala (114)
Mecquoise|Meccan|مكية|Makkiyya
Mecquoises|Meccan|مكية|Makkiyya
Médinoise|Medinan|مدنية|Madaniyya
Médinoises|Medinan|مدنية|Madaniyya
sourate|surah|سورة|suura
affichée|shown|معروضة|hollaama
Aucune sourate ne correspond à votre recherche|No surahs match your search|لا توجد سور تطابق بحثك|Alaa suura jaabuɗo njiilaw maa
Essayez un autre nom français, une translittération ou un numéro entre 1 et 114.|Try another name, transliteration, or a number from 1 to 114.|جرّب اسمًا آخر أو رقمًا بين ١ و١١٤.|Ƴeewto innde woɗnde walla limoore hakkunde 1 e 114.
Réinitialiser les filtres|Reset filters|إعادة ضبط التصفية|Momtu cuɓe
Index des sourates|Surah index|فهرس السور|Doggol suuraaji
v.|v.|آية|a.
Traduction des versets|Verse translation|ترجمة الآيات|Firo aayeeje
Afficher la traduction|Show translation|إظهار الترجمة|Hollu firo
Édition de traduction|Translation edition|طبعة الترجمة|Yamre firo
Taille de l’écriture arabe|Arabic text size|حجم الخط العربي|Mawnde binndi Arabre
Compact|Compact|صغير|Pamarel
Confort|Medium|متوسط|Hakkunde
Grand|Large|كبير|Mawɗo
Récitateur audio|Reciter|القارئ|Janngoowo
Retour à la liste des sourates|Back to the surah list|العودة إلى قائمة السور|Rutto e doggol suuraaji
Paramètres de lecture|Reading settings|إعدادات القراءة|Teelte janngugol
Sourate|Surah|السورة|Suura
sur 114|of 114|من ١١٤|e 114
versets · Juz|verses · Juz|آيات · الجزء|aayeeje · Juzu
Écouter la sourate|Listen to the surah|استمع إلى السورة|Heɗo suura
Aller au verset|Go to verse|انتقل إلى الآية|Yah e aaya
Aller au verset...|Go to verse…|انتقل إلى الآية…|Yah e aaya…
Réessayer|Try again|حاول مرة أخرى|Fuɗɗito
Versets de la sourate|Surah verses|آيات السورة|Aayeeje suura
Page|Page|الصفحة|Hello
Position actuelle|Current position|الموضع الحالي|Nokku jooni
Marquer comme position de lecture|Set as reading position|تعيين موضع القراءة|Maanto nokku janngugol
Écouter ce verset|Listen to this verse|استمع إلى هذه الآية|Heɗo ndee aaya
Ajouter ou modifier une note|Add or edit a note|إضافة ملاحظة أو تعديلها|Ɓeydu walla waylu binndol
Retirer des signets|Remove bookmark|إزالة الإشارة|Ittu maandere
Enregistrer dans les signets|Add bookmark|إضافة إشارة|Ɓeydu maandere
Copier le verset|Copy verse|نسخ الآية|Natto aaya
Modifier|Edit|تعديل|Waylu
Note personnelle sur le verset|Personal note on the verse|ملاحظة شخصية على الآية|Binndol maa e aaya
Écrivez votre réflexion ou un rappel personnel...|Write a reflection or personal reminder…|اكتب تأملاً أو تذكيرًا شخصيًا…|Winndu miijo walla siftinoore maa…
Enregistrer la note|Save note|حفظ الملاحظة|Danndu binndol
Navigation entre les sourates|Surah navigation|التنقل بين السور|Yahdu hakkunde suuraaji
Outils de lecture|Reading tools|أدوات القراءة|Kuutorɗe janngugol
Changer de sourate|Change surah|تغيير السورة|Waylu suura
Sélectionner une sourate|Select a surah|اختر سورة|Suɓo suura
Confort de lecture|Reading preferences|تفضيلات القراءة|Cuɓe janngugol
Position enregistrée|Saved position|الموضع المحفوظ|Nokku danndaaɗo
(v.|(v.|(آية|(a.
Fermer|Close|إغلاق|Uddu
Traduction indisponible pour ce verset.|Translation unavailable for this verse.|ترجمة هذه الآية غير متاحة.|Firo ndee aaya heɓotaako.
Impossible de lire la récitation.|Unable to play the recitation.|تعذر تشغيل التلاوة.|Hejtagol ngol waawa fuɗɗaade.
Impossible de charger la sourate.|Unable to load the surah.|تعذر تحميل السورة.|Horiima loowde suura.
Marquer le verset {n} comme position de lecture|Set verse {n} as the reading position|عيّن الآية {n} موضعًا للقراءة|Maanto aaya {n} nokku janngugol
Mettre en pause le verset {n}|Pause verse {n}|أوقف الآية {n} مؤقتًا|Sabbo aaya {n} seeɗa
Écouter le verset {n}|Listen to verse {n}|استمع إلى الآية {n}|Heɗo aaya {n}
Note sur le verset {n}|Note on verse {n}|ملاحظة على الآية {n}|Binndol e aaya {n}
Retirer le verset {n} des signets|Remove verse {n} from bookmarks|أزل إشارة الآية {n}|Ittu maandere aaya {n}
Ajouter le verset {n} aux signets|Bookmark verse {n}|أضف إشارة للآية {n}|Maanto aaya {n}
Copier le verset {n}|Copy verse {n}|انسخ الآية {n}|Natto aaya {n}
Modifier la note du verset {n}|Edit the note for verse {n}|عدّل ملاحظة الآية {n}|Waylu binndol aaya {n}
Supprimer le signet {n}|Delete bookmark {n}|احذف الإشارة {n}|Momtu maandere {n}
Lors de votre lecture, touchez l’icône signet à côté d’un verset pour le retrouver ici et y associer une note personnelle.|Bookmark a verse while reading to find it here and add a personal note.|ضع إشارة بجانب آية أثناء القراءة لتجدها هنا وتضيف إليها ملاحظة.|Maanto aaya tuma janngugol ngam yiytude ɗum ɗoo e ɓeydude binndol maa.
`;

const aliases: Record<string, string> = {
  audioUnavailable: 'Impossible de lire la récitation.',
  surahUnavailable: 'Impossible de charger la sourate.',
  translationUnavailable: 'Traduction indisponible pour ce verset.',
};

const messages = new Map(rows.trim().split('\n').map(row => {
  const [fr, en, ar, ff] = row.split('|');
  return [fr, { fr, en, ar, ff }] as const;
}));

export function useInterfaceLanguage() { return useContext(LanguageContext); }

export function translate(language: InterfaceLanguage, key: string, value?: string | number) {
  const source = aliases[key] ?? key.replace(/\s+/g, ' ').trim();
  const text = messages.get(source)?.[language] ?? key;
  return value === undefined ? text : text.replace('{n}', String(value));
}

export function useLanguage() {
  const language = useInterfaceLanguage();
  return (key: string, value?: string | number) => translate(language, key, value);
}

export const languages = [
  ['fr', 'Français'],
  ['en', 'English'],
  ['ar', 'العربية'],
  ['ff', 'Fulfulde'],
] as const;

export function LanguageSelect({ language, onChange }: {
  language: InterfaceLanguage | null;
  onChange: (language: InterfaceLanguage) => void;
}) {
  const t = useLanguage();
  return (
    <label className="block text-sm font-semibold">
      {t('Langue de l’interface')}
      <select className="block w-full min-h-11 mt-1" value={language ?? 'fr'}
        onChange={event => onChange(event.target.value as InterfaceLanguage)}>
        {languages.map(([id, name]) => <option key={id} lang={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}
