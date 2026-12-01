import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import { VersePassage, verseClipboardText } from '../src/components/VersePassage';
import { getTranslations } from '../src/data/i18n';
import { TRANSLATORS } from '../src/services/quranService';

test('reader card and copy use the selected text, never a legacy French field', () => {
  const ayah = {
    n: 1, g: 1, j: 1, p: 1, ar: 'original Arabic fixture',
    translation: 'published edition fixture', fr: 'legacy French fixture',
  };
  const edition = 'en.pickthall' as const;
  const translator = TRANSLATORS[edition];
  const t = getTranslations('en');
  const props = { ayah, edition, arabicSizeClass: '', showTranslation: true, unavailable: t.editionUnavailable } as const;
  const card = renderToStaticMarkup(createElement(VersePassage, props));
  assert.match(card, /data-arabic="true" lang="ar" dir="rtl"/);
  assert.match(card, /data-translation="en.pickthall" lang="en" dir="ltr"/);
  assert.match(card, /original Arabic fixture/);
  assert.match(card, /published edition fixture/);
  assert.doesNotMatch(card, /legacy French fixture/);
  const copied = verseClipboardText(ayah, 'Quran (1:1)', translator, props.unavailable, true);
  assert.equal(copied, `original Arabic fixture\n\npublished edition fixture\n— ${translator}\n\nQuran (1:1)`);

  const offline = { ...ayah, translation: undefined };
  const arabicFallback = getTranslations('ar').editionUnavailable;
  const offlineCard = renderToStaticMarkup(createElement(VersePassage, { ...props, ayah: offline, unavailable: arabicFallback }));
  assert.ok(offlineCard.includes(arabicFallback));
  assert.doesNotMatch(offlineCard, /legacy French fixture/);
  assert.equal(verseClipboardText(offline, 'Quran (1:1)', translator, arabicFallback, false), 'original Arabic fixture\n\nQuran (1:1)');
});
