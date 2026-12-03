'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Domain = require('../shared/domain');

test('familiarity curve tracks Ebbinghaus levels, in-round steps, mistake drag, and overdue decay', () => {
  const now = new Date(2026, 11, 3, 12, 0, 0);

  // Brand new unlearned word -> 0%
  assert.deepEqual(Domain.calculateFamiliarity(null, {}, now), {
    percent: 0, level: 0, tier: 'low', label: '陌生',
  });

  // Passed Phase 1 Learn -> 15%
  assert.equal(
    Domain.calculateFamiliarity({ review_level: 0, first_studied: '2026-12-03 10:00:00', correct: 0, wrong: 0 }, {}, now).percent,
    15,
  );

  // Passed meaning in-round before spelling -> 25%
  assert.equal(
    Domain.calculateFamiliarity({
      review_level: 0, first_studied: '2026-12-03 10:00:00', correct: 1, wrong: 0,
      recall_cycle: { complete: false, meaning: { streak: 1, errors: 0 }, spelling: { streak: 0, errors: 0 } },
    }, {}, now).percent,
    25,
  );

  // Familiar skip (+7 days, 0 reviews) -> 75%
  assert.equal(
    Domain.calculateFamiliarity({
      review_level: 0, first_studied: '2026-12-03 10:00:00', next_due: '2026-12-10 10:00:00', correct: 0, wrong: 0,
    }, {}, now).percent,
    75,
  );

  // Clean 6-stage Ebbinghaus progression
  const expectedLevels = [30, 48, 65, 80, 92, 100];
  for (let level = 1; level <= 6; level++) {
    const info = Domain.calculateFamiliarity({
      review_level: level, next_due: '2026-12-20 12:00:00', correct: level * 2, wrong: 0,
    }, {}, now);
    assert.equal(info.percent, expectedLevels[level - 1], `level ${level}`);
  }

  // Historical mistakes gently drag down familiarity without collapsing it
  const messy = Domain.calculateFamiliarity({
    review_level: 2, next_due: '2026-12-05 12:00:00', correct: 3, wrong: 2,
  }, {}, now);
  assert.ok(messy.percent < 48 && messy.percent >= 36, `expected gentle drag, got ${messy.percent}`);

  // Overdue by 6 days gently decays displayed familiarity (65 - 15 = 50)
  const overdue = Domain.calculateFamiliarity({
    review_level: 3, next_due: '2026-11-27 12:00:00', correct: 6, wrong: 0,
  }, {}, now);
  assert.equal(overdue.percent, 50);

  // Marking "不认识" / recent miss immediately drops familiarity back to 0%
  assert.equal(
    Domain.calculateFamiliarity({ review_level: 3, next_due: '2026-12-10 12:00:00', correct: 6, wrong: 0 }, { markedUnknown: true }, now).percent,
    0,
  );
  assert.equal(
    Domain.calculateFamiliarity({ review_level: 2, next_due: '2026-12-10 12:00:00', correct: 4, wrong: 1 }, { recentMiss: true }, now).percent,
    0,
  );
});
