const OFFICER_ROLES = new Set(['officer', 'admin']);
const SHRIMP_SIGNS = new Set([
  'white_spots',
  'red_body',
  'loose_shell',
  'surface_swimming',
  'empty_gut',
  'black_gills',
]);

function hasRole(claims, roles) {
  return Boolean(claims && roles.includes(claims.role));
}

function isValidCoordinate(value, minimum, maximum) {
  return Number.isFinite(value) && value >= minimum && value <= maximum;
}

function optionalRange(value, minimum, maximum) {
  return value === undefined || value === null || isValidCoordinate(value, minimum, maximum);
}

function validTimestamp(value) {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.length <= 64 && !Number.isNaN(Date.parse(value)))
  );
}

function validId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9._-]{1,128}$/.test(value);
}

function validateReading(reading) {
  return Boolean(
    reading &&
      validId(reading.farmId) &&
      validId(reading.pondId) &&
      isValidCoordinate(reading.temperature, -5, 60) &&
      isValidCoordinate(reading.ph, 0, 14) &&
      isValidCoordinate(reading.tds, 0, 100000) &&
      optionalRange(reading.salinity, 0, 100) &&
      optionalRange(reading.turbidity, 0, 10000) &&
      optionalRange(reading.dissolvedOxygen, 0, 40) &&
      validTimestamp(reading.timestamp)
  );
}

function validateReport(body, farmId) {
  const allowedMediaUrl = (value) => {
    if (value === undefined || value === null) return true;
    if (typeof value !== 'string' || value.length > 2048) return false;
    try {
      const url = new URL(value);
      const allowedHost =
        (url.protocol === 'https:' && url.hostname === 'firebasestorage.googleapis.com') ||
        (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname));
      const objectPath = decodeURIComponent(url.pathname);
      return allowedHost && objectPath.includes(`/o/reports/${farmId}/`);
    } catch {
      return false;
    }
  };
  return Boolean(
    body &&
      validId(body.pondId) &&
      typeof body.timestamp === 'string' &&
      !Number.isNaN(Date.parse(body.timestamp)) &&
      ['none', 'few', 'many'].includes(body.mortality) &&
      Number.isInteger(body.mortalityCount) &&
      body.mortalityCount >= 0 &&
      body.mortalityCount <= 100000 &&
      ['normal', 'slightly_less', 'much_less'].includes(body.feeding) &&
      Array.isArray(body.signs) &&
      body.signs.length <= SHRIMP_SIGNS.size &&
      body.signs.every((sign) => SHRIMP_SIGNS.has(sign)) &&
      ['en', 'te', 'hi'].includes(body.language) &&
      (body.voiceTranscript === undefined ||
        (typeof body.voiceTranscript === 'string' && body.voiceTranscript.length <= 2000)) &&
      allowedMediaUrl(body.photoUrl) &&
      allowedMediaUrl(body.voiceNoteUrl)
  );
}

function validateWorkflowAction(body) {
  if (!body || typeof body !== 'object' || typeof body.action !== 'string') return false;
  if (!validId(body.clusterId)) return false;

  if (body.action === 'assignVisit') {
    return (
      typeof body.assignedTo === 'string' &&
      body.assignedTo.trim().length > 0 &&
      body.assignedTo.length <= 200 &&
      typeof body.visitAt === 'string' &&
      !Number.isNaN(Date.parse(body.visitAt))
    );
  }
  if (body.action === 'recordLab') {
    return typeof body.result === 'string' && body.result.trim().length > 0 && body.result.length <= 2000;
  }
  if (body.action === 'closeCase') {
    return body.reason === undefined || (typeof body.reason === 'string' && body.reason.length <= 1000);
  }
  if (body.action === 'sendAdvisory') {
    return (
      typeof body.messageTe === 'string' &&
      body.messageTe.trim().length > 0 &&
      body.messageTe.length <= 2000 &&
      /[\u0C00-\u0C7F]/.test(body.messageTe)
    );
  }
  return false;
}

function csvCell(value) {
  const normalized =
    value && typeof value.toDate === 'function'
      ? value.toDate().toISOString()
      : value instanceof Date
        ? value.toISOString()
        : value;
  const text = normalized === null || normalized === undefined ? '' : String(normalized);
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function casesToCsv(cases) {
  const rows = [
    ['clusterId', 'status', 'assignedTo', 'visitAt', 'labResults', 'closedAt', 'closeReason', 'updatedAt'],
    ...cases.map((item) => [
      item.clusterId,
      item.status,
      item.assignedTo,
      item.visitAt,
      Array.isArray(item.labResults)
        ? item.labResults.map((result) => result.result).join('; ')
        : '',
      item.closedAt,
      item.closeReason,
      item.updatedAt,
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

module.exports = {
  OFFICER_ROLES,
  casesToCsv,
  hasRole,
  validId,
  validateReport,
  validateReading,
  validateWorkflowAction,
};
