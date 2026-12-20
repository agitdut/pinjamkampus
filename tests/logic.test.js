const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');
const { seedState, DEMO_DATE } = require('../seed.js');

test('overlaps: partial, contained, touching same day', () => {
  assert.equal(L.overlaps('2026-12-20', '2026-12-22', '2026-12-22', '2026-12-24'), true);
  assert.equal(L.overlaps('2026-12-20', '2026-12-25', '2026-12-21', '2026-12-22'), true);
  assert.equal(L.overlaps('2026-12-22', '2026-12-22', '2026-12-22', '2026-12-22'), true);
});

test('overlaps: adjacent without shared day does not conflict', () => {
  assert.equal(L.overlaps('2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'), false);
  assert.equal(L.overlaps('2026-12-23', '2026-12-24', '2026-12-20', '2026-12-22'), false);
});

test('findConflict: only approved/picked_up block', () => {
  const loans = [
    { id: 'a', itemId: 'x', status: 'requested', start: '2026-12-22', end: '2026-12-22' },
    { id: 'b', itemId: 'x', status: 'declined', start: '2026-12-22', end: '2026-12-22' },
    { id: 'c', itemId: 'x', status: 'returned', start: '2026-12-22', end: '2026-12-22' },
    { id: 'd', itemId: 'y', status: 'approved', start: '2026-12-22', end: '2026-12-22' }
  ];
  assert.equal(L.findConflict(loans, 'x', '2026-12-22', '2026-12-22'), null);
  loans.push({ id: 'e', itemId: 'x', status: 'picked_up', start: '2026-12-21', end: '2026-12-23' });
  assert.equal(L.findConflict(loans, 'x', '2026-12-22', '2026-12-22').id, 'e');
  assert.equal(L.pendingCount(loans, 'x'), 1);
});

test('state machine: legal path ok, jumps and backwards rejected', () => {
  const loan = { status: 'requested' };
  L.transition(loan, 'approved');
  L.transition(loan, 'picked_up');
  L.transition(loan, 'returned');
  assert.equal(loan.status, 'returned');
  assert.throws(() => L.transition({ status: 'requested' }, 'returned'));
  assert.throws(() => L.transition({ status: 'returned' }, 'picked_up'));
  assert.throws(() => L.transition({ status: 'declined' }, 'approved'));
  assert.equal(L.displayStatus({ status: 'picked_up', end: '2026-12-19' }, DEMO_DATE), 'overdue');
  assert.equal(L.displayStatus({ status: 'picked_up', end: '2026-12-22' }, DEMO_DATE), 'picked_up');
});

test('one-time codes: correct once, reuse rejected, wrong does not consume', () => {
  const { code, slot } = L.makeCodeSlot('loan-1:pickup');
  assert.match(code, /^[A-HJ-KM-NP-Z2-9]{6}$/);
  assert.equal(L.verifyCode(slot, 'ZZZZZZ').ok, false);
  assert.equal(slot.used, false);
  assert.equal(L.verifyCode(slot, code.toLowerCase()).ok, true);
  const again = L.verifyCode(slot, code);
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'already-used');
});

test('pickup code cannot be used as return code', () => {
  const pickup = L.makeCodeSlot('loan-2:pickup');
  const ret = L.makeCodeSlot('loan-2:return');
  assert.notEqual(pickup.code, ret.code);
  assert.equal(L.verifyCode(ret.slot, pickup.code).ok, false);
  assert.equal(L.verifyCode(ret.slot, ret.code).ok, true);
});

test('trust score: formula, caps, floor, clamp', () => {
  assert.equal(L.trustScore({ onTime: 0, lateDays: [] }), 80);
  assert.equal(L.trustScore({ onTime: 4, lateDays: [] }), 88);
  assert.equal(L.trustScore({ onTime: 50, lateDays: [] }), 100);
  assert.equal(L.trustScore({ onTime: 3, lateDays: [1] }), 78);
  assert.equal(L.trustScore({ onTime: 0, lateDays: [30] }), 40); // per-loan cap -40
  assert.equal(L.trustScore({ onTime: 0, lateDays: [9, 9, 9] }), 0);
});

test('recordReturn updates history by lateness', () => {
  const h = { onTime: 4, lateDays: [] };
  assert.equal(L.recordReturn(h, { end: '2026-12-21' }, '2026-12-21'), 0);
  assert.equal(h.onTime, 5);
  assert.equal(L.recordReturn(h, { end: '2026-12-19' }, '2026-12-21'), 2);
  assert.deepEqual(h.lateDays, [2]);
});

test('seed: ids unique, references valid, demo scenes present', () => {
  const s = seedState();
  assert.equal(s.users.length, 8);
  assert.equal(s.items.length, 12);
  const userIds = new Set(s.users.map(u => u.id));
  const itemIds = new Set(s.items.map(i => i.id));
  assert.equal(userIds.size, 8);
  assert.equal(itemIds.size, 12);
  for (const item of s.items) assert.ok(userIds.has(item.ownerId), item.id);
  for (const loan of s.loans) {
    assert.ok(itemIds.has(loan.itemId), loan.id);
    assert.ok(userIds.has(loan.borrowerId), loan.id);
  }
  // Tripod conflict scene on 22 Dec.
  assert.ok(L.findConflict(s.loans, 'tripod', '2026-12-22', '2026-12-22'));
  assert.equal(L.findConflict(s.loans, 'tripod', '2026-12-21', '2026-12-21'), null);
  // Overdue + pending + due-tomorrow scenes.
  assert.ok(s.loans.some(l => L.displayStatus(l, DEMO_DATE) === 'overdue'));
  assert.ok(s.loans.some(l => l.status === 'requested'));
  assert.ok(s.loans.some(l => l.borrowerId === s.meId && l.status === 'picked_up' && l.end === '2026-12-22'));
  // I own exactly 2 items so both sides of the flow can be demoed.
  assert.equal(s.items.filter(i => i.ownerId === s.meId).length, 2);
  // Scores derived from history stay in a believable band.
  for (const u of s.users) {
    const score = L.trustScore(u.history);
    assert.ok(score >= 62 && score <= 100, u.id + ' ' + score);
  }
});
