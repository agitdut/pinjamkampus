// PinjamKampus UI — the only file that touches the DOM and localStorage.
(function () {
  'use strict';
  var L = window.PKLogic, Seed = window.PKSeed;
  var KEY = 'pinjamkampus-state-v1';
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* fall through to seed */ }
    return Seed.seedState();
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function user(id) { return state.users.find(function (u) { return u.id === id; }); }
  function item(id) { return state.items.find(function (i) { return i.id === id; }); }
  function trust(u) { return L.trustScore(u.history); }
  function fmtDate(s) {
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var p = s.split('-');
    return (+p[2]) + ' ' + months[+p[1] - 1] + ' ' + p[0];
  }
  function rangeText(loan) {
    return loan.start === loan.end ? fmtDate(loan.start)
      : fmtDate(loan.start) + ' – ' + fmtDate(loan.end);
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 4200);
  }

  // ---------- header / tabs ----------
  function renderHeader() {
    var me = user(state.meId);
    $('meChip').textContent = me.name + ' · trust ' + trust(me);
    $('demoDate').textContent = 'Demo date: ' + fmtDate(state.demoDate) + ' (synthetic data)';
    var myActive = state.loans.filter(function (l) {
      return l.borrowerId === state.meId && ['requested', 'approved', 'picked_up'].includes(l.status);
    }).length;
    $('loansBadge').textContent = myActive || '';
    var incoming = state.loans.filter(function (l) {
      return l.status === 'requested' && item(l.itemId).ownerId === state.meId;
    }).length;
    $('ownerBadge').textContent = incoming || '';
  }
  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () { showView(tab.dataset.view); });
  });
  function showView(name) {
    document.querySelectorAll('.tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.view === name);
    });
    ['catalog', 'loans', 'owner'].forEach(function (v) {
      $('view-' + v).classList.toggle('active', v === name);
    });
  }

  // ---------- catalog ----------
  function fillFilterOptions() {
    var cats = [...new Set(state.items.map(function (i) { return i.category; }))].sort();
    var zones = [...new Set(state.items.map(function (i) { return i.zone; }))].sort();
    $('fCategory').innerHTML = '<option value="">All categories</option>' +
      cats.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
    $('fZone').innerHTML = '<option value="">All zones</option>' +
      zones.map(function (z) { return '<option>' + esc(z) + '</option>'; }).join('');
    $('fFrom').value = '2026-12-22';
    $('fTo').value = '2026-12-22';
  }
  function renderCatalog() {
    var q = $('fSearch').value.toLowerCase();
    var cat = $('fCategory').value, zone = $('fZone').value;
    var from = $('fFrom').value || state.demoDate, to = $('fTo').value || from;
    if (to < from) to = from;
    var available = 0;
    var cards = state.items.filter(function (it) {
      return (!q || it.name.toLowerCase().includes(q)) &&
             (!cat || it.category === cat) && (!zone || it.zone === zone);
    }).map(function (it) {
      var conflict = L.findConflict(state.loans, it.id, from, to);
      var pending = L.pendingCount(state.loans, it.id);
      var owner = user(it.ownerId);
      if (!conflict) available++;
      return '<button type="button" class="card' + (conflict ? ' booked' : '') + '" data-item="' + it.id + '">' +
        '<span class="cat">' + esc(it.category) + ' · ' + esc(it.zone) + '</span>' +
        '<h3>' + esc(it.name) + '</h3>' +
        '<span class="meta">Owner: ' + esc(owner.name) + ' (' + esc(owner.major) + ') · ' +
          '<span class="trust">trust ' + trust(owner) + '</span></span>' +
        '<span class="rule">' + esc(it.rule) + '</span>' +
        '<span>' +
          (conflict
            ? '<span class="pill booked">Booked ' + rangeText(conflict) + '</span>'
            : '<span class="pill ok">Available</span>') +
          (pending ? ' <span class="pill pending">' + pending + ' pending request' + (pending > 1 ? 's' : '') + '</span>' : '') +
          (it.ownerId === state.meId ? ' <span class="pill mine">Yours</span>' : '') +
        '</span></button>';
    }).join('');
    $('catalogGrid').innerHTML = cards || '<div class="empty">No items match those filters.</div>';
    $('stats').innerHTML =
      '<span class="stat"><strong>' + state.items.length + '</strong> items listed</span>' +
      '<span class="stat"><strong>' + available + '</strong> available ' + fmtDate(from) + (to !== from ? ' – ' + fmtDate(to) : '') + '</span>' +
      '<span class="stat"><strong>' + state.users.length + '</strong> students sharing</span>';
    document.querySelectorAll('[data-item]').forEach(function (el) {
      el.addEventListener('click', function () { openItem(el.dataset.item); });
    });
  }
  ['fSearch', 'fCategory', 'fZone', 'fFrom', 'fTo'].forEach(function (id) {
    $(id).addEventListener('input', renderCatalog);
    $(id).addEventListener('change', renderCatalog);
  });

  // ---------- item detail / request ----------
  function openModal(html) {
    $('modalBox').innerHTML = html;
    $('modalBackdrop').hidden = false;
  }
  function closeModal() { $('modalBackdrop').hidden = true; }
  $('modalBackdrop').addEventListener('click', function (e) {
    if (e.target === $('modalBackdrop')) closeModal();
  });

  function miniCalendar(it) {
    var start = state.demoDate;
    var cells = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
      .map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
    // 21 Dec 2026 is a Monday, so the 14-day strip aligns with the header.
    for (var i = 0; i < 14; i++) {
      var day = L.addDays(start, i);
      var taken = !!L.findConflict(state.loans, it.id, day, day);
      cells += '<div class="' + (taken ? 'taken' : '') + (i === 0 ? ' today' : '') +
        '" title="' + fmtDate(day) + (taken ? ' — booked' : ' — free') + '">' + (+day.slice(8)) + '</div>';
    }
    return '<div class="cal" aria-label="Availability next 14 days">' + cells + '</div>' +
      '<p class="hint">Next 14 days from ' + fmtDate(start) + '. Red days are already booked.</p>';
  }

  function openItem(itemId) {
    var it = item(itemId), owner = user(it.ownerId);
    var mine = it.ownerId === state.meId;
    openModal(
      '<h2>' + esc(it.name) + '</h2>' +
      '<p class="meta">' + esc(it.category) + ' · ' + esc(it.zone) + '<br>' +
      'Owner: ' + esc(owner.name) + ' (' + esc(owner.major) + ') · trust ' + trust(owner) + '<br>' +
      'Borrow rule: ' + esc(it.rule) + '</p>' +
      miniCalendar(it) +
      (mine
        ? '<p class="hint">This is your item. Incoming requests appear in Owner view.</p>' +
          '<div class="row"><button class="btn secondary" id="mClose" type="button">Close</button></div>'
        : '<form id="reqForm">' +
          '<div class="row">' +
            '<label>Borrow from <input type="date" id="rFrom" value="2026-12-22" min="' + state.demoDate + '" required></label>' +
            '<label>Return by <input type="date" id="rTo" value="2026-12-22" min="' + state.demoDate + '" required></label>' +
          '</div>' +
          '<label>Note for the owner <textarea id="rNote" rows="2" placeholder="e.g. For my presentation tomorrow">For my presentation tomorrow</textarea></label>' +
          '<div class="msg" id="reqMsg" role="alert"></div>' +
          '<div class="row"><button class="btn" type="submit">Request to borrow</button>' +
          '<button class="btn secondary" id="mClose" type="button">Close</button></div>' +
          '</form>')
    );
    $('mClose').addEventListener('click', closeModal);
    var form = $('reqForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var from = $('rFrom').value, to = $('rTo').value, note = $('rNote').value.trim();
      var msg = $('reqMsg');
      if (!from || !to || to < from) {
        msg.className = 'msg err';
        msg.textContent = 'Pick a valid date range (return date cannot be before the start).';
        return;
      }
      var conflict = L.findConflict(state.loans, it.id, from, to);
      if (conflict) {
        msg.className = 'msg err';
        msg.textContent = 'Cannot book ' + rangeText({ start: from, end: to }) + ': ' + it.name +
          ' is already booked ' + rangeText(conflict) + ' by ' + user(conflict.borrowerId).name +
          '. Try a different date — the schedule cannot double-book.';
        return;
      }
      var loan = {
        id: 'loan-new-' + (state.nextLoanSeq++), itemId: it.id, borrowerId: state.meId,
        start: from, end: to, status: 'requested', note: note, pickup: null, returnCode: null
      };
      state.loans.push(loan);
      save(); renderAll(); closeModal();
      toast('Request sent to ' + owner.name + '. In this demo, approve it from Owner view → Demo owner simulation.');
      showView('owner');
    });
  }

  // ---------- shared loan rendering ----------
  var STEP_LABELS = ['Requested', 'Approved', 'Picked up', 'Returned'];
  function stepsHtml(loan) {
    var idx = { requested: 0, approved: 1, picked_up: 2, returned: 3 }[loan.status];
    if (loan.status === 'declined') return '<p class="msg err">Declined by the owner.</p>';
    return '<div class="steps">' + STEP_LABELS.map(function (label, i) {
      var cls = i < idx ? 'done' : (i === idx ? 'now' : '');
      return '<span class="step ' + cls + '"><span class="dot">' + (i < idx ? '✓' : (i + 1)) + '</span>' +
        label + (i < 3 ? '<span class="bar"></span>' : '') + '</span>';
    }).join('') + '</div>';
  }
  function statusPill(loan) {
    var ds = L.displayStatus(loan, state.demoDate);
    if (ds === 'overdue') {
      var days = L.daysBetween(loan.end, state.demoDate);
      return '<span class="pill booked">Overdue by ' + days + ' day' + (days > 1 ? 's' : '') + '</span>';
    }
    var map = { requested: 'pending', approved: 'ok', picked_up: 'ok', returned: 'ok', declined: 'booked' };
    var label = { requested: 'Requested', approved: 'Approved', picked_up: 'Picked up', returned: 'Returned', declined: 'Declined' }[ds];
    return '<span class="pill ' + map[ds] + '">' + label + '</span>';
  }
  function loanHead(loan, whoText) {
    var it = item(loan.itemId);
    return '<h3>' + esc(it.name) + ' ' + statusPill(loan) + '</h3>' +
      '<p class="meta">' + whoText + ' · ' + rangeText(loan) +
      (loan.note ? '<br>“' + esc(loan.note) + '”' : '') + '</p>' + stepsHtml(loan);
  }

  // ---------- my loans ----------
  function renderLoans() {
    var mine = state.loans.filter(function (l) { return l.borrowerId === state.meId; });
    var due = mine.filter(function (l) { return l.status === 'picked_up'; });
    var overdue = due.filter(function (l) { return l.end < state.demoDate; });
    var soon = due.filter(function (l) {
      return l.end >= state.demoDate && L.daysBetween(state.demoDate, l.end) <= 1;
    });
    var banner = '';
    if (overdue.length) {
      banner += '<div class="banner bad"><strong>Overdue:</strong> ' + overdue.map(function (l) {
        return esc(item(l.itemId).name) + ' was due ' + fmtDate(l.end);
      }).join('; ') + '. Late returns lower your trust score by 8 points per day.</div>';
    }
    if (soon.length) {
      banner += '<div class="banner warn"><strong>Due soon:</strong> ' + soon.map(function (l) {
        return esc(item(l.itemId).name) + ' is due ' + fmtDate(l.end) +
          (l.end === state.demoDate ? ' (today)' : ' (tomorrow)');
      }).join('; ') + '. Returning on time earns +2 trust.</div>';
    }
    $('dueBanner').innerHTML = banner;

    $('myLoans').innerHTML = mine.length ? mine.map(function (loan) {
      var it = item(loan.itemId), owner = user(it.ownerId);
      var actions = '';
      if (loan.status === 'requested') {
        actions = '<p class="hint">Waiting for ' + esc(owner.name) + ' to approve. Demo: approve it in Owner view → Demo owner simulation.</p>';
      } else if (loan.status === 'approved') {
        actions = '<div class="actions"><label>Pickup code from owner ' +
          '<input type="text" id="code-' + loan.id + '" maxlength="6" placeholder="ABC123" autocomplete="off"></label>' +
          '<button class="btn" data-pickup="' + loan.id + '" type="button">Confirm pickup</button></div>' +
          '<div class="msg" id="msg-' + loan.id + '"></div>';
      } else if (loan.status === 'picked_up') {
        var code = loan.returnCodePlain || L.generateCode(loan.id + ':return');
        actions = '<p class="hint">Show this return code to ' + esc(owner.name) +
          ' when you hand it back. It works exactly once.</p>' +
          '<span class="code-big">' + esc(code) + '</span>' +
          '<p class="hint">Demo: enter it in Owner view → Demo owner simulation to confirm the return.</p>';
      } else if (loan.status === 'returned') {
        actions = '<p class="msg ok">Returned ' + fmtDate(loan.returnedOn || loan.end) +
          '. Your trust score is now ' + trust(user(state.meId)) + '.</p>';
      }
      return '<article class="loan">' + loanHead(loan, 'From ' + esc(owner.name) + ' · ' + esc(it.zone)) + actions + '</article>';
    }).join('') : '<div class="empty">No loans yet. Browse the catalog to borrow something.</div>';

    document.querySelectorAll('[data-pickup]').forEach(function (btn) {
      btn.addEventListener('click', function () { confirmPickup(btn.dataset.pickup); });
    });
  }

  function confirmPickup(loanId) {
    var loan = state.loans.find(function (l) { return l.id === loanId; });
    var entered = $('code-' + loanId).value;
    var msg = $('msg-' + loanId);
    var res = L.verifyCode(loan.pickup, entered);
    if (!res.ok) {
      msg.className = 'msg err';
      msg.textContent = res.reason === 'already-used'
        ? 'That pickup code was already used. One-time codes cannot be replayed.'
        : 'Wrong code. Check the 6 characters with the owner and try again.';
      return;
    }
    L.transition(loan, 'picked_up');
    var made = L.makeCodeSlot(loan.id + ':return');
    loan.returnCode = made.slot;
    loan.returnCodePlain = made.code;
    save(); renderAll();
    toast('Picked up. Your one-time return code is shown on the loan card.');
  }

  // ---------- owner view ----------
  function approveLoan(loan) {
    var conflict = L.findConflict(state.loans, loan.itemId, loan.start, loan.end, loan.id);
    if (conflict) {
      toast('Cannot approve: already booked ' + rangeText(conflict) + '.');
      return;
    }
    L.transition(loan, 'approved');
    var made = L.makeCodeSlot(loan.id + ':pickup');
    loan.pickup = made.slot;
    loan.pickupPlain = made.code;
    save(); renderAll();
    toast('Approved. Give the borrower the pickup code shown on the card.');
  }
  function confirmReturn(loan, entered, msgEl) {
    if (!loan.returnCode) {
      var made = L.makeCodeSlot(loan.id + ':return');
      loan.returnCode = made.slot;
      loan.returnCodePlain = made.code;
    }
    var res = L.verifyCode(loan.returnCode, entered);
    if (!res.ok) {
      msgEl.className = 'msg err';
      msgEl.textContent = res.reason === 'already-used'
        ? 'That return code was already used. One-time codes cannot be replayed.'
        : 'Wrong code — that is not the return code for this loan. (A pickup code will not work here.)';
      return;
    }
    L.transition(loan, 'returned');
    loan.returnedOn = state.demoDate;
    var borrower = user(loan.borrowerId);
    var late = L.recordReturn(borrower.history, loan, state.demoDate);
    save(); renderAll();
    toast(late > 0
      ? 'Returned ' + late + ' day(s) late. ' + borrower.name + ' trust is now ' + trust(borrower) + '.'
      : 'Returned on time. ' + borrower.name + ' trust rose to ' + trust(borrower) + '.');
  }

  function ownerCard(loan, simulation) {
    var it = item(loan.itemId), borrower = user(loan.borrowerId);
    var actions = '';
    if (loan.status === 'requested') {
      actions = '<div class="actions">' +
        '<button class="btn" data-approve="' + loan.id + '" type="button">Approve</button>' +
        '<button class="btn danger" data-decline="' + loan.id + '" type="button">Decline</button></div>';
    } else if (loan.status === 'approved') {
      actions = '<p class="hint">Give this pickup code to ' + esc(borrower.name) +
        ' at handover. It works exactly once.</p>' +
        '<span class="code-big">' + esc(loan.pickupPlain || L.generateCode(loan.id + ':pickup')) + '</span>';
    } else if (loan.status === 'picked_up') {
      actions = '<div class="actions"><label>Return code from borrower ' +
        '<input type="text" id="rcode-' + loan.id + '" maxlength="6" placeholder="ABC123" autocomplete="off"></label>' +
        '<button class="btn" data-return="' + loan.id + '" type="button">Confirm return</button></div>' +
        '<div class="msg" id="rmsg-' + loan.id + '"></div>';
    } else if (loan.status === 'returned') {
      actions = '<p class="msg ok">Returned ' + fmtDate(loan.returnedOn || loan.end) + '.</p>';
    }
    var who = 'Borrower: ' + esc(borrower.name) + ' · trust ' + trust(borrower) +
      (simulation ? ' · owner: ' + esc(user(it.ownerId).name) : '');
    return '<article class="loan">' + loanHead(loan, who) + actions + '</article>';
  }

  function renderOwner() {
    var inbox = state.loans.filter(function (l) {
      return item(l.itemId).ownerId === state.meId && l.borrowerId !== state.meId &&
        ['requested', 'approved'].includes(l.status);
    });
    $('ownerInbox').innerHTML = inbox.length
      ? inbox.map(function (l) { return ownerCard(l, false); }).join('')
      : '<div class="empty">No requests for your items right now.</div>';

    var overdue = state.loans.filter(function (l) {
      return item(l.itemId).ownerId === state.meId &&
        L.displayStatus(l, state.demoDate) === 'overdue';
    });
    $('ownerOverdue').innerHTML = overdue.length
      ? overdue.map(function (l) { return ownerCard(l, false); }).join('')
      : '<div class="empty">Nothing overdue. Borrowers are behaving.</div>';

    var sim = state.loans.filter(function (l) {
      return l.borrowerId === state.meId && item(l.itemId).ownerId !== state.meId &&
        ['requested', 'approved', 'picked_up'].includes(l.status);
    });
    $('ownerSim').innerHTML = sim.length
      ? sim.map(function (l) { return ownerCard(l, true); }).join('')
      : '<div class="empty">Send a borrow request from the catalog and it will appear here for approval.</div>';

    document.querySelectorAll('[data-approve]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        approveLoan(state.loans.find(function (l) { return l.id === btn.dataset.approve; }));
      });
    });
    document.querySelectorAll('[data-decline]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var loan = state.loans.find(function (l) { return l.id === btn.dataset.decline; });
        L.transition(loan, 'declined');
        save(); renderAll();
        toast('Request declined.');
      });
    });
    document.querySelectorAll('[data-return]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var loan = state.loans.find(function (l) { return l.id === btn.dataset.return; });
        confirmReturn(loan, $('rcode-' + loan.id).value, $('rmsg-' + loan.id));
      });
    });
  }

  // ---------- trust explainer / reset ----------
  $('trustBtn').addEventListener('click', function () {
    var rows = state.users.map(function (u) {
      return '<tr><td>' + esc(u.name) + '</td><td>' + u.history.onTime + '</td><td>' +
        (u.history.lateDays.length ? u.history.lateDays.join(', ') + ' day(s)' : '—') +
        '</td><td><strong>' + trust(u) + '</strong></td></tr>';
    }).join('');
    openModal('<h2>How trust works</h2>' +
      '<p class="meta">No star ratings. Trust is earned only by returning things on time:<br>' +
      '• Everyone starts at <strong>80</strong>.<br>' +
      '• <strong>+2</strong> per on-time return (max +20).<br>' +
      '• <strong>−8</strong> per late day on a return (max −40 per loan).<br>' +
      '• Score is clamped to 0–100 and shown next to every owner and borrower.</p>' +
      '<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:10px">' +
      '<tr style="text-align:left;color:var(--muted)"><th>Student</th><th>On-time</th><th>Late returns</th><th>Trust</th></tr>' +
      rows + '</table>' +
      '<div class="row" style="margin-top:14px"><button class="btn secondary" id="mClose" type="button">Close</button></div>');
    $('mClose').addEventListener('click', closeModal);
  });
  $('resetBtn').addEventListener('click', function () {
    state = Seed.seedState();
    save(); renderAll(); showView('catalog');
    toast('Demo reset to the original synthetic data.');
  });

  function renderAll() { renderHeader(); renderCatalog(); renderLoans(); renderOwner(); }
  fillFilterOptions();
  renderAll();
  // Deep links for demos/screenshots: ?view=loans|owner, ?item=tripod
  var params = new URLSearchParams(location.search);
  if (['catalog', 'loans', 'owner'].includes(params.get('view'))) showView(params.get('view'));
  if (params.get('item') && item(params.get('item'))) openItem(params.get('item'));
})();
