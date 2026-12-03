'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createDatabase } = require('../app/db');
const { enrichWordsDatabase } = require('../app/content-enrichment');
const LC = require('../shared/learning-context');

test('migration v18 and enrichWordsDatabase safely backfill examples, exam sentences, and CET4/6 phrases without touching progress or user edits', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wordmaster-enrich-'));
  const dbPath = path.join(dir, 'test.db');
  const store = createDatabase(dbPath);
  const { db } = store;
  t.after(() => {
    try { db.close(); } catch {}
    fs.rmSync(dir, { recursive: true, force: true });
  });

  assert.ok(store.getSchemaVersion() >= 18);

  const bookId = Number(db.prepare("INSERT INTO wordbooks (name, description, is_builtin) VALUES ('四级核心词汇', '测试', 1)").run().lastInsertRowid);
  const ins = db.prepare('INSERT INTO words (book_id, word, headword, pos, meaning, example, example_translation, phrases_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const idAbandon = Number(ins.run(bookId, 'abandon', 'abandon', 'vt.', '放弃，抛弃', '', '', '[]').lastInsertRowid);
  const idAbility = Number(ins.run(bookId, 'ability', 'ability', 'n.', '能力', 'My custom example.', '我的自定义例句。', JSON.stringify([{ en: 'custom phrase', zh: '自定义短语' }])).lastInsertRowid);

  // Add existing study progress row to verify enrichment never touches progress
  db.prepare("INSERT INTO progress (word_id, correct, wrong, streak, review_level) VALUES (?, 4, 1, 2, 2)").run(idAbandon);

  const first = enrichWordsDatabase(db, { quiet: true });
  assert.equal(first.examplesFilled, 1, 'should fill missing example for abandon without overwriting ability');
  assert.equal(first.examSentencesFilled, 2, 'should fill authentic exam sentences for both abandon and ability');
  assert.equal(first.phrasesFilled, 1, 'should fill phrases for abandon without overwriting custom phrases on ability');

  const rowAbandon = db.prepare('SELECT * FROM words WHERE id = ?').get(idAbandon);
  assert.ok(rowAbandon.example.length > 5);
  assert.ok(rowAbandon.example_translation.length > 2);
  assert.ok(rowAbandon.exam_example.toLowerCase().includes('abandon'));
  assert.ok(rowAbandon.exam_example_source.length > 3);
  const abandonPhrases = LC.parsePhrases(rowAbandon);
  assert.ok(abandonPhrases.length >= 2 && abandonPhrases.length <= 3);

  const rowAbility = db.prepare('SELECT * FROM words WHERE id = ?').get(idAbility);
  assert.equal(rowAbility.example, 'My custom example.');
  assert.equal(rowAbility.example_translation, '我的自定义例句。');
  assert.deepEqual(LC.parsePhrases(rowAbility), [{ en: 'custom phrase', zh: '自定义短语' }]);

  const prog = db.prepare('SELECT correct, wrong, streak, review_level FROM progress WHERE word_id = ?').get(idAbandon);
  assert.deepEqual({ ...prog }, { correct: 4, wrong: 1, streak: 2, review_level: 2 });

  // Second run must be completely idempotent
  const second = enrichWordsDatabase(db, { quiet: true });
  assert.equal(second.examplesFilled, 0);
  assert.equal(second.examSentencesFilled, 0);
  assert.equal(second.phrasesFilled, 0);
});

test('WordMasterLearningContext parses phrases, extracts exam sentences, and safely highlights target words', () => {
  assert.deepEqual(LC.parsePhrases({ phrases_json: 'not-json' }), []);
  assert.deepEqual(
    LC.parsePhrases({ phrases_json: JSON.stringify([{ en: 'abandon a plan', zh: '放弃计划' }]) }),
    [{ en: 'abandon a plan', zh: '放弃计划' }]
  );

  const hl1 = LC.highlightWordHtml('They abandoned the old plan <script>.', { headword: 'abandon' });
  assert.ok(hl1.includes('<mark class="study-word-hl">abandoned</mark>'));
  assert.ok(hl1.includes('&lt;script&gt;'));

  const hl2 = LC.highlightWordHtml('Her abilities improved quickly.', { headword: 'ability' });
  assert.ok(hl2.includes('<mark class="study-word-hl">abilities</mark>'));

  const exam = LC.examSentence({ exam_example: 'Willpower is the ability to control yourself.', exam_example_source: '2024年6月 英语四级 · 阅读真题' });
  assert.equal(exam.source, '2024年6月 英语四级 · 阅读真题');
});

test('WordMasterLearningContext normalizes dirty headwords, phrase shorthand, and English TTS voice preference', () => {
  assert.equal(LC.normalizeWordSpeech('begin(began,begun) [bɪˈɡɪn]\uE009'), 'begin');
  assert.equal(LC.normalizeWordSpeech('analysis [əˈnæləsɪs] (pl'), 'analysis');
  assert.equal(LC.normalizeWordSpeech('attribute 1'), 'attribute');
  assert.equal(LC.normalizeWordSpeech('am/æm/'), 'am');
  assert.equal(LC.normalizeWordSpeech('silentˈsailənt]'), 'silent');
  assert.equal(LC.normalizeWordSpeech('oˈclock'), "o'clock");
  assert.equal(LC.normalizeWordSpeech('Mom =Mum'), 'Mom');
  assert.equal(LC.normalizeWordSpeech('a.m./A.M.'), 'a.m.');
  assert.equal(LC.normalizeWordSpeech('council(l)or'), 'councillor');
  assert.equal(LC.normalizeWordSpeech('question(n)aire'), 'questionnaire');
  assert.equal(LC.normalizeWordSpeech('employe(e)'), 'employee');
  assert.equal(LC.normalizeWordSpeech('epilog(ue)'), 'epilogue');
  assert.equal(LC.normalizeWordSpeech('practice(s)e'), 'practice');
  assert.equal(LC.normalizeWordSpeech('Olympic(s)'), 'Olympic');
  assert.equal(LC.normalizeWordSpeech('café'), 'café');

  assert.equal(LC.normalizeUtteranceSpeech('commend sb for bravery'), 'commend somebody for bravery');
  assert.equal(LC.normalizeUtteranceSpeech("take sb's advice"), "take somebody's advice");
  assert.equal(LC.normalizeUtteranceSpeech('do sth. useful'), 'do something useful');
  assert.equal(LC.normalizeUtteranceSpeech('not only ... but also'), 'not only, but also');
  assert.equal(LC.normalizeUtteranceSpeech('ascribe ... to'), 'ascribe, to');
  assert.equal(
    LC.normalizeUtteranceSpeech('In 2014, 30% of students (ages 18-22) passed.'),
    'In 2014, 30% of students (ages 18-22) passed.'
  );

  const basicGb = { lang: 'en-GB', name: 'Microsoft George' };
  const naturalGb = { lang: 'en-GB', name: 'Microsoft Libby Online (Natural)' };
  const us = { lang: 'en-US', name: 'Google US English' };
  assert.equal(LC.selectEnglishVoice([us, basicGb, naturalGb]), naturalGb);
  assert.equal(LC.selectEnglishVoice([us, basicGb]), basicGb);
  assert.equal(LC.selectEnglishVoice([us]), us);
  assert.equal(LC.selectEnglishVoice([{ lang: 'zh-CN', name: 'Xiaoxiao' }]), null);
});
