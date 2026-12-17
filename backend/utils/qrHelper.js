const crypto = require('crypto');
const QRCode = require('qrcode');

const generateCheckInCredentials = async ({ registrationId, studentId, workshopId }) => {
  const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const checkInId = `EVT-${randomSuffix}`;
  const qrToken = crypto.randomBytes(16).toString('hex');

  const payload = JSON.stringify({
    type: 'EVENTSYNC_PASS',
    registrationId: String(registrationId),
    studentId: String(studentId),
    workshopId: String(workshopId),
    checkInId,
    qrToken,
  });

  const qrCodeDataUrl = await QRCode.toDataURL(payload, {
    width: 320,
    margin: 2,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });

  return { checkInId, qrToken, qrCodeDataUrl };
};

const parseQrInput = (rawInput) => {
  if (!rawInput) return null;

  if (typeof rawInput === 'object') {
    return rawInput;
  }

  const trimmed = String(rawInput).trim();
  if (trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return null;
    }
  }

  return { checkInId: trimmed.toUpperCase() };
};

module.exports = {
  generateCheckInCredentials,
  parseQrInput,
};
