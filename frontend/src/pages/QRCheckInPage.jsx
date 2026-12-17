import React, { useCallback, useEffect, useState } from 'react';
import { QrCode, CheckCircle2, AlertTriangle, Hash, ShieldCheck } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import QRScannerBox from '../components/QRScannerBox';
import StatusBadge from '../components/StatusBadge';
import QRPassModal from '../components/QRPassModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { attendanceAPI, registrationAPI, workshopAPI } from '../services/api';

const QRCheckInPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  // Admin state
  const [workshops, setWorkshops] = useState([]);
  const [selectedWorkshop, setSelectedWorkshop] = useState('all');
  const [manualCheckInId, setManualCheckInId] = useState('');
  const [recentCheckIns, setRecentCheckIns] = useState([]);
  const [scanResult, setScanResult] = useState(null);
  const [processing, setProcessing] = useState(false);

  // Student self-check-in state
  const [myApprovedRegs, setMyApprovedRegs] = useState([]);
  const [venueCodes, setVenueCodes] = useState({});
  const [activePass, setActivePass] = useState(null);

  const loadAdminData = useCallback(async () => {
    try {
      const [wsRes, attRes] = await Promise.all([
        workshopAPI.getAll(),
        attendanceAPI.getList(selectedWorkshop),
      ]);
      setWorkshops(wsRes.data.workshops || []);
      setRecentCheckIns((attRes.data.attendance || []).slice(0, 8));
    } catch {
      // Handled gracefully
    }
  }, [selectedWorkshop]);

  const loadStudentData = useCallback(async () => {
    try {
      const { data } = await registrationAPI.getMy();
      setMyApprovedRegs(
        (data.registrations || []).filter((r) => r.status === 'approved')
      );
    } catch {
      showToast('Failed to load approved passes.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    } else if (user?.role === 'student') {
      loadStudentData();
    }
  }, [user?.role, loadAdminData, loadStudentData]);

  const processCheckIn = async ({ qrData, checkInId }) => {
    setProcessing(true);
    setScanResult(null);
    try {
      const { data } = await attendanceAPI.checkIn({
        qrData,
        checkInId,
        workshopId: selectedWorkshop,
      });
      setScanResult({
        type: 'success',
        message: data.message,
        attendance: data.attendance,
      });
      showToast(data.message, 'success');
      setManualCheckInId('');
      loadAdminData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Check-in verification failed.';
      setScanResult({ type: 'error', message: msg });
      showToast(msg, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleManualIdSubmit = (e) => {
    e.preventDefault();
    if (!manualCheckInId.trim()) return;
    processCheckIn({ checkInId: manualCheckInId.trim() });
  };

  const handleStudentSelfCheckIn = async (reg) => {
    const code = venueCodes[reg._id] || '';
    if (!code.trim()) {
      showToast('Please enter the workshop venue code announced by the organizer.', 'warning');
      return;
    }
    setProcessing(true);
    try {
      const { data } = await attendanceAPI.checkIn({
        checkInId: reg.checkInId,
        workshopCode: code.trim(),
      });
      showToast(data.message, 'success');
      loadStudentData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Check-in failed.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  if (user?.role === 'student') {
    return (
      <DashboardLayout
        title="Workshop Check-in"
        subtitle="Present your QR pass at the venue or check in using the active session code"
      >
        <div className="space-y-6">
          {myApprovedRegs.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {myApprovedRegs.map((reg) => (
                <div key={reg._id} className="card-surface p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 font-display">
                        {reg.workshop?.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {reg.workshop?.venue} • Check-in ID:{' '}
                        <span className="font-bold text-blue-700">{reg.checkInId}</span>
                      </p>
                    </div>
                    <StatusBadge status={reg.isCheckedIn ? 'present' : 'approved'} />
                  </div>

                  {reg.isCheckedIn ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3 text-sm text-emerald-800">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                      <div>
                        <p className="font-semibold">Checked In Successfully</p>
                        <p className="text-xs">
                          Recorded at {new Date(reg.attendance?.checkedInAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 rounded-xl bg-slate-50 border border-slate-200 p-4">
                      <label className="block text-xs font-semibold text-slate-700">
                        Self Check-in with Venue Code (e.g., WS-MERN)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={venueCodes[reg._id] || ''}
                          onChange={(e) =>
                            setVenueCodes((prev) => ({ ...prev, [reg._id]: e.target.value }))
                          }
                          placeholder="Enter venue code"
                          className="input-field uppercase"
                        />
                        <button
                          onClick={() => handleStudentSelfCheckIn(reg)}
                          disabled={processing}
                          className="btn-primary shrink-0"
                        >
                          Check In
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => setActivePass(reg)}
                    className="btn-secondary w-full"
                  >
                    <QrCode className="h-4 w-4" />
                    Show QR Pass to Organizer
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="card-surface p-12 text-center text-slate-500">
              You don&apos;t have any approved workshop registrations yet. Once an organizer
              approves your registration, your QR pass will appear here.
            </div>
          )}
        </div>

        {activePass && (
          <QRPassModal registration={activePass} onClose={() => setActivePass(null)} />
        )}
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="QR Check-in Scanner"
      subtitle="Scan approved student QR passes or enter Check-in IDs for instant verification"
    >
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-5">
          <div className="card-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-blue-600" />
                QR Scanner &amp; Validator
              </h2>
              <select
                value={selectedWorkshop}
                onChange={(e) => setSelectedWorkshop(e.target.value)}
                className="input-field w-auto py-1.5 text-xs"
              >
                <option value="all">All Workshops</option>
                {workshops.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.title}
                  </option>
                ))}
              </select>
            </div>

            <QRScannerBox
              onScanSuccess={(decoded) => processCheckIn({ qrData: decoded })}
              onScanError={(err) => showToast(err, 'warning')}
            />

            <form onSubmit={handleManualIdSubmit} className="pt-3 border-t border-slate-100">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Or Verify by Check-in ID (e.g., EVT-A1B2C3)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Hash className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={manualCheckInId}
                    onChange={(e) => setManualCheckInId(e.target.value)}
                    placeholder="EVT-XXXXXX"
                    className="input-field pl-10 uppercase"
                  />
                </div>
                <button type="submit" disabled={processing} className="btn-primary">
                  {processing ? 'Checking...' : 'Verify & Check In'}
                </button>
              </div>
            </form>
          </div>

          {scanResult && (
            <div
              className={`rounded-2xl border p-4 flex items-start gap-3 ${
                scanResult.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {scanResult.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="text-sm">
                <p className="font-bold">{scanResult.message}</p>
                {scanResult.attendance && (
                  <p className="mt-1 text-xs opacity-85">
                    {scanResult.attendance.student?.studentId} •{' '}
                    {scanResult.attendance.workshop?.title} •{' '}
                    {new Date(scanResult.attendance.checkedInAt).toLocaleTimeString()}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 card-surface p-6">
          <h2 className="text-base font-bold text-slate-900 font-display mb-4">
            Recent Verified Check-ins
          </h2>
          {recentCheckIns.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {recentCheckIns.map((item) => (
                <div key={item._id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.student?.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.student?.studentId} • {item.workshop?.title}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={item.status} />
                    <p className="text-[11px] text-slate-400 mt-1">
                      {new Date(item.checkedInAt).toLocaleTimeString()} ({item.checkInMethod})
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">
              No check-ins recorded yet for this selection.
            </p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default QRCheckInPage;
