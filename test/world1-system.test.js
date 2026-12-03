'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createDatabase } = require('../app/db');
const { createWorldSystem } = require('../app/world-system');
const Catalog = require('../shared/world1-catalog');

function createIsolatedStore(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wordmaster-world1-'));
  const dbPath = path.join(dir, 'test.db');
  const store = createDatabase(dbPath);
  const { db } = store;
  t.after(() => {
    try { db.close(); } catch {}
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const bookId = Number(db.prepare("INSERT INTO wordbooks (name, description, is_builtin) VALUES ('六级核心词汇', '测试词书', 1)").run().lastInsertRowid);
  const insertWord = db.prepare('INSERT INTO words (book_id, word, headword, phonetic, pos, meaning) VALUES (?, ?, ?, ?, ?, ?)');
  const sampleWords = [
    ['serene', 'serene', '/səˈriːn/', 'adj.', '宁静的'],
    ['lucid', 'lucid', '/ˈluːsɪd/', 'adj.', '清晰的'],
    ['summit', 'summit', '/ˈsʌmɪt/', 'n.', '山顶'],
    ['mist', 'mist', '/mɪst/', 'n.', '薄雾'],
    ['ridge', 'ridge', '/rɪdʒ/', 'n.', '山脊'],
    ['valley', 'valley', '/ˈvæli/', 'n.', '山谷'],
    ['brook', 'brook', '/brʊk/', 'n.', '小溪'],
    ['lantern', 'lantern', '/ˈlæntən/', 'n.', '灯笼'],
    ['bamboo', 'bamboo', '/ˌbæmˈbuː/', 'n.', '竹子'],
    ['scroll', 'scroll', '/skrəʊl/', 'n.', '长卷'],
    ['inkstone', 'inkstone', '/ˈɪŋkstəʊn/', 'n.', '砚台'],
    ['pavilion', 'pavilion', '/pəˈvɪljən/', 'n.', '凉亭'],
  ];
  for (const w of sampleWords) insertWord.run(bookId, ...w);
  return { store, db, bookId, ws: createWorldSystem(db) };
}

test('all 33 World 1 cards, pure B&W scroll map, and transparent Little Ink Cat assets exist on disk', () => {
  const staticRoot = path.resolve(__dirname, '..', 'static');
  assert.equal(Catalog.CARDS.length, 33);
  assert.equal(Catalog.STAGES.length, 14);
  assert.ok(fs.existsSync(path.join(staticRoot, Catalog.WORLD.mapAsset.replace(/^\//, ''))));
  assert.ok(fs.existsSync(path.join(staticRoot, Catalog.WORLD.companionAsset.replace(/^\//, ''))));
  for (const card of Catalog.CARDS) {
    const filePath = path.join(staticRoot, card.image.replace(/^\//, ''));
    assert.ok(fs.existsSync(filePath), `Missing card asset: ${card.image}`);
  }
});

test('non-combat stage quiz & completion record witty comments and cumulative achievements without touching spaced repetition', (t) => {
  const { db, bookId, ws } = createIsolatedStore(t);
  const beforeProgress = db.prepare('SELECT COUNT(*) AS n FROM progress').get().n;
  const quiz = ws.getStageQuiz('world1', 1, bookId);
  assert.equal(quiz.stage.id, 1);
  assert.equal(quiz.questions.length, 6);

  // First clear: flawless -> unlocks stage_flawless + world1_stage_1
  const flawless = ws.completeStage('world1', 1, { bookId, answered: 6, firstCorrect: 6, wrongCount: 0 });
  assert.equal(flawless.ok, true);
  assert.equal(flawless.comment.tier, 'perfect');
  assert.ok(flawless.comment.text.length > 5);

  // Second clear with mistakes: unlocks stage_perseverance WITHOUT replacing stage_flawless!
  const rough = ws.completeStage('world1', 2, { bookId, answered: 9, firstCorrect: 4, wrongCount: 3 });
  assert.equal(rough.comment.tier, 'rough');

  const ach = ws.getAchievementsState();
  const ids = new Set(ach.items.filter(i => i.unlocked).map(i => i.id));
  assert.ok(ids.has('stage_flawless'));
  assert.ok(ids.has('stage_perseverance'));
  assert.ok(ids.has('world1_stage_1'));
  assert.equal(ach.items[0].globalUnlockRate, null);

  // Spaced repetition progress table must stay completely untouched!
  const afterProgress = db.prepare('SELECT COUNT(*) AS n FROM progress').get().n;
  assert.equal(afterProgress, beforeProgress);
});

test('World 1 card draws enforce 10-words-per-draw, Scheme 2 soft pity (10 SR+, 35 UR), and duplicate layer unlocking', (t) => {
  const { db, ws } = createIsolatedStore(t);

  // 0 words learned -> cannot real-draw, but simulation works without mutating DB
  const blocked = ws.drawCard('world1');
  assert.equal(blocked.ok, false);
  const sim = ws.drawCard('world1', { simulate: true });
  assert.equal(sim.ok, true);
  assert.equal(sim.simulated, true);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM world_card_draws').get().n, 0);

  // Add 350 correct review logs -> grants 35 draw tickets
  const wordId = db.prepare('SELECT id FROM words LIMIT 1').get().id;
  const logStmt = db.prepare("INSERT INTO review_log (word_id, correct, outcome) VALUES (?, 1, 'first_correct')");
  for (let i = 0; i < 350; i++) logStmt.run(wordId);

  // Force worst-case RNG (0.999 -> always N unless soft pity fires!)
  let srCount = 0;
  let urCount = 0;
  for (let i = 0; i < 35; i++) {
    const r = ws.drawCard('world1', { rand: () => 0.999 });
    assert.equal(r.ok, true);
    if (r.rarity === 'SR') srCount++;
    if (r.rarity === 'UR') urCount++;
  }
  // With 35 worst-case draws: 10th, 20th, 30th trigger SR+ pity (3 SR), and 35th MUST trigger UR pity!
  assert.ok(srCount >= 3, `Expected at least 3 SR pity triggers, got ${srCount}`);
  assert.equal(urCount, 1, '35th draw must guarantee UR pity');

  const cardsState = ws.getCardsState('world1');
  assert.ok(cardsState.cards.some(c => c.count >= 2 && c.unlockedLayers >= 1), 'Duplicate draws unlock deeper layers');
  assert.equal(cardsState.quota.availableDraws, 0);
});


test('adaptive book-world stage counts (6/10/14/28), isolated per-book progress, and book-world achievements', (t) => {
  const { db, ws } = createIsolatedStore(t);

  // Verify 4 adaptive book tiers
  assert.equal(Catalog.bookStagePlan(80, '短词表').stages, 6);
  assert.equal(Catalog.bookStagePlan(600, '中词表').stages, 10);
  assert.equal(Catalog.bookStagePlan(2500, '标准词表').stages, 14);
  const epicPlan = Catalog.bookStagePlan(5600, '考研核心词汇');
  assert.equal(epicPlan.stages, 28);
  assert.equal(epicPlan.chapterCount, 2);

  // Create two custom books (short 6-stage vs medium 10-stage)
  const bShort = db.prepare("INSERT INTO wordbooks (name, description, is_builtin) VALUES ('生词短卷', '测试', 0)").run().lastInsertRowid;
  const bMed = db.prepare("INSERT INTO wordbooks (name, description, is_builtin) VALUES ('中程词卷', '测试', 0)").run().lastInsertRowid;
  const addW = db.prepare('INSERT INTO words (book_id, word, meaning) VALUES (?, ?, ?)');
  for (let i = 1; i <= 20; i++) addW.run(bShort, `short${i}`, `短词释义${i}`);
  for (let i = 1; i <= 180; i++) addW.run(bMed, `med${i}`, `中词释义${i}`);

  const sShort = ws.getWorldState('world1', bShort);
  const sMed = ws.getWorldState('world1', bMed);
  assert.equal(sShort.totalStages, 6);
  assert.equal(sMed.totalStages, 10);
  assert.equal(sShort.clearedCount, 0);
  assert.equal(sMed.clearedCount, 0);

  // Clear stage 1 on bShort only -> must NOT affect bMed progress
  ws.completeStage('world1', 1, { bookId: bShort, answered: 6, firstCorrect: 6, wrongCount: 0 });
  assert.equal(ws.getWorldState('world1', bShort).clearedCount, 1);
  assert.equal(ws.getWorldState('world1', bMed).clearedCount, 0);

  // Book × World dynamic achievements exist and unlock for bShort
  const achs = ws.getAchievementsState();
  const shortStartAch = achs.items.find(a => a.id === `bw_world1_b${bShort}_start`);
  assert.ok(shortStartAch && shortStartAch.unlocked === true, 'Book-specific start achievement should unlock');

  // Multi-world registry exposes world1 + coming_soon worlds
  const list = ws.listWorlds(bShort);
  assert.ok(list.worlds.some(w => w.id === 'world1' && w.status === 'available'));
  assert.ok(list.worlds.some(w => w.id === 'world2' && w.status === 'coming_soon'));
});

test('cheeky negative achievements track idle days, overdue plans, unfinished tasks, mistakes, and hoarded draws', (t) => {
  const { db, bookId, ws } = createIsolatedStore(t);

  // Fresh account should not falsely unlock negative achievements
  const initial = ws.getAchievementsState();
  assert.ok(initial.negativeTotal >= 28, `Expected >= 28 negative achievements, got ${initial.negativeTotal}`);
  assert.ok(initial.positiveTotal >= 38, `Expected >= 38 positive achievements, got ${initial.positiveTotal}`);
  assert.equal(initial.negativeUnlocked, 0);

  // Simulate 10 days idle, overdue plan by 10 days, unfinished due word, 12 wrong answers, 30 correct (3 hoarded draws)
  db.prepare("UPDATE wordbooks SET plan_active = 1, target_date = date('now', 'localtime', '-10 days') WHERE id = ?").run(bookId);
  const wordId = db.prepare('SELECT id FROM words LIMIT 1').get().id;
  db.prepare("INSERT INTO progress (word_id, correct, wrong, streak, last_review, next_due) VALUES (?, 3, 12, 0, datetime('now', 'localtime', '-10 days'), datetime('now', 'localtime', '-2 days'))").run(wordId);
  const logStmt = db.prepare("INSERT INTO review_log (word_id, correct, outcome, ts) VALUES (?, ?, ?, datetime('now', 'localtime', '-10 days'))");
  for (let i = 0; i < 30; i++) logStmt.run(wordId, 1, 'first_correct');
  for (let i = 0; i < 20; i++) logStmt.run(wordId, 0, 'wrong');

  const after = ws.getAchievementsState();
  const unlockedIds = new Set(after.items.filter(i => i.unlocked).map(i => i.id));
  assert.ok(unlockedIds.has('neg_idle_3d'));
  assert.ok(unlockedIds.has('neg_idle_7d'));
  assert.ok(unlockedIds.has('neg_unfinished_task'));
  assert.ok(unlockedIds.has('neg_plan_overdue_1d'));
  assert.ok(unlockedIds.has('neg_plan_overdue_7d'));
  assert.ok(unlockedIds.has('neg_mistake_collector'));
  assert.ok(unlockedIds.has('neg_teflon_brain'));
  assert.ok(unlockedIds.has('neg_hoard_draws'));
  assert.ok(unlockedIds.has('neg_nemesis_3'));
  assert.ok(unlockedIds.has('neg_nemesis_7'));
  assert.ok(unlockedIds.has('neg_nemesis_15'));
  assert.ok(after.negativeUnlocked >= 11);
});

test('expanded Steam-style positive and reverse achievements cover every catalog ID and live World 1 events', (t) => {
  const { db, bookId, ws } = createIsolatedStore(t);

  // Verify every single static achievement ID in Catalog has a live check in evaluateAchievements()
  const { checks } = ws.evaluateAchievements();
  for (const def of Catalog.ACHIEVEMENTS) {
    assert.ok(checks[def.id], `Missing evaluation check for achievement ID: ${def.id}`);
  }

  // Trigger World 1 timeout + demotion + ink zero -> unlocks neg_timeout_first, neg_demoted_first, neg_ink_zero
  const words = db.prepare('SELECT id FROM words ORDER BY id ASC LIMIT 3').all();
  db.prepare(`INSERT INTO progress (word_id, correct, wrong, streak, review_level, last_review, next_due)
    VALUES (?, 5, 0, 3, 3, datetime('now','localtime','-1 day'), datetime('now','localtime','+7 days'))`).run(words[0].id);
  const timeoutRes = ws.demoteWordOnTimeout(words[0].id, { inkAfter: 0 });
  const timeoutAchIds = new Set((timeoutRes.newlyUnlockedAchievements || []).map(a => a.id));
  assert.ok(timeoutAchIds.has('neg_timeout_first'));
  assert.ok(timeoutAchIds.has('neg_demoted_first'));
  assert.ok(timeoutAchIds.has('neg_ink_zero'));

  // Trigger full-ink flawless clear + barely-survived clear
  const fullClear = ws.completeStage('world1', 1, { bookId, answered: 6, firstCorrect: 6, wrongCount: 0, inkLeft: 100 });
  assert.ok((fullClear.newlyUnlockedAchievements || []).some(a => a.id === 'stage_full_ink'));

  const barelyClear = ws.completeStage('world1', 2, { bookId, answered: 10, firstCorrect: 4, wrongCount: 4, inkLeft: 10 });
  const barelyIds = new Set((barelyClear.newlyUnlockedAchievements || []).map(a => a.id));
  assert.ok(barelyIds.has('neg_stage_barely'));
  assert.ok(barelyIds.has('neg_stage_rough'));

  // Trigger nemesis redemption + 3-day streak + first-miss curse
  db.prepare(`INSERT INTO progress (word_id, correct, wrong, streak, review_level) VALUES (?, 4, 4, 3, 3)`).run(words[1].id);
  db.prepare("INSERT INTO review_log (word_id, correct, outcome, ts) VALUES (?, 0, 'wrong', datetime('now','localtime','-2 days'))").run(words[1].id);
  db.prepare("INSERT INTO review_log (word_id, correct, outcome, ts) VALUES (?, 1, 'first_correct', datetime('now','localtime','-1 days'))").run(words[1].id);
  db.prepare("INSERT INTO review_log (word_id, correct, outcome, ts) VALUES (?, 1, 'first_correct', datetime('now','localtime'))").run(words[1].id);

  const finalState = ws.getAchievementsState();
  const unlocked = new Set(finalState.items.filter(i => i.unlocked).map(i => i.id));
  assert.ok(unlocked.has('redeem_nemesis'));
  assert.ok(unlocked.has('streak_3d'));
  assert.ok(unlocked.has('neg_first_miss_curse'));
});

test('timeout penalty demotes learned words back to unfamiliar (0% familiarity, due immediately) while keeping unlearned words unlearned', (t) => {
  const { db, ws } = createIsolatedStore(t);
  const Domain = require('../shared/domain');
  const words = db.prepare('SELECT id, word FROM words ORDER BY id ASC LIMIT 2').all();
  const learnedId = words[0].id;
  const unlearnedId = words[1].id;

  // Give learnedId strong familiarity (review_level = 4, streak = 4, next_due = +15 days)
  db.prepare(`INSERT INTO progress (word_id, correct, wrong, streak, review_level, first_studied, last_review, next_due)
    VALUES (?, 6, 0, 4, 4, datetime('now','localtime','-20 days'), datetime('now','localtime','-1 day'), datetime('now','localtime','+15 days'))`)
    .run(learnedId);
  db.prepare("INSERT INTO recall_cycles (word_id, cycle_id, state_json) VALUES (?, 'c1', '{}')").run(learnedId);

  const beforeRow = db.prepare('SELECT review_level, streak, wrong, next_due FROM progress WHERE word_id = ?').get(learnedId);
  assert.ok(Domain.calculateFamiliarity(beforeRow).percent >= 70);

  const resLearned = ws.demoteWordOnTimeout(learnedId);
  assert.equal(resLearned.ok, true);
  assert.equal(resLearned.demoted, true);
  assert.equal(resLearned.familiarityPercent, 0);

  const afterRow = db.prepare('SELECT review_level, streak, wrong, next_due FROM progress WHERE word_id = ?').get(learnedId);
  assert.equal(afterRow.review_level, 0);
  assert.equal(afterRow.streak, 0);
  assert.equal(afterRow.wrong, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM recall_cycles WHERE word_id = ?').get(learnedId).n, 0);
  assert.equal(Domain.calculateFamiliarity(afterRow).percent, 0);

  // Unlearned word stays unlearned (no fake progress row created)
  const resUnlearned = ws.demoteWordOnTimeout(unlearnedId);
  assert.equal(resUnlearned.ok, true);
  assert.equal(resUnlearned.demoted, false);
  assert.equal(resUnlearned.status, 'remains_unlearned');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM progress WHERE word_id = ?').get(unlearnedId).n, 0);
});
