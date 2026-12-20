// Synthetic demo data only — fictional students, fictional campus.
// Demo "today" is fixed so the walkthrough is deterministic any day it runs.
(function (global) {
  'use strict';
  var DEMO_DATE = '2026-12-21';

  function seedState() {
    return {
      demoDate: DEMO_DATE,
      meId: 'agit',
      users: [
        { id: 'agit',  name: 'You (Agit)', major: 'Informatics',        history: { onTime: 4, lateDays: [] } },
        { id: 'nadia', name: 'Nadia',      major: 'Communication',      history: { onTime: 9, lateDays: [] } },
        { id: 'bima',  name: 'Bima',       major: 'Mechanical Eng.',    history: { onTime: 3, lateDays: [1] } },
        { id: 'sari',  name: 'Sari',       major: 'Biology',            history: { onTime: 7, lateDays: [] } },
        { id: 'rizky', name: 'Rizky',      major: 'Electrical Eng.',    history: { onTime: 2, lateDays: [2] } },
        { id: 'putri', name: 'Putri',      major: 'Architecture',       history: { onTime: 10, lateDays: [] } },
        { id: 'andi',  name: 'Andi',       major: 'Civil Eng.',         history: { onTime: 5, lateDays: [1] } },
        { id: 'dewi',  name: 'Dewi',       major: 'Mathematics',        history: { onTime: 6, lateDays: [] } }
      ],
      items: [
        { id: 'tripod',     name: 'Camera tripod',        category: 'Media',      zone: 'Library',             ownerId: 'nadia', rule: 'Return same day, keep the carry bag' },
        { id: 'calculator', name: 'Scientific calculator',category: 'Study',      zone: 'Engineering Building',ownerId: 'sari',  rule: 'Exam week: max 2 days' },
        { id: 'labcoat',    name: 'Lab coat (size M)',    category: 'Lab',        zone: 'Science Building',    ownerId: 'dewi',  rule: 'Wash before returning' },
        { id: 'hdmi',       name: 'HDMI cable 3 m',       category: 'Tech',       zone: 'Dorm A',              ownerId: 'agit',  rule: 'Coil it back neatly' },
        { id: 'umbrella',   name: 'Big umbrella',         category: 'Daily',      zone: 'Main Gate',           ownerId: 'putri', rule: 'Dry it before returning' },
        { id: 'calculus',   name: 'Calculus textbook',    category: 'Study',      zone: 'Library',             ownerId: 'dewi',  rule: 'No highlighting, sticky notes ok' },
        { id: 'powerbank',  name: 'Power bank 20,000 mAh',category: 'Tech',       zone: 'Dorm A',              ownerId: 'agit',  rule: 'Return charged above 50%' },
        { id: 'mouse',      name: 'Wireless mouse',       category: 'Tech',       zone: 'Engineering Building',ownerId: 'rizky', rule: 'USB receiver stays in the slot' },
        { id: 'ringlight',  name: 'Ring light + stand',   category: 'Media',      zone: 'Dorm B',              ownerId: 'nadia', rule: 'Tripod head is fragile, carry upright' },
        { id: 'drill',      name: 'Mini cordless drill',  category: 'Tools',      zone: 'Workshop',            ownerId: 'andi',  rule: 'Workshop use only, bits included' },
        { id: 'picnicmat',  name: 'Picnic mat',           category: 'Daily',      zone: 'Dorm B',              ownerId: 'putri', rule: 'Shake off grass before folding' },
        { id: 'adapter',    name: 'USB-C projector adapter', category: 'Tech',    zone: 'Library',             ownerId: 'bima',  rule: 'Works with HDMI rooms only' }
      ],
      loans: [
        // Tripod is booked on 22 Dec — the demo conflict scene.
        { id: 'loan-tripod-booked', itemId: 'tripod', borrowerId: 'sari', start: '2026-12-22', end: '2026-12-22',
          status: 'approved', note: 'Biology lab documentation', pickup: null, returnCode: null },
        // My active loan, due tomorrow — the due-soon banner.
        { id: 'loan-my-calculator', itemId: 'calculator', borrowerId: 'agit', start: '2026-12-20', end: '2026-12-22',
          status: 'picked_up', note: 'Linear algebra homework', pickup: { hash: 'used', used: true }, returnCode: null },
        // My power bank is 2 days overdue with Bima — the owner overdue list.
        { id: 'loan-overdue-powerbank', itemId: 'powerbank', borrowerId: 'bima', start: '2026-12-17', end: '2026-12-19',
          status: 'picked_up', note: 'Field survey trip', pickup: { hash: 'used', used: true }, returnCode: null },
        // Incoming request waiting in my Owner view.
        { id: 'loan-pending-hdmi', itemId: 'hdmi', borrowerId: 'nadia', start: '2026-12-23', end: '2026-12-24',
          status: 'requested', note: 'Movie night at Dorm A common room', pickup: null, returnCode: null },
        // A couple more confirmed bookings so the catalog feels alive.
        { id: 'loan-ringlight', itemId: 'ringlight', borrowerId: 'putri', start: '2026-12-21', end: '2026-12-23',
          status: 'approved', note: 'Portfolio shoot', pickup: null, returnCode: null },
        { id: 'loan-drill', itemId: 'drill', borrowerId: 'rizky', start: '2026-12-24', end: '2026-12-26',
          status: 'approved', note: 'Robotics club chassis', pickup: null, returnCode: null }
      ],
      nextLoanSeq: 1
    };
  }

  var api = { DEMO_DATE: DEMO_DATE, seedState: seedState };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.PKSeed = api;
})(typeof window !== 'undefined' ? window : globalThis);
