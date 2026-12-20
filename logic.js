// PinjamKampus pure logic — no DOM, no storage. Tested by tests/logic.test.js.
(function (global) {
  'use strict';

  var BLOCKING = { approved: true, picked_up: true };
  var TRANSITIONS = {
    requested: ['approved', 'declined'],
    approved: ['picked_up'],
    picked_up: ['returned'],
    declined: [],
    returned: []
  };
  var CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no ambiguous 0/O/1/I/L

  function parseDate(s) {
    var p = String(s).split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]);
  }
  function daysBetween(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
  function addDays(s, n) {
    var d = new Date(parseDate(s) + n * 86400000);
    return d.toISOString().slice(0, 10);
  }
  // Inclusive date intervals [start, end].
  function overlaps(aStart, aEnd, bStart, bEnd) {
    return aStart <= bEnd && bStart <= aEnd;
  }
  function findConflict(loans, itemId, start, end, ignoreLoanId) {
    for (var i = 0; i < loans.length; i++) {
      var l = loans[i];
      if (l.itemId !== itemId || l.id === ignoreLoanId) continue;
      if (!BLOCKING[l.status]) continue;
      if (overlaps(start, end, l.start, l.end)) return l;
    }
    return null;
  }
  function pendingCount(loans, itemId) {
    return loans.filter(function (l) { return l.itemId === itemId && l.status === 'requested'; }).length;
  }
  function canTransition(from, to) {
    return (TRANSITIONS[from] || []).indexOf(to) !== -1;
  }
  function transition(loan, to) {
    if (!canTransition(loan.status, to)) {
      throw new Error('Invalid loan transition: ' + loan.status + ' -> ' + to);
    }
    loan.status = to;
    return loan;
  }
  function displayStatus(loan, today) {
    if (loan.status === 'picked_up' && loan.end < today) return 'overdue';
    return loan.status;
  }
  // Simple FNV-1a hash. Prototype handover proof only — not cryptographic security.
  function hashCode(code) {
    var h = 0x811c9dc5;
    var s = String(code).toUpperCase().trim();
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return 'h' + h.toString(16);
  }
  // Deterministic 6-char code from a seed string, so the demo is reproducible.
  function generateCode(seedString) {
    var h = 0x811c9dc5;
    var s = String(seedString);
    var out = '';
    for (var i = 0; i < 6; i++) {
      for (var j = 0; j < s.length; j++) {
        h ^= s.charCodeAt(j) + i * 31;
        h = Math.imul(h, 0x01000193) >>> 0;
      }
      out += CODE_ALPHABET[h % CODE_ALPHABET.length];
    }
    return out;
  }
  // Verify a one-time code slot {hash, used}. Wrong code does not consume it.
  function verifyCode(slot, entered) {
    if (!slot || !slot.hash) return { ok: false, reason: 'no-code' };
    if (slot.used) return { ok: false, reason: 'already-used' };
    if (hashCode(entered) !== slot.hash) return { ok: false, reason: 'wrong-code' };
    slot.used = true;
    return { ok: true };
  }
  function makeCodeSlot(seedString) {
    var code = generateCode(seedString);
    return { code: code, slot: { hash: hashCode(code), used: false } };
  }
  // Trust: start 80, +2 per on-time return (max +20),
  // -8 per late day per loan (max -40 per loan), clamped 0..100.
  function trustScore(history) {
    var score = 80 + Math.min(20, 2 * (history.onTime || 0));
    (history.lateDays || []).forEach(function (d) {
      score -= Math.min(40, 8 * d);
    });
    return Math.max(0, Math.min(100, score));
  }
  function recordReturn(history, loan, returnedOn) {
    var late = daysBetween(loan.end, returnedOn);
    if (late > 0) history.lateDays.push(late);
    else history.onTime += 1;
    return late;
  }

  var api = {
    overlaps: overlaps, findConflict: findConflict, pendingCount: pendingCount,
    canTransition: canTransition, transition: transition, displayStatus: displayStatus,
    hashCode: hashCode, generateCode: generateCode, verifyCode: verifyCode,
    makeCodeSlot: makeCodeSlot, trustScore: trustScore, recordReturn: recordReturn,
    daysBetween: daysBetween, addDays: addDays
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.PKLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
