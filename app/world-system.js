'use strict';

const Catalog = require('../shared/world1-catalog');
const Domain = require('../shared/domain');

function createWorldSystem(db) {
  const localDay = () => db.prepare("SELECT date('now','localtime') day").get().day;
  const localHour = () => Number(db.prepare("SELECT CAST(strftime('%H','now','localtime') AS INTEGER) h").get().h);

  function ensureSeeded() {
    const w = Catalog.WORLD;
    db.prepare(`INSERT OR IGNORE INTO worlds (id, name, subtitle, theme, description, map_asset, companion_asset, stage_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
      w.id, w.name, w.subtitle, w.theme, w.description, w.mapAsset, w.companionAsset, w.stageCount
    );
    db.prepare('INSERT OR IGNORE INTO world_pity_state (world_id, since_sr, since_ur, total_draws) VALUES (?, 0, 0, 0)')
      .run(w.id);
    db.exec(`CREATE TABLE IF NOT EXISTS user_stat_counters (
      key TEXT PRIMARY KEY,
      value INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    )`);

    // Ensure all active wordbooks are mapped to world1 by default (many-to-many table)
    const books = db.prepare(`SELECT b.id, b.name FROM wordbooks b
      WHERE NOT EXISTS (SELECT 1 FROM book_history h WHERE h.book_id = b.id)`).all();
    const bindStmt = db.prepare(`INSERT OR IGNORE INTO world_books (world_id, book_id, is_default, easter_egg_json)
      VALUES (?, ?, 1, ?)`);
    for (const book of books) {
      const egg = Catalog.BOOK_EASTER_EGGS[book.name] || {
        note: `「${book.name}」已挂入《山河补墨》，系统将按全书词量自动匹配专属关数与书世界成就。`,
        catLine: `带着「${book.name}」来补墨？行，本喵按你的词量排好关数，一页页陪你走完！`,
      };
      bindStmt.run(w.id, book.id, JSON.stringify(egg));
    }
  }

  function listBooksForWorld(worldId = Catalog.WORLD_ID) {
    ensureSeeded();
    const rows = db.prepare(`
      SELECT b.id, b.name, b.description, b.is_builtin, wb.is_default, wb.easter_egg_json,
        (SELECT COUNT(*) FROM words w WHERE w.book_id = b.id) AS total_words,
        (SELECT COUNT(*) FROM progress p JOIN words w ON w.id = p.word_id WHERE w.book_id = b.id) AS learned_words,
        (SELECT COUNT(*) FROM world_book_stage_progress sp WHERE sp.world_id = ? AND sp.book_id = b.id) AS cleared_stages
      FROM wordbooks b
      LEFT JOIN world_books wb ON wb.book_id = b.id AND wb.world_id = ?
      WHERE NOT EXISTS (SELECT 1 FROM book_history h WHERE h.book_id = b.id)
      ORDER BY b.is_builtin DESC, b.id ASC
    `).all(worldId, worldId);

    return rows.map(r => {
      let easterEgg = {};
      try { easterEgg = JSON.parse(r.easter_egg_json || '{}'); } catch {}
      const plan = Catalog.bookStagePlan(r.total_words, r.name);
      const bookAchs = Catalog.bookWorldAchievements({ id: r.id, name: r.name, totalWords: r.total_words }, worldId);
      return {
        id: r.id,
        name: r.name,
        description: r.description,
        isBuiltin: Boolean(r.is_builtin),
        bound: r.is_default !== null,
        isDefault: Boolean(r.is_default),
        totalWords: r.total_words,
        learnedWords: r.learned_words,
        clearedStages: r.cleared_stages || 0,
        plan,
        achievementCount: bookAchs.length,
        easterEgg,
      };
    });
  }

  function listWorlds(preferredBookId = null) {
    ensureSeeded();
    const books = listBooksForWorld(Catalog.WORLD_ID);
    const activeBook = books.find(b => b.id === Number(preferredBookId))
      || books.find(b => b.learnedWords > 0)
      || books[0]
      || null;
    const quota = getDrawQuota(Catalog.WORLD_ID);
    const cardsOwned = db.prepare('SELECT COUNT(*) AS n FROM world_card_collection WHERE world_id = ?').get(Catalog.WORLD_ID).n;

    return {
      activeBook,
      books,
      worlds: Catalog.WORLDS.map(w => {
        if (w.id === Catalog.WORLD_ID) {
          const plan = activeBook ? activeBook.plan : Catalog.bookStagePlan(2000);
          return {
            ...w,
            stageCount: plan.stages,
            clearedCount: activeBook ? activeBook.clearedStages : 0,
            cardsOwned,
            totalCards: Catalog.CARDS.length,
            availableDraws: quota.availableDraws,
            bookPlan: plan,
          };
        }
        return {
          ...w,
          clearedCount: 0,
          cardsOwned: 0,
          totalCards: 0,
          availableDraws: 0,
          bookPlan: null,
        };
      }),
    };
  }

  function bindBookToWorld(bookId, worldId = Catalog.WORLD_ID) {
    ensureSeeded();
    const worldDef = Catalog.WORLDS.find(w => w.id === worldId);
    if (!worldDef) throw new Error('目标世界不存在');
    if (worldDef.status !== 'available') throw new Error(`「${worldDef.name}」正在筹备中，敬请期待！`);
    const book = db.prepare('SELECT id, name FROM wordbooks WHERE id = ?').get(bookId);
    if (!book) throw new Error('词书不存在');
    const egg = Catalog.BOOK_EASTER_EGGS[book.name] || {
      note: `「${book.name}」已挂入《山河补墨》，系统将按全书词量自动匹配专属关数与书世界成就。`,
      catLine: `带着「${book.name}」来补墨？行，本喵按你的词量排好关数，一页页陪你走完！`,
    };
    db.prepare(`INSERT OR REPLACE INTO world_books (world_id, book_id, is_default, easter_egg_json)
      VALUES (?, ?, 1, ?)`).run(worldId, book.id, JSON.stringify(egg));
    return { ok: true, worldId, bookId: book.id };
  }

  function getTotalCorrectAnswers() {
    const row = db.prepare(`
      SELECT COUNT(*) AS n FROM review_log
      WHERE correct = 1 AND (outcome IS NULL OR outcome IN ('first_correct', 'retry_correct'))
    `).get();
    return row ? row.n : 0;
  }

  function getDrawQuota(worldId = Catalog.WORLD_ID) {
    ensureSeeded();
    const today = localDay();
    const totalCorrect = getTotalCorrectAnswers();
    const totalEarned = Math.floor(totalCorrect / Catalog.DRAW_RULES.wordsPerDraw);
    const totalUsed = db.prepare('SELECT COUNT(*) AS n FROM world_card_draws').get().n;
    const todayUsed = db.prepare('SELECT COUNT(*) AS n FROM world_card_draws WHERE day = ?').get(today).n;
    const dailyCap = Catalog.DRAW_RULES.dailyCap;
    const dailyRemaining = Math.max(0, dailyCap - todayUsed);
    const ticketBalance = Math.max(0, totalEarned - totalUsed);
    const availableDraws = Math.min(ticketBalance, dailyRemaining);
    const wordsToNext = Catalog.DRAW_RULES.wordsPerDraw - (totalCorrect % Catalog.DRAW_RULES.wordsPerDraw);
    const pity = db.prepare('SELECT since_sr, since_ur, total_draws FROM world_pity_state WHERE world_id = ?').get(worldId)
      || { since_sr: 0, since_ur: 0, total_draws: 0 };

    return {
      wordsPerDraw: Catalog.DRAW_RULES.wordsPerDraw,
      totalCorrect,
      totalEarned,
      totalUsed,
      ticketBalance,
      availableDraws,
      wordsToNext: wordsToNext === Catalog.DRAW_RULES.wordsPerDraw ? Catalog.DRAW_RULES.wordsPerDraw : wordsToNext,
      progressInCurrentTen: totalCorrect % Catalog.DRAW_RULES.wordsPerDraw,
      todayUsed,
      dailyCap,
      dailyRemaining,
      pity: {
        sinceSr: pity.since_sr,
        sinceUr: pity.since_ur,
        srPityRemaining: Math.max(1, Catalog.DRAW_RULES.pitySrAt - pity.since_sr),
        urPityRemaining: Math.max(1, Catalog.DRAW_RULES.pityUrAt - pity.since_ur),
        totalDraws: pity.total_draws,
      },
    };
  }

  function rollRarity(sinceSr, sinceUr, rand = Math.random) {
    const { weights, pitySrAt, pityUrAt } = Catalog.DRAW_RULES;
    if (sinceUr + 1 >= pityUrAt) return 'UR';
    if (sinceSr + 1 >= pitySrAt) {
      const srUrTotal = weights.SR + weights.UR;
      return rand() * srUrTotal < weights.UR ? 'UR' : 'SR';
    }
    const total = weights.N + weights.R + weights.SR + weights.UR;
    let r = rand() * total;
    for (const tier of ['UR', 'SR', 'R', 'N']) {
      if (r < weights[tier]) return tier;
      r -= weights[tier];
    }
    return 'N';
  }

  function getCardsState(worldId = Catalog.WORLD_ID) {
    ensureSeeded();
    const ownedRows = db.prepare('SELECT card_slug, count, first_earned_at, last_earned_at FROM world_card_collection WHERE world_id = ?').all(worldId);
    const ownedMap = new Map(ownedRows.map(r => [r.card_slug, r]));

    const cards = Catalog.CARDS.map(card => {
      const rec = ownedMap.get(card.slug);
      const count = rec ? rec.count : 0;
      const unlockedLayers = Catalog.unlockedLayersCount(count);
      return {
        ...card,
        worldId,
        owned: count > 0,
        count,
        firstEarnedAt: rec?.first_earned_at || null,
        lastEarnedAt: rec?.last_earned_at || null,
        unlockedLayers,
        totalLayers: (card.detail_layers || []).length,
        visibleLayers: (card.detail_layers || []).slice(0, unlockedLayers),
        nextLayerAt: count < 2 ? 2 : count < 3 ? 3 : count < 5 ? 5 : null,
      };
    });

    const wuyueOwned = Catalog.WUYUE_SLUGS.filter(slug => ownedMap.has(slug)).length;
    const catSlugs = Catalog.CARDS.filter(c => c.series === 'cat-chronicle').map(c => c.slug);
    const catOwned = catSlugs.filter(slug => ownedMap.has(slug)).length;

    const rarityCounts = { UR: 0, SR: 0, R: 0, N: 0 };
    const rarityTotals = { UR: 0, SR: 0, R: 0, N: 0 };
    for (const c of cards) {
      rarityTotals[c.rarity]++;
      if (c.owned) rarityCounts[c.rarity]++;
    }

    return {
      world: Catalog.WORLD,
      cards,
      uniqueOwned: ownedMap.size,
      totalCards: cards.length,
      rarityCounts,
      rarityTotals,
      series: [
        { id: 'wuyue', name: '五岳山河系列', owned: wuyueOwned, total: Catalog.WUYUE_SLUGS.length },
        { id: 'cat-chronicle', name: '宣纸猫影系列', owned: catOwned, total: catSlugs.length },
      ],
      quota: getDrawQuota(worldId),
      rules: Catalog.DRAW_RULES,
    };
  }

  function incCounter(key, delta = 1) {
    if (!key || !Number.isFinite(delta) || delta === 0) return 0;
    db.prepare(`INSERT INTO user_stat_counters (key, value, updated_at)
      VALUES (?, ?, datetime('now', 'localtime'))
      ON CONFLICT(key) DO UPDATE SET
        value = value + excluded.value,
        updated_at = datetime('now', 'localtime')`).run(String(key), Math.trunc(delta));
    const row = db.prepare('SELECT value FROM user_stat_counters WHERE key = ?').get(String(key));
    return Number(row?.value) || 0;
  }

  function getCountersMap() {
    const rows = db.prepare('SELECT key, value FROM user_stat_counters').all();
    const map = {};
    for (const r of rows) map[r.key] = Number(r.value) || 0;
    return map;
  }

  function computeMaxStreakDays() {
    const rows = db.prepare(`SELECT DISTINCT date(ts) AS d FROM review_log WHERE ts IS NOT NULL ORDER BY d ASC`).all();
    let best = 0;
    let cur = 0;
    let prevMs = null;
    for (const r of rows) {
      if (!r.d) continue;
      const ms = Date.parse(`${r.d}T00:00:00Z`);
      if (!Number.isFinite(ms)) continue;
      if (prevMs !== null && Math.round((ms - prevMs) / 86400000) === 1) {
        cur += 1;
      } else {
        cur = 1;
      }
      if (cur > best) best = cur;
      prevMs = ms;
    }
    return best;
  }

  function evaluateAchievements({ triggerHour = null } = {}) {
    ensureSeeded();
    const existing = new Set(db.prepare('SELECT achievement_id FROM user_achievements').all().map(r => r.achievement_id));
    const counters = getCountersMap();
    const totalCorrect = getTotalCorrectAnswers();
    const legacyStageRows = db.prepare('SELECT * FROM world_stage_progress WHERE world_id = ?').all(Catalog.WORLD_ID);
    const bookStageRows = db.prepare('SELECT * FROM world_book_stage_progress WHERE world_id = ?').all(Catalog.WORLD_ID);
    const allStageRows = [...legacyStageRows, ...bookStageRows];

    const clearedSet = new Set(allStageRows.map(r => r.stage_no));
    const flawlessStageKeys = new Set(
      allStageRows
        .filter(r => r.wrong_count === 0 && r.total_answered > 0)
        .map(r => `${r.book_id || 0}:${r.stage_no}`)
    );
    const hasFlawless = flawlessStageKeys.size > 0;
    const hasPerseverance = allStageRows.some(r => r.wrong_count > 0 && r.total_answered > 0);
    const hasRoughStage = allStageRows.some(r => r.wrong_count >= 4 && r.total_answered > 0);

    // Per-book cleared stage counts in World 1
    const bookClearedMap = new Map();
    for (const r of bookStageRows) {
      if (!bookClearedMap.has(r.book_id)) bookClearedMap.set(r.book_id, new Set());
      bookClearedMap.get(r.book_id).add(r.stage_no);
    }

    const collection = db.prepare('SELECT card_slug, count FROM world_card_collection WHERE world_id = ?').all(Catalog.WORLD_ID);
    const ownedMap = new Map(collection.map(r => [r.card_slug, r.count]));
    const bySlug = new Map(Catalog.CARDS.map(c => [c.slug, c]));
    let hasR = false, hasSR = false, hasUR = false, hasDeep = false, maxCardCount = 0;
    for (const [slug, count] of ownedMap.entries()) {
      const card = bySlug.get(slug);
      if (card?.rarity === 'R') hasR = true;
      if (card?.rarity === 'SR') hasSR = true;
      if (card?.rarity === 'UR') hasUR = true;
      if (count >= 2) hasDeep = true;
      if (count > maxCardCount) maxCardCount = count;
    }
    const wuyueCount = Catalog.WUYUE_SLUGS.filter(s => ownedMap.has(s)).length;
    const catSeriesSlugs = Catalog.CARDS.filter(c => c.series === 'cat-chronicle').map(c => c.slug);
    const catSeriesCount = catSeriesSlugs.filter(s => ownedMap.has(s)).length;

    const totalDraws = Number(db.prepare('SELECT COUNT(*) AS n FROM world_card_draws WHERE world_id = ?').get(Catalog.WORLD_ID)?.n) || 0;
    const dupDraws = Number(db.prepare('SELECT COUNT(*) AS n FROM world_card_draws WHERE world_id = ? AND is_duplicate = 1').get(Catalog.WORLD_ID)?.n) || 0;
    const hasSrPity = Number(db.prepare('SELECT COUNT(*) AS n FROM world_card_draws WHERE world_id = ? AND pity_sr_before >= 9').get(Catalog.WORLD_ID)?.n) > 0;
    const hasUrPity = Number(db.prepare('SELECT COUNT(*) AS n FROM world_card_draws WHERE world_id = ? AND pity_ur_before >= 34').get(Catalog.WORLD_ID)?.n) > 0;
    const hasLuckyUr = Number(db.prepare("SELECT COUNT(*) AS n FROM world_card_draws WHERE world_id = ? AND rarity = 'UR' AND pity_ur_before < 10").get(Catalog.WORLD_ID)?.n) > 0;
    const maxDayDrawsRow = db.prepare('SELECT COALESCE(MAX(c), 0) AS m FROM (SELECT COUNT(*) AS c FROM world_card_draws WHERE world_id = ? GROUP BY day)').get(Catalog.WORLD_ID);
    const maxDayDraws = Number(maxDayDrawsRow?.m) || 0;
    const midnightEvent = triggerHour !== null && triggerHour >= 0 && triggerHour < 5;
    const earlyBirdReviewCount = Number(db.prepare("SELECT COUNT(*) AS n FROM review_log WHERE CAST(strftime('%H', ts) AS INTEGER) BETWEEN 5 AND 7").get()?.n) || 0;
    const earlyBirdEvent = (triggerHour !== null && triggerHour >= 5 && triggerHour < 8) || earlyBirdReviewCount > 0;

    // 长期成长与打卡统计
    const masteredWords = Number(db.prepare('SELECT COUNT(*) AS n FROM progress WHERE streak >= 3').get()?.n) || 0;
    const redeemedNemesis = Number(db.prepare('SELECT COUNT(*) AS n FROM progress WHERE wrong >= 3 AND streak >= 3').get()?.n) || 0;
    const maxStreakDays = computeMaxStreakDays();
    const maxDailyReviews = Number(db.prepare('SELECT COALESCE(MAX(c), 0) AS m FROM (SELECT COUNT(*) AS c FROM review_log GROUP BY date(ts))').get()?.m) || 0;
    const maxWeekendDayReviews = Number(db.prepare("SELECT COALESCE(MAX(c), 0) AS m FROM (SELECT COUNT(*) AS c FROM review_log WHERE strftime('%w', ts) IN ('0','6') GROUP BY date(ts))").get()?.m) || 0;

    // 负向成就（摸鱼反面榜）实时统计
    const lastStudyRow = db.prepare(`
      SELECT MAX(d) AS last_day FROM (
        SELECT date(ts) AS d FROM review_log
        UNION ALL
        SELECT date(last_review) AS d FROM progress WHERE last_review IS NOT NULL
      )
    `).get();
    let daysSinceLastStudy = 0;
    if (lastStudyRow?.last_day) {
      const lastDate = new Date(`${lastStudyRow.last_day}T00:00:00`);
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      if (!Number.isNaN(lastDate.getTime())) {
        daysSinceLastStudy = Math.max(0, Math.floor((todayStart.getTime() - lastDate.getTime()) / 86400000));
      }
    }
    const overdueRow = db.prepare(`
      SELECT MAX(CAST(julianday(date('now','localtime')) - julianday(date(target_date)) AS INTEGER)) AS max_overdue
      FROM wordbooks
      WHERE plan_active = 1 AND target_date IS NOT NULL AND date(target_date) < date('now','localtime')
    `).get();
    const maxOverdueDays = Math.max(0, Number(overdueRow?.max_overdue) || 0);
    const progressCount = Number(db.prepare('SELECT COUNT(*) AS n FROM progress').get()?.n) || 0;
    const duePending = Number(db.prepare(`
      SELECT COUNT(*) AS n FROM progress
      WHERE next_due IS NOT NULL AND datetime(next_due) <= datetime('now','localtime')
    `).get()?.n) || 0;
    const todayReviewed = Number(db.prepare(`
      SELECT COUNT(*) AS n FROM review_log
      WHERE date(ts) = date('now','localtime')
    `).get()?.n) || 0;
    const hasUnfinishedTask = progressCount > 0 && duePending > 0 && (todayReviewed === 0 || duePending >= 5);
    const logTotals = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END), 0) AS ok_cnt,
        COALESCE(SUM(CASE WHEN correct = 0 THEN 1 ELSE 0 END), 0) AS err_cnt
      FROM review_log
    `).get();
    const progWrong = Number(db.prepare('SELECT COALESCE(SUM(wrong), 0) AS w FROM progress').get()?.w) || 0;
    const totalWrong = Math.max(Number(logTotals?.err_cnt) || 0, progWrong);
    const totalAttempted = (Number(logTotals?.ok_cnt) || 0) + (Number(logTotals?.err_cnt) || 0);
    const accuracyPct = totalAttempted > 0 ? Math.round(((Number(logTotals?.ok_cnt) || 0) / totalAttempted) * 100) : 100;
    const isTeflonBrain = totalAttempted >= 10 && accuracyPct < 65;
    const isBlindClicker = totalAttempted >= 30 && accuracyPct < 45;
    const isAccuracySniper = totalAttempted >= 50 && accuracyPct >= 90;
    const availableDraws = Math.max(0, Math.floor(totalCorrect / Catalog.DRAW_RULES.wordsPerDraw) - totalDraws);

    const oneWordDayCount = Number(db.prepare(`
      SELECT COUNT(*) AS n FROM (
        SELECT date(ts) AS d, COUNT(*) AS c
        FROM review_log
        WHERE ts IS NOT NULL AND date(ts) < date('now','localtime')
        GROUP BY d
        HAVING c BETWEEN 1 AND 2
      )
    `).get()?.n) || 0;
    const weekdayStudyDays = Number(db.prepare("SELECT COUNT(DISTINCT date(ts)) AS n FROM review_log WHERE ts IS NOT NULL AND strftime('%w', ts) NOT IN ('0','6')").get()?.n) || 0;
    const weekendReviewTotal = Number(db.prepare("SELECT COUNT(*) AS n FROM review_log WHERE ts IS NOT NULL AND strftime('%w', ts) IN ('0','6')").get()?.n) || 0;
    const isWeekendGhost = weekdayStudyDays >= 3 && weekendReviewTotal === 0;
    const untouchedBooks = Number(db.prepare(`
      SELECT COUNT(*) AS n FROM wordbooks b
      WHERE NOT EXISTS (SELECT 1 FROM book_history h WHERE h.book_id = b.id)
        AND NOT EXISTS (SELECT 1 FROM words w JOIN progress p ON p.word_id = w.id WHERE w.book_id = b.id)
    `).get()?.n) || 0;
    const firstReviewRow = db.prepare('SELECT correct FROM review_log ORDER BY id ASC LIMIT 1').get();
    const isFirstMissCurse = Boolean(firstReviewRow && Number(firstReviewRow.correct) === 0);
    const maxProgWrong = Number(db.prepare('SELECT COALESCE(MAX(wrong), 0) AS m FROM progress').get()?.m) || 0;
    const maxLogWrong = Number(db.prepare('SELECT COALESCE(MAX(c), 0) AS m FROM (SELECT COUNT(*) AS c FROM review_log WHERE correct = 0 GROUP BY word_id)').get()?.m) || 0;
    const maxWordWrong = Math.max(maxProgWrong, maxLogWrong);
    const relapseWords = Number(db.prepare('SELECT COUNT(*) AS n FROM progress WHERE correct >= 2 AND wrong >= 2').get()?.n) || 0;
    const nightWrongCount = Number(db.prepare("SELECT COUNT(*) AS n FROM review_log WHERE correct = 0 AND CAST(strftime('%H', ts) AS INTEGER) BETWEEN 0 AND 4").get()?.n) || 0;

    const timeouts = counters.world1_timeouts || 0;
    const demotedWords = counters.world1_demoted_words || 0;
    const inkZeroCount = counters.world1_ink_zero || 0;
    const barelyClears = counters.world1_barely_clear || 0;
    const fullInkFlawless = counters.world1_full_ink_flawless || 0;

    const checks = {
      // 正向：学习成长与坚持
      learn_first_word:      { ok: totalCorrect >= 1, progress: Math.min(1, totalCorrect) },
      learn_10_words:        { ok: totalCorrect >= 10, progress: Math.min(10, totalCorrect) },
      learn_100_words:       { ok: totalCorrect >= 100, progress: Math.min(100, totalCorrect) },
      learn_500_words:       { ok: totalCorrect >= 500, progress: Math.min(500, totalCorrect) },
      learn_1000_words:      { ok: totalCorrect >= 1000, progress: Math.min(1000, totalCorrect) },
      learn_3000_words:      { ok: totalCorrect >= 3000, progress: Math.min(3000, totalCorrect) },
      master_10_words:       { ok: masteredWords >= 10, progress: Math.min(10, masteredWords) },
      master_100_words:      { ok: masteredWords >= 100, progress: Math.min(100, masteredWords) },
      master_500_words:      { ok: masteredWords >= 500, progress: Math.min(500, masteredWords) },
      streak_3d:             { ok: maxStreakDays >= 3, progress: Math.min(3, maxStreakDays) },
      streak_7d:             { ok: maxStreakDays >= 7, progress: Math.min(7, maxStreakDays) },
      streak_30d:            { ok: maxStreakDays >= 30, progress: Math.min(30, maxStreakDays) },
      daily_50_words:        { ok: maxDailyReviews >= 50, progress: Math.min(50, maxDailyReviews) },
      daily_150_words:       { ok: maxDailyReviews >= 150, progress: Math.min(150, maxDailyReviews) },
      accuracy_sniper:       { ok: isAccuracySniper, progress: accuracyPct >= 90 ? Math.min(50, totalAttempted) : 0 },
      weekend_warrior:       { ok: maxWeekendDayReviews >= 20, progress: Math.min(20, maxWeekendDayReviews) },
      redeem_nemesis:        { ok: redeemedNemesis >= 1, progress: Math.min(1, redeemedNemesis) },
      stage_flawless:        { ok: hasFlawless, progress: hasFlawless ? 1 : 0 },
      stage_flawless_5:      { ok: flawlessStageKeys.size >= 5, progress: Math.min(5, flawlessStageKeys.size) },
      stage_full_ink:        { ok: fullInkFlawless >= 1, progress: Math.min(1, fullInkFlawless) },
      stage_perseverance:    { ok: hasPerseverance, progress: hasPerseverance ? 1 : 0 },
      // 正向：第一世界收集与探索
      card_first_draw:       { ok: totalDraws >= 1, progress: Math.min(1, totalDraws) },
      card_first_r:          { ok: hasR, progress: hasR ? 1 : 0 },
      card_first_sr:         { ok: hasSR, progress: hasSR ? 1 : 0 },
      card_first_ur:         { ok: hasUR, progress: hasUR ? 1 : 0 },
      card_deep_layer:       { ok: hasDeep, progress: hasDeep ? 1 : 0 },
      card_max_layer:        { ok: maxCardCount >= 5, progress: Math.min(5, maxCardCount) },
      card_draws_20:         { ok: totalDraws >= 20, progress: Math.min(20, totalDraws) },
      card_cat_series:       { ok: catSeriesCount >= catSeriesSlugs.length && catSeriesSlugs.length > 0, progress: catSeriesCount },
      card_wuyue_set:        { ok: wuyueCount >= 5, progress: wuyueCount },
      card_world1_all:       { ok: ownedMap.size >= Catalog.CARDS.length, progress: ownedMap.size },
      world1_stage_1:        { ok: clearedSet.has(1), progress: clearedSet.has(1) ? 1 : 0 },
      world1_stage_7:        { ok: clearedSet.size >= 7 || clearedSet.has(7), progress: Math.min(7, clearedSet.size) },
      world1_stage_14:       { ok: clearedSet.size >= 14, progress: Math.min(14, clearedSet.size) },
      // 正向隐藏彩蛋
      hidden_cat_treats:     { ok: maxDayDraws >= 3, progress: Math.min(3, maxDayDraws) },
      hidden_midnight:       { ok: existing.has('hidden_midnight') || midnightEvent, progress: (existing.has('hidden_midnight') || midnightEvent) ? 1 : 0 },
      early_bird:            { ok: existing.has('early_bird') || earlyBirdEvent, progress: (existing.has('early_bird') || earlyBirdEvent) ? 1 : 0 },
      pos_lucky_ur:          { ok: hasLuckyUr, progress: hasLuckyUr ? 1 : 0 },
      // 反向 / 摸鱼欠欠成就
      neg_idle_3d:           { ok: daysSinceLastStudy >= 3, progress: Math.min(3, daysSinceLastStudy) },
      neg_idle_7d:           { ok: daysSinceLastStudy >= 7, progress: Math.min(7, daysSinceLastStudy) },
      neg_idle_14d:          { ok: daysSinceLastStudy >= 14, progress: Math.min(14, daysSinceLastStudy) },
      neg_idle_30d:          { ok: daysSinceLastStudy >= 30, progress: Math.min(30, daysSinceLastStudy) },
      neg_unfinished_task:   { ok: hasUnfinishedTask, progress: hasUnfinishedTask ? 1 : 0 },
      neg_plan_overdue_1d:   { ok: maxOverdueDays >= 1, progress: Math.min(1, maxOverdueDays) },
      neg_plan_overdue_7d:   { ok: maxOverdueDays >= 7, progress: Math.min(7, maxOverdueDays) },
      neg_due_avalanche:     { ok: duePending >= 50, progress: Math.min(50, duePending) },
      neg_due_tsunami:       { ok: duePending >= 200, progress: Math.min(200, duePending) },
      neg_one_word_and_run:  { ok: oneWordDayCount >= 1, progress: Math.min(1, oneWordDayCount) },
      neg_weekend_ghost:     { ok: isWeekendGhost, progress: weekendReviewTotal === 0 ? Math.min(3, weekdayStudyDays) : 0 },
      neg_book_hoarder:      { ok: untouchedBooks >= 3, progress: Math.min(3, untouchedBooks) },
      neg_mistake_collector: { ok: totalWrong >= 10, progress: Math.min(10, totalWrong) },
      neg_mistake_50:        { ok: totalWrong >= 50, progress: Math.min(50, totalWrong) },
      neg_mistake_200:       { ok: totalWrong >= 200, progress: Math.min(200, totalWrong) },
      neg_teflon_brain:      { ok: isTeflonBrain, progress: isTeflonBrain ? 1 : 0 },
      neg_blind_clicker:     { ok: isBlindClicker, progress: isBlindClicker ? 1 : 0 },
      neg_first_miss_curse:  { ok: isFirstMissCurse, progress: isFirstMissCurse ? 1 : 0 },
      neg_nemesis_3:         { ok: maxWordWrong >= 3, progress: Math.min(3, maxWordWrong) },
      neg_nemesis_7:         { ok: maxWordWrong >= 7, progress: Math.min(7, maxWordWrong) },
      neg_nemesis_15:        { ok: maxWordWrong >= 15, progress: Math.min(15, maxWordWrong) },
      neg_familiar_relapse:  { ok: relapseWords >= 5, progress: Math.min(5, relapseWords) },
      neg_night_blunder:     { ok: nightWrongCount >= 3, progress: Math.min(3, nightWrongCount) },
      neg_timeout_first:     { ok: timeouts >= 1, progress: Math.min(1, timeouts) },
      neg_timeout_5:         { ok: timeouts >= 5, progress: Math.min(5, timeouts) },
      neg_timeout_15:        { ok: timeouts >= 15, progress: Math.min(15, timeouts) },
      neg_demoted_first:     { ok: demotedWords >= 1, progress: Math.min(1, demotedWords) },
      neg_demoted_5:         { ok: demotedWords >= 5, progress: Math.min(5, demotedWords) },
      neg_ink_zero:          { ok: inkZeroCount >= 1, progress: Math.min(1, inkZeroCount) },
      neg_ink_zero_3:        { ok: inkZeroCount >= 3, progress: Math.min(3, inkZeroCount) },
      neg_stage_barely:      { ok: barelyClears >= 1, progress: Math.min(1, barelyClears) },
      neg_stage_rough:       { ok: hasRoughStage, progress: hasRoughStage ? 1 : 0 },
      neg_hoard_draws:       { ok: availableDraws >= 3, progress: Math.min(3, availableDraws) },
      neg_hoard_draws_10:    { ok: availableDraws >= 10, progress: Math.min(10, availableDraws) },
      neg_non_chief:         { ok: hasSrPity, progress: hasSrPity ? 1 : 0 },
      neg_dup_curse:         { ok: dupDraws >= 5, progress: Math.min(5, dupDraws) },
      neg_ur_pity:           { ok: hasUrPity, progress: hasUrPity ? 1 : 0 },
    };

    // Dynamic Book × World achievements for all active wordbooks
    const activeBooks = listBooksForWorld(Catalog.WORLD_ID);
    const dynamicDefs = [];
    for (const book of activeBooks) {
      const defs = Catalog.bookWorldAchievements(book, Catalog.WORLD_ID);
      const bookSet = bookClearedMap.get(book.id) || new Set();
      const clearedCount = bookSet.size;
      for (const def of defs) {
        dynamicDefs.push(def);
        const progress = Math.min(def.target, clearedCount);
        checks[def.id] = { ok: clearedCount >= def.target, progress };
      }
    }

    const allDefs = [...Catalog.ACHIEVEMENTS, ...dynamicDefs];
    const newlyUnlocked = [];
    const insertAch = db.prepare('INSERT OR IGNORE INTO user_achievements (achievement_id, world_id, progress_value) VALUES (?, ?, ?)');
    for (const def of allDefs) {
      const state = checks[def.id];
      if (state?.ok && !existing.has(def.id)) {
        insertAch.run(def.id, def.worldId || (def.scope === 'global' ? 'global' : Catalog.WORLD_ID), state.progress);
        existing.add(def.id);
        newlyUnlocked.push({
          ...def,
          rarityTier: Catalog.rarityTierFromRate(def.estRate),
          globalUnlockRate: null,
        });
      }
    }

    return { newlyUnlocked, checks, allDefs };
  }

  function getAchievementsState() {
    ensureSeeded();
    const { checks, allDefs } = evaluateAchievements();
    const rows = db.prepare('SELECT achievement_id, unlocked_at, progress_value FROM user_achievements').all();
    const unlockedMap = new Map(rows.map(r => [r.achievement_id, r]));

    const items = allDefs.map(def => {
      const rec = unlockedMap.get(def.id);
      const unlocked = Boolean(rec);
      const progress = checks[def.id]?.progress ?? (unlocked ? def.target : 0);
      return {
        id: def.id,
        scope: def.scope || 'world1',
        worldId: def.worldId || (def.scope === 'global' ? 'global' : Catalog.WORLD_ID),
        bookId: def.bookId || null,
        bookName: def.bookName || null,
        category: def.category,
        negative: Boolean(def.negative),
        roastTag: def.roastTag || null,
        name: def.hidden && !unlocked ? '？？？' : def.name,
        desc: def.hidden && !unlocked ? '隐藏成就 · 达成条件后自动点亮' : def.desc,
        hidden: def.hidden,
        unlocked,
        unlockedAt: rec?.unlocked_at || null,
        progress,
        target: def.target,
        estRate: def.estRate,
        globalUnlockRate: null, // Reserved for future online aggregate sync
        rarityTier: Catalog.rarityTierFromRate(def.estRate),
      };
    });

    const negativeItems = items.filter(i => i.negative);
    const positiveItems = items.filter(i => !i.negative);

    return {
      total: items.length,
      unlocked: items.filter(i => i.unlocked).length,
      positiveTotal: positiveItems.length,
      positiveUnlocked: positiveItems.filter(i => i.unlocked).length,
      negativeTotal: negativeItems.length,
      negativeUnlocked: negativeItems.filter(i => i.unlocked).length,
      worlds: Catalog.WORLDS,
      items,
    };
  }

  function drawCard(worldId = Catalog.WORLD_ID, { simulate = false, rand = Math.random } = {}) {
    ensureSeeded();
    if (simulate) {
      const rarity = rollRarity(0, 0, rand);
      const pool = Catalog.CARDS.filter(c => c.rarity === rarity);
      const picked = pool[Math.floor(rand() * pool.length)] || Catalog.CARDS[0];
      return {
        ok: true,
        simulated: true,
        card: { ...picked, owned: true, count: 1, unlockedLayers: 0, visibleLayers: [] },
        rarity,
        isDuplicate: false,
        layerUnlocked: false,
        newlyUnlockedAchievements: [],
      };
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      const quota = getDrawQuota(worldId);
      if (quota.dailyRemaining <= 0) {
        db.exec('ROLLBACK');
        return { ok: false, status: 429, error: `今日抽卡已达 ${quota.dailyCap} 张保护上限，明天继续！` };
      }
      if (quota.availableDraws <= 0) {
        db.exec('ROLLBACK');
        return { ok: false, status: 400, error: `还差 ${quota.wordsToNext} 次正确作答即可获得下一次抽卡机会（每 10 词一抽）` };
      }

      const pity = db.prepare('SELECT since_sr, since_ur, total_draws FROM world_pity_state WHERE world_id = ?').get(worldId);
      const rarity = rollRarity(pity.since_sr, pity.since_ur, rand);
      const pool = Catalog.CARDS.filter(c => c.rarity === rarity);
      const picked = pool[Math.floor(rand() * pool.length)] || Catalog.CARDS[0];

      const prev = db.prepare('SELECT count FROM world_card_collection WHERE world_id = ? AND card_slug = ?').get(worldId, picked.slug);
      const prevCount = prev ? prev.count : 0;
      const newCount = prevCount + 1;
      const prevLayers = Catalog.unlockedLayersCount(prevCount);
      const newLayers = Catalog.unlockedLayersCount(newCount);

      if (prev) {
        db.prepare(`UPDATE world_card_collection SET count = ?, last_earned_at = datetime('now','localtime')
          WHERE world_id = ? AND card_slug = ?`).run(newCount, worldId, picked.slug);
      } else {
        db.prepare(`INSERT INTO world_card_collection (world_id, card_slug, count) VALUES (?, ?, 1)`)
          .run(worldId, picked.slug);
      }

      const nextSinceSr = (rarity === 'SR' || rarity === 'UR') ? 0 : pity.since_sr + 1;
      const nextSinceUr = rarity === 'UR' ? 0 : pity.since_ur + 1;
      db.prepare(`UPDATE world_pity_state SET since_sr = ?, since_ur = ?, total_draws = total_draws + 1 WHERE world_id = ?`)
        .run(nextSinceSr, nextSinceUr, worldId);

      db.prepare(`INSERT INTO world_card_draws (world_id, day, card_slug, rarity, is_duplicate, new_count, pity_sr_before, pity_ur_before)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
        worldId, localDay(), picked.slug, rarity, prevCount > 0 ? 1 : 0, newCount, pity.since_sr, pity.since_ur
      );

      const { newlyUnlocked } = evaluateAchievements({ triggerHour: localHour() });
      db.exec('COMMIT');

      return {
        ok: true,
        simulated: false,
        card: {
          ...picked,
          worldId,
          owned: true,
          count: newCount,
          unlockedLayers: newLayers,
          totalLayers: (picked.detail_layers || []).length,
          visibleLayers: (picked.detail_layers || []).slice(0, newLayers),
        },
        rarity,
        isDuplicate: prevCount > 0,
        newCount,
        layerUnlocked: newLayers > prevLayers,
        newlyUnlockedLayerText: newLayers > prevLayers ? (picked.detail_layers || [])[newLayers - 1] : null,
        pityTriggered: pity.since_ur + 1 >= Catalog.DRAW_RULES.pityUrAt
          ? 'UR'
          : (pity.since_sr + 1 >= Catalog.DRAW_RULES.pitySrAt ? 'SR+' : null),
        quota: getDrawQuota(worldId),
        newlyUnlockedAchievements: newlyUnlocked,
      };
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch {}
      throw err;
    }
  }

  function getWorldState(worldId = Catalog.WORLD_ID, preferredBookId = null) {
    ensureSeeded();
    const books = listBooksForWorld(worldId);
    const activeBook = books.find(b => b.id === Number(preferredBookId))
      || books.find(b => b.learnedWords > 0)
      || books[0]
      || null;

    const adaptedStages = Catalog.buildAdaptedStagesForBook(activeBook);
    let rows = activeBook
      ? db.prepare('SELECT * FROM world_book_stage_progress WHERE world_id = ? AND book_id = ? ORDER BY stage_no ASC').all(worldId, activeBook.id)
      : [];
    // Backward compatibility: if no per-book rows yet and legacy table has untagged rows
    if (!rows.length && !activeBook) {
      rows = db.prepare('SELECT * FROM world_stage_progress WHERE world_id = ? ORDER BY stage_no ASC').all(worldId);
    }

    const progressMap = new Map(rows.map(r => [r.stage_no, r]));
    let highestCleared = 0;
    for (const r of rows) {
      if (r.stage_no <= adaptedStages.length && r.stage_no > highestCleared) {
        highestCleared = r.stage_no;
      }
    }
    const nextStage = Math.min(adaptedStages.length, highestCleared + 1);

    const stages = adaptedStages.map(s => {
      const rec = progressMap.get(s.id);
      const status = rec ? 'cleared' : (s.id === nextStage ? 'current' : 'locked');
      return {
        ...s,
        status,
        roundsDone: rec ? rec.rounds_done : 0,
        totalAnswered: rec ? rec.total_answered : 0,
        firstCorrect: rec ? rec.first_correct : 0,
        wrongCount: rec ? rec.wrong_count : 0,
        commentTier: rec?.comment_tier || null,
        commentText: rec?.comment_text || '',
        clearedAt: rec?.cleared_at || null,
      };
    });

    // Build chapter groups (1 chapter for 6/10/14 stages; 2 chapters for 28-stage epic books)
    const chapterCount = activeBook?.plan?.chapterCount || 1;
    const chapters = [];
    const routeLegsByChapter = {};
    for (let ch = 1; ch <= chapterCount; ch++) {
      const chStages = stages.filter(s => (s.chapter || 1) === ch);
      chapters.push({
        id: ch,
        title: chStages[0]?.chapterTitle || (ch === 2 ? '下篇 · 深墨凌云' : '上篇 · 初墨入山'),
        startStage: chStages[0]?.id || 1,
        endStage: chStages[chStages.length - 1]?.id || stages.length,
        clearedCount: chStages.filter(s => s.status === 'cleared').length,
        totalStages: chStages.length,
      });
      routeLegsByChapter[ch] = Catalog.routeLegsForStages(chStages);
    }

    // Book-specific achievements preview
    const unlockedSet = new Set(db.prepare('SELECT achievement_id FROM user_achievements').all().map(r => r.achievement_id));
    const clearedValidCount = stages.filter(s => s.status === 'cleared').length;
    const bookAchievements = activeBook
      ? Catalog.bookWorldAchievements(activeBook, worldId).map(def => ({
          ...def,
          unlocked: unlockedSet.has(def.id),
          progress: Math.min(def.target, clearedValidCount),
          rarityTier: Catalog.rarityTierFromRate(def.estRate),
        }))
      : [];

    return {
      world: Catalog.WORLD,
      worlds: Catalog.WORLDS,
      stages,
      chapters,
      clearedCount: clearedValidCount,
      totalStages: stages.length,
      currentStage: nextStage,
      books,
      activeBook,
      bookAchievements,
      routeLegs: routeLegsByChapter[1] || Catalog.routeLegsForStages(stages),
      routeLegsByChapter,
      viewBox: Catalog.ROUTE_VIEWBOX,
      quota: getDrawQuota(worldId),
    };
  }

  function getStageQuiz(worldId = Catalog.WORLD_ID, stageNo = 1, bookId = null) {
    ensureSeeded();
    const books = listBooksForWorld(worldId);
    const book = books.find(b => b.id === Number(bookId)) || books.find(b => b.learnedWords > 0) || books[0];
    if (!book) throw new Error('请先准备至少一本词书');

    const adaptedStages = Catalog.buildAdaptedStagesForBook(book);
    const stage = adaptedStages.find(s => s.id === Number(stageNo));
    if (!stage) throw new Error('关卡不存在');

    // Pull words strictly from the chosen book: prefer already-studied words first, then supplement from this stage's slice of the book
    const allBookWords = db.prepare(`
      SELECT w.id, w.word, w.headword, w.phonetic, w.pos, w.meaning, w.example,
        CASE WHEN p.word_id IS NOT NULL THEN 1 ELSE 0 END AS studied
      FROM words w
      LEFT JOIN progress p ON p.word_id = w.id
      WHERE w.book_id = ?
      ORDER BY w.id ASC
    `).all(book.id);

    if (!allBookWords.length) throw new Error('这本词书还没有单词');

    // Compute deterministic slice for this stage based on book word count / adaptedStages.length
    const sliceSize = Math.max(stage.words, Math.ceil(allBookWords.length / adaptedStages.length));
    const sliceStart = Math.min(Math.max(0, (stage.id - 1) * sliceSize), Math.max(0, allBookWords.length - stage.words));
    const stageSlice = allBookWords.slice(sliceStart, sliceStart + sliceSize);
    const studiedPool = allBookWords.filter(w => w.studied === 1);

    // Combine: prioritize stageSlice + studied words, shuffle, pick stage.words
    const preferred = studiedPool.length >= stage.words && stage.id === 1
      ? studiedPool
      : [...stageSlice, ...studiedPool.filter(w => !stageSlice.some(s => s.id === w.id))];

    const shuffled = [...preferred];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const selected = shuffled.slice(0, Math.min(stage.words, shuffled.length));

    // Distractor pool for meaning multiple-choice
    const allMeanings = allBookWords.map(w => w.meaning).filter(Boolean);
    const questions = selected.map((w, idx) => {
      const answer = (w.headword || w.word || '').trim();
      const spellable = Domain.isSpellableWord(answer);
      let mode = stage.mode;
      if (mode === 'mixed') mode = idx % 2 === 0 ? 'meaning' : 'spelling';
      if (mode === 'spelling' && !spellable) mode = 'meaning';

      const distractors = new Set([w.meaning]);
      let guard = 0;
      while (distractors.size < 4 && guard++ < 80 && allMeanings.length > distractors.size) {
        const pick = allMeanings[Math.floor(Math.random() * allMeanings.length)];
        if (pick && pick !== w.meaning) distractors.add(pick);
      }
      const choices = [...distractors];
      for (let i = choices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }

      return {
        id: w.id,
        word: w.word,
        answer,
        phonetic: w.phonetic || '',
        pos: w.pos || '',
        meaning: w.meaning,
        example: w.example || '',
        mode,
        choices,
      };
    });

    return {
      world: Catalog.WORLD,
      stage,
      book: { id: book.id, name: book.name, plan: book.plan, easterEgg: book.easterEgg },
      questions,
    };
  }

  function completeStage(worldId = Catalog.WORLD_ID, stageNo = 1, payload = {}) {
    ensureSeeded();
    const books = listBooksForWorld(worldId);
    const book = books.find(b => b.id === Number(payload.bookId)) || books.find(b => b.learnedWords > 0) || books[0] || null;
    const adaptedStages = Catalog.buildAdaptedStagesForBook(book);
    const stage = adaptedStages.find(s => s.id === Number(stageNo));
    if (!stage) throw new Error('关卡不存在');

    const answered = Math.max(1, Math.floor(Number(payload.answered) || stage.words));
    const wrongCount = Math.max(0, Math.floor(Number(payload.wrongCount) || 0));
    const firstCorrect = Math.max(0, Math.min(answered, Math.floor(Number(payload.firstCorrect ?? (answered - wrongCount)))));
    const bookId = book ? book.id : (payload.bookId ? Number(payload.bookId) : null);
    const comment = Catalog.pickCatComment(answered, wrongCount);

    db.exec('BEGIN IMMEDIATE');
    try {
      let isFirstClear = true;
      let roundsDone = 1;

      if (bookId) {
        const existingBook = db.prepare('SELECT rounds_done FROM world_book_stage_progress WHERE world_id = ? AND book_id = ? AND stage_no = ?')
          .get(worldId, bookId, stage.id);
        isFirstClear = !existingBook;
        roundsDone = existingBook ? existingBook.rounds_done + 1 : 1;
        if (existingBook) {
          db.prepare(`UPDATE world_book_stage_progress
            SET rounds_done = rounds_done + 1,
                total_answered = total_answered + ?, first_correct = first_correct + ?,
                wrong_count = ?, comment_tier = ?, comment_text = ?,
                updated_at = datetime('now','localtime')
            WHERE world_id = ? AND book_id = ? AND stage_no = ?`).run(
            answered, firstCorrect, wrongCount, comment.tier, comment.text, worldId, bookId, stage.id
          );
        } else {
          db.prepare(`INSERT INTO world_book_stage_progress
            (world_id, book_id, stage_no, rounds_done, total_answered, first_correct, wrong_count, comment_tier, comment_text)
            VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?)`).run(
            worldId, bookId, stage.id, answered, firstCorrect, wrongCount, comment.tier, comment.text
          );
        }
      }

      // Mirror into legacy world_stage_progress for aggregate backward compatibility
      const existingLegacy = db.prepare('SELECT rounds_done FROM world_stage_progress WHERE world_id = ? AND stage_no = ?')
        .get(worldId, stage.id);
      if (existingLegacy) {
        db.prepare(`UPDATE world_stage_progress
          SET book_id = COALESCE(?, book_id), rounds_done = rounds_done + 1,
              total_answered = total_answered + ?, first_correct = first_correct + ?,
              wrong_count = ?, comment_tier = ?, comment_text = ?,
              updated_at = datetime('now','localtime')
          WHERE world_id = ? AND stage_no = ?`).run(
          bookId, answered, firstCorrect, wrongCount, comment.tier, comment.text, worldId, stage.id
        );
      } else {
        db.prepare(`INSERT INTO world_stage_progress
          (world_id, stage_no, book_id, rounds_done, total_answered, first_correct, wrong_count, comment_tier, comment_text)
          VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?)`).run(
          worldId, stage.id, bookId, answered, firstCorrect, wrongCount, comment.tier, comment.text
        );
      }

      if (payload.inkLeft !== undefined && payload.inkLeft !== null) {
        const inkLeftNum = Number(payload.inkLeft);
        if (Number.isFinite(inkLeftNum) && inkLeftNum <= 20) {
          incCounter('world1_barely_clear', 1);
        }
        if (Number.isFinite(inkLeftNum) && inkLeftNum >= 100 && wrongCount === 0) {
          incCounter('world1_full_ink_flawless', 1);
        }
      }

      const { newlyUnlocked } = evaluateAchievements({ triggerHour: localHour() });
      db.exec('COMMIT');

      return {
        ok: true,
        worldId,
        bookId,
        stageNo: stage.id,
        stageName: stage.name,
        totalStages: adaptedStages.length,
        isFirstClear,
        roundsDone,
        answered,
        firstCorrect,
        wrongCount,
        comment,
        newlyUnlockedAchievements: newlyUnlocked,
        worldState: getWorldState(worldId, bookId),
      };
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch {}
      throw err;
    }
  }

  function demoteWordOnTimeout(wordId, opts = {}) {
    ensureSeeded();
    const id = Number(wordId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error('无效单词 ID');
    const word = db.prepare('SELECT id, word, headword, meaning FROM words WHERE id = ?').get(id);
    if (!word) throw new Error('单词不存在');

    const existing = db.prepare('SELECT word_id FROM progress WHERE word_id = ?').get(id);
    let demoted = false;
    let newlyUnlocked = [];
    db.exec('BEGIN IMMEDIATE');
    try {
      if (existing) {
        db.prepare(`UPDATE progress
          SET review_level = 0,
              streak = 0,
              wrong = COALESCE(wrong, 0) + 1,
              last_review = datetime('now', 'localtime'),
              next_due = datetime('now', 'localtime')
          WHERE word_id = ?`).run(id);
        db.prepare('DELETE FROM recall_cycles WHERE word_id = ?').run(id);
        demoted = true;
      }
      incCounter('world1_timeouts', 1);
      if (demoted) incCounter('world1_demoted_words', 1);
      if (opts && opts.inkAfter !== undefined && opts.inkAfter !== null && Number(opts.inkAfter) <= 0) {
        incCounter('world1_ink_zero', 1);
      }
      ({ newlyUnlocked } = evaluateAchievements({ triggerHour: localHour() }));
      db.exec('COMMIT');
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch {}
      throw err;
    }

    return {
      ok: true,
      wordId: id,
      word: word.headword || word.word,
      demoted,
      familiarityPercent: 0,
      status: demoted ? 'reset_to_unfamiliar' : 'remains_unlearned',
      newlyUnlockedAchievements: newlyUnlocked,
    };
  }

  function recordStageFailure(worldId = Catalog.WORLD_ID, payload = {}) {
    ensureSeeded();
    let newlyUnlocked = [];
    db.exec('BEGIN IMMEDIATE');
    try {
      if (payload.reason === 'ink_zero') {
        incCounter('world1_ink_zero', 1);
      }
      ({ newlyUnlocked } = evaluateAchievements({ triggerHour: localHour() }));
      db.exec('COMMIT');
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch {}
      throw err;
    }
    return { ok: true, worldId, newlyUnlockedAchievements: newlyUnlocked };
  }

  return {
    ensureSeeded,
    listWorlds,
    listBooksForWorld,
    bindBookToWorld,
    getDrawQuota,
    rollRarity,
    getCardsState,
    drawCard,
    getWorldState,
    getStageQuiz,
    completeStage,
    demoteWordOnTimeout,
    recordStageFailure,
    getAchievementsState,
    evaluateAchievements,
  };
}

module.exports = { createWorldSystem };
