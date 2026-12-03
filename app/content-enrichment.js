'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULT_SEED_DIR = path.join(__dirname, 'seed');

function normalizeKey(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizePos(pos) {
  const s = String(pos || '').trim().toLowerCase().replace(/\.$/, '');
  if (s === 'a' || s === 'adj') return 'adj';
  if (s === 'vt' || s === 'vi' || s === 'v') return 'v';
  if (s === 'ad' || s === 'adv') return 'adv';
  return s;
}

function sanitizePhrases(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const clean = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const en = String(item.en || '').trim().replace(/\s+/g, ' ');
    const zh = String(item.zh || '').trim().replace(/\s+/g, ' ');
    if (!en || !zh) continue;
    const key = en.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({ en, zh });
    if (clean.length >= 3) break;
  }
  return clean;
}

function loadSeedExamples(seedDir) {
  const bySourceLine = new Map();
  const byHeadwordPos = new Map();
  const byHeadword = new Map();

  if (!fs.existsSync(seedDir)) return { bySourceLine, byHeadwordPos, byHeadword };

  const files = fs.readdirSync(seedDir)
    .filter(f => f.startsWith('examples-') && f.endsWith('.json'))
    .sort();

  for (const file of files) {
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(path.join(seedDir, file), 'utf8'));
    } catch {
      continue;
    }
    const items = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.examples) ? parsed.examples : []);
    for (const item of items) {
      const text = String(item?.text || '').trim();
      const translation = String(item?.translation || '').trim();
      if (!text || !translation) continue;
      const entry = { text, translation };
      if (item.source_file && Number.isInteger(Number(item.source_line))) {
        const slKey = `${item.source_file}:${Number(item.source_line)}`;
        if (!bySourceLine.has(slKey)) bySourceLine.set(slKey, entry);
      }
      const hw = normalizeKey(item.headword || item.word);
      if (!hw) continue;
      const pos = normalizePos(item.pos);
      if (pos) {
        const hpKey = `${hw}|${pos}`;
        if (!byHeadwordPos.has(hpKey)) byHeadwordPos.set(hpKey, entry);
      }
      if (!byHeadword.has(hw)) byHeadword.set(hw, entry);
    }
  }

  return { bySourceLine, byHeadwordPos, byHeadword };
}

function loadExamSentences(seedDir) {
  const map = new Map();
  const filePath = path.join(seedDir, 'exam-sentences.json');
  if (!fs.existsSync(filePath)) return map;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    for (const [k, v] of Object.entries(parsed || {})) {
      const hw = normalizeKey(k);
      const text = String(v?.text || '').trim();
      const source = String(v?.source || '').trim();
      const translation = String(v?.translation || '').trim();
      if (hw && text) map.set(hw, { text, source, translation });
    }
  } catch {
    // Ignore unreadable exam sentences seed
  }
  return map;
}

function loadPhraseCatalog(seedDir) {
  const map = new Map();
  if (!fs.existsSync(seedDir)) return map;
  const files = fs.readdirSync(seedDir)
    .filter(f => f.startsWith('phrases-') && f.endsWith('.json'))
    .sort();
  for (const file of files) {
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(path.join(seedDir, file), 'utf8'));
    } catch {
      continue;
    }
    for (const [k, v] of Object.entries(parsed || {})) {
      const hw = normalizeKey(k);
      const phrases = sanitizePhrases(v);
      if (hw && phrases.length && !map.has(hw)) {
        map.set(hw, phrases);
      }
    }
  }
  return map;
}

const lookupCache = new Map();

function getEnrichmentLookup(seedDir = DEFAULT_SEED_DIR) {
  let cached = lookupCache.get(seedDir);
  if (!cached) {
    cached = {
      examSentences: loadExamSentences(seedDir),
      phraseCatalog: loadPhraseCatalog(seedDir),
    };
    lookupCache.set(seedDir, cached);
  }
  return cached;
}

function lookupWordEnrichment(headwordOrWord, { seedDir = DEFAULT_SEED_DIR } = {}) {
  const hw = normalizeKey(headwordOrWord);
  if (!hw) {
    return { phrasesJson: '[]', examExample: '', examExampleTranslation: '', examExampleSource: '' };
  }
  const { examSentences, phraseCatalog } = getEnrichmentLookup(seedDir);
  const exam = examSentences.get(hw);
  const phrases = phraseCatalog.get(hw);
  return {
    phrasesJson: phrases && phrases.length ? JSON.stringify(phrases) : '[]',
    examExample: exam?.text || '',
    examExampleTranslation: exam?.translation || '',
    examExampleSource: exam?.source || '',
  };
}

/**
 * Safely enriches `words` with missing bilingual examples, authentic exam sentences,
 * and collocation phrases. Never overwrites existing non-empty values and never
 * touches `progress`, `review_log`, or any user study records.
 */
function enrichWordsDatabase(db, { seedDir = DEFAULT_SEED_DIR, quiet = false } = {}) {
  const cols = new Set(db.prepare('PRAGMA table_info(words)').all().map(c => c.name));
  const hasPhrasesCol = cols.has('phrases_json');
  const hasExamCol = cols.has('exam_example') && cols.has('exam_example_source');

  const rows = db.prepare(`
    SELECT id, word, headword, pos, source_file, source_line,
           example, example_translation
           ${hasPhrasesCol ? ', phrases_json' : ''}
           ${hasExamCol ? ', exam_example, exam_example_translation, exam_example_source' : ''}
    FROM words
  `).all();

  if (!rows.length) {
    return { totalWords: 0, examplesFilled: 0, examSentencesFilled: 0, phrasesFilled: 0 };
  }

  const needExamples = rows.some(r => !String(r.example || '').trim());
  const needExam = hasExamCol && rows.some(r => !String(r.exam_example || '').trim());
  const needPhrases = hasPhrasesCol && rows.some(r => {
    const raw = String(r.phrases_json || '').trim();
    return !raw || raw === '[]';
  });

  if (!needExamples && !needExam && !needPhrases) {
    return { totalWords: rows.length, examplesFilled: 0, examSentencesFilled: 0, phrasesFilled: 0 };
  }

  const seedExamples = needExamples ? loadSeedExamples(seedDir) : null;
  const examSentences = needExam ? loadExamSentences(seedDir) : null;
  const phraseCatalog = needPhrases ? loadPhraseCatalog(seedDir) : null;

  const updExample = db.prepare('UPDATE words SET example = ?, example_translation = ? WHERE id = ?');
  const updExam = hasExamCol
    ? db.prepare('UPDATE words SET exam_example = ?, exam_example_translation = ?, exam_example_source = ? WHERE id = ?')
    : null;
  const updPhrases = hasPhrasesCol
    ? db.prepare('UPDATE words SET phrases_json = ? WHERE id = ?')
    : null;

  let examplesFilled = 0;
  let examSentencesFilled = 0;
  let phrasesFilled = 0;

  db.exec('BEGIN IMMEDIATE');
  try {
    for (const r of rows) {
      const hw = normalizeKey(r.headword || r.word);
      const pos = normalizePos(r.pos);

      if (seedExamples && !String(r.example || '').trim()) {
        let ex = null;
        if (r.source_file && r.source_line != null) {
          ex = seedExamples.bySourceLine.get(`${r.source_file}:${Number(r.source_line)}`) || null;
        }
        if (!ex && hw && pos) {
          ex = seedExamples.byHeadwordPos.get(`${hw}|${pos}`) || null;
        }
        if (!ex && hw) {
          ex = seedExamples.byHeadword.get(hw) || null;
        }
        if (ex) {
          updExample.run(ex.text, ex.translation, r.id);
          examplesFilled++;
        }
      }

      if (examSentences && updExam && !String(r.exam_example || '').trim() && hw) {
        const exam = examSentences.get(hw);
        if (exam) {
          updExam.run(exam.text, exam.translation || '', exam.source || '', r.id);
          examSentencesFilled++;
        }
      }

      if (phraseCatalog && updPhrases && hw) {
        const raw = String(r.phrases_json || '').trim();
        if (!raw || raw === '[]') {
          const phrases = phraseCatalog.get(hw);
          if (phrases && phrases.length) {
            updPhrases.run(JSON.stringify(phrases), r.id);
            phrasesFilled++;
          }
        }
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch {}
    throw err;
  }

  if (!quiet && (examplesFilled || examSentencesFilled || phrasesFilled)) {
    console.log(`[enrichment] words=${rows.length} examples=+${examplesFilled} exam=+${examSentencesFilled} phrases=+${phrasesFilled}`);
  }
  return { totalWords: rows.length, examplesFilled, examSentencesFilled, phrasesFilled };
}

module.exports = {
  enrichWordsDatabase,
  lookupWordEnrichment,
  loadSeedExamples,
  loadExamSentences,
  loadPhraseCatalog,
  sanitizePhrases,
};

if (require.main === module) {
  const { db } = require('./db');
  const res = enrichWordsDatabase(db, { quiet: false });
  console.log('[enrichment] done:', JSON.stringify(res));
}
