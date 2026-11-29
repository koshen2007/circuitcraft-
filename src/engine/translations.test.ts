import test from 'node:test';
import assert from 'node:assert/strict';
import { getEditorialUI, getUI, LANGUAGES, pickLangText } from '../data/translations';

test('supports 12 languages with Hinglish first and complete UI + Editorial dictionaries', () => {
  assert.equal(LANGUAGES.length, 12);
  assert.equal(LANGUAGES[0].code, 'hinglish');

  for (const lang of LANGUAGES) {
    const ui = getUI(lang.code);
    const ed = getEditorialUI(lang.code);

    assert.ok(ui.runSimulation.length > 0, `runSimulation missing for ${lang.code}`);
    assert.ok(ui.botQuickPrompts.length >= 3, `botQuickPrompts missing for ${lang.code}`);
    assert.ok(ed.navBoards.length > 0, `navBoards missing for ${lang.code}`);
    assert.ok(ed.wbHeading.length > 0, `wbHeading missing for ${lang.code}`);
    assert.ok(ed.compareHeading.length > 0, `compareHeading missing for ${lang.code}`);
    assert.ok(ed.aiTutorBtn.length > 0, `aiTutorBtn missing for ${lang.code}`);
  }
});

test('pickLangText returns Hinglish for Hinglish and Hindi/Indian fallbacks, English for English', () => {
  const sample = { en: 'Hello Hardware', hinglish: 'Namaste Hardware' };
  assert.equal(pickLangText(sample, 'hinglish'), 'Namaste Hardware');
  assert.equal(pickLangText(sample, 'hi'), 'Namaste Hardware');
  assert.equal(pickLangText(sample, 'en'), 'Hello Hardware');
  assert.equal(pickLangText({ ...sample, hi: 'नमस्ते हार्डवेयर' }, 'hi'), 'नमस्ते हार्डवेयर');
});
