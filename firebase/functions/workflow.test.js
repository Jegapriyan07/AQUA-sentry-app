const test = require('node:test');
const assert = require('node:assert/strict');
const {
  casesToCsv,
  hasRole,
  validateReading,
  validateReport,
  validateWorkflowAction,
} = require('./workflow');

test('role checks only accept explicitly granted officer and admin claims', () => {
  assert.equal(hasRole({ role: 'officer' }, ['officer', 'admin']), true);
  assert.equal(hasRole({ role: 'farmer' }, ['officer', 'admin']), false);
  assert.equal(hasRole(null, ['admin']), false);
});

test('sensor readings reject invalid identifiers, ranges, and timestamps', () => {
  const valid = {
    farmId: 'farm-01',
    pondId: 'pond-A1',
    temperature: 28.5,
    ph: 7.8,
    tds: 1200,
    timestamp: '2026-12-19T10:00:00.000Z',
  };
  assert.equal(validateReading(valid), true);
  assert.equal(validateReading({ ...valid, ph: 17 }), false);
  assert.equal(validateReading({ ...valid, timestamp: 'not-a-date' }), false);
  assert.equal(validateReading({ ...valid, timestamp: '' }), false);
  assert.equal(validateReading({ ...valid, timestamp: 0 }), false);
  assert.equal(validateReading({ ...valid, farmId: '' }), false);
  assert.equal(validateReading({ ...valid, farmId: 'farm/other' }), false);
});

test('case actions validate required fields and reject unknown action names', () => {
  assert.equal(
    validateWorkflowAction({
      action: 'assignVisit',
      clusterId: 'cluster-1',
      assignedTo: 'officer-1',
      visitAt: '2026-12-20T08:00:00.000Z',
    }),
    true
  );
  assert.equal(
    validateWorkflowAction({ action: 'recordLab', clusterId: 'cluster-1', result: '' }),
    false
  );
  assert.equal(
    validateWorkflowAction({
      action: 'sendAdvisory',
      clusterId: 'cluster-1',
      messageTe: 'నీటి మార్పిడి నిలిపివేయండి',
    }),
    true
  );
  assert.equal(
    validateWorkflowAction({
      action: 'sendAdvisory',
      clusterId: 'cluster-1',
      messageTe: 'Stop water exchange',
    }),
    false
  );
  assert.equal(validateWorkflowAction({ action: 'deleteAll', clusterId: 'cluster-1' }), false);
});

test('farmer reports validate structured signals and media URLs', () => {
  const report = {
    pondId: 'pond-A1',
    timestamp: '2026-12-19T10:00:00.000Z',
    mortality: 'few',
    mortalityCount: 4,
    feeding: 'slightly_less',
    signs: ['white_spots'],
    language: 'te',
    photoUrl: 'https://firebasestorage.googleapis.com/v0/b/demo/o/reports%2Ffarm-01%2Fphoto.jpg',
  };
  assert.equal(validateReport(report, 'farm-01'), true);
  assert.equal(validateReport({ ...report, signs: ['unknown_sign'] }, 'farm-01'), false);
  assert.equal(
    validateReport({ ...report, photoUrl: 'https://example.invalid/photo.jpg' }, 'farm-01'),
    false
  );
  assert.equal(
    validateReport(
      {
        ...report,
        photoUrl:
          'https://firebasestorage.googleapis.com/v0/b/demo/o/reports%2Ffarm-02%2Fphoto.jpg',
      },
      'farm-01'
    ),
    false
  );
});

test('CSV export quotes fields and neutralizes spreadsheet formulas', () => {
  const csv = casesToCsv([
    {
      clusterId: '=HYPERLINK("https://example.invalid")',
      status: 'assigned',
      assignedTo: 'A "Officer"',
      labResults: [],
    },
  ]);
  assert.ok(csv.includes("'=HYPERLINK"));
  assert.match(csv, /"A ""Officer"""/);
});
