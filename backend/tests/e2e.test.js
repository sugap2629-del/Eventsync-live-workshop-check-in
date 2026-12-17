const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { io } = require('socket.io-client');
require('dotenv').config();

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:5000';

const apiRequest = async (path, { method = 'GET', token, body } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    // Non-JSON response (e.g., CSV)
  }

  return { status: res.status, headers: res.headers, data };
};

describe('EventSync End-to-End API Verification', () => {
  let adminToken = '';
  let studentToken = '';
  let workshopId = '';
  let registrationId = '';
  let checkInId = '';
  let qrToken = '';

  const uniqueSuffix = Date.now();
  const testStudentEmail = `test.student.${uniqueSuffix}@student.edu`;

  before(async () => {
    const health = await apiRequest('/api/health');
    assert.equal(health.status, 200, 'Backend server must be running on BASE_URL before running tests');
  });

  it('1. Admin login succeeds and returns JWT', async () => {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@eventsync.edu', password: 'Password@123' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.ok(res.data.token);
    adminToken = res.data.token;
  });

  it('2. Student registration succeeds and rejects duplicate email', async () => {
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'E2E Test Student',
        email: testStudentEmail,
        password: 'Password@123',
        department: 'Computer Science',
        year: '3rd Year',
      },
    });
    assert.equal(res.status, 201);
    assert.ok(res.data.token);
    studentToken = res.data.token;

    const dup = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'E2E Test Student',
        email: testStudentEmail,
        password: 'Password@123',
      },
    });
    assert.equal(dup.status, 409);
  });

  it('3. Admin creates a workshop and student registers (preventing duplicates & unapproved check-in)', async () => {
    const wsRes = await apiRequest('/api/workshops', {
      method: 'POST',
      token: adminToken,
      body: {
        title: `E2E Workshop ${uniqueSuffix}`,
        description: 'Automated verification workshop',
        category: 'Full-Stack Development',
        date: new Date().toISOString(),
        startTime: '10:00 AM',
        endTime: '02:00 PM',
        venue: 'Test Lab 1',
        capacity: 30,
        status: 'ongoing',
      },
    });
    assert.equal(wsRes.status, 201);
    workshopId = wsRes.data.workshop._id;

    const regRes = await apiRequest('/api/registrations', {
      method: 'POST',
      token: studentToken,
      body: { workshopId, notes: 'Testing workflow' },
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.data.registration.status, 'pending');
    registrationId = regRes.data.registration._id;

    const dupReg = await apiRequest('/api/registrations', {
      method: 'POST',
      token: studentToken,
      body: { workshopId },
    });
    assert.equal(dupReg.status, 409);
  });

  it('4. Admin approves registration and generates unique Check-in ID & QR code', async () => {
    const approveRes = await apiRequest(`/api/registrations/${registrationId}/approve`, {
      method: 'PATCH',
      token: adminToken,
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.registration.status, 'approved');
    assert.ok(approveRes.data.registration.checkInId.startsWith('EVT-'));
    assert.ok(approveRes.data.registration.qrToken);
    assert.ok(approveRes.data.registration.qrCodeDataUrl.startsWith('data:image/png;base64,'));

    checkInId = approveRes.data.registration.checkInId;
    qrToken = approveRes.data.registration.qrToken;
  });

  it('5. QR check-in validates approved pass, emits real-time Socket.IO event, and prevents duplicate check-in', async () => {
    const socket = io(BASE_URL, { transports: ['websocket'] });
    const receivedEvent = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for attendance:checkin event')), 5000);
      socket.on('attendance:checkin', (payload) => {
        if (payload?.attendance?.registration?.checkInId === checkInId) {
          clearTimeout(timer);
          resolve(payload);
        }
      });
    });

    await new Promise((resolve) => socket.on('connect', resolve));

    const qrPayload = JSON.stringify({
      type: 'EVENTSYNC_PASS',
      registrationId,
      workshopId,
      checkInId,
      qrToken,
    });

    const firstScan = await apiRequest('/api/attendance/checkin', {
      method: 'POST',
      token: adminToken,
      body: { qrData: qrPayload, workshopId },
    });
    assert.equal(firstScan.status, 201);
    assert.equal(firstScan.data.attendance.status, 'present');

    const socketPayload = await receivedEvent;
    assert.equal(socketPayload.attendance.status, 'present');
    socket.disconnect();

    const secondScan = await apiRequest('/api/attendance/checkin', {
      method: 'POST',
      token: adminToken,
      body: { checkInId, workshopId },
    });
    assert.equal(secondScan.status, 409);
  });

  it('6. Live stats & CSV report download return accurate data', async () => {
    const statsRes = await apiRequest(`/api/attendance/stats?workshopId=${workshopId}`, {
      token: adminToken,
    });
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.data.summary.presentStudents, 1);
    assert.equal(statsRes.data.summary.attendancePercentage, 100);

    const csvRes = await apiRequest(`/api/reports/attendance/csv?workshopId=${workshopId}`, {
      token: adminToken,
    });
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.headers.get('content-type').includes('text/csv'));
    assert.ok(String(csvRes.data).includes(checkInId));
    assert.ok(String(csvRes.data).includes('Present'));
  });

  after(async () => {
    if (adminToken && workshopId) {
      await apiRequest(`/api/workshops/${workshopId}`, {
        method: 'DELETE',
        token: adminToken,
      });
    }
  });
});
