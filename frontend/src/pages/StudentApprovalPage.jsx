import React, { useCallback, useEffect, useState } from 'react';
import { Check, X, QrCode, Search, UserCheck } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import QRPassModal from '../components/QRPassModal';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { attendanceAPI, registrationAPI, workshopAPI } from '../services/api';

const StudentApprovalPage = () => {
  const { socket } = useSocket() || {};
  const { showToast } = useToast();

  const [registrations, setRegistrations] = useState([]);
  const [workshops, setWorkshops] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [workshopFilter, setWorkshopFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [qrModalReg, setQrModalReg] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [regRes, wsRes] = await Promise.all([
        registrationAPI.getAll({
          status: statusFilter,
          workshopId: workshopFilter,
          search,
        }),
        workshopAPI.getAll(),
      ]);
      setRegistrations(regRes.data.registrations || []);
      setWorkshops(wsRes.data.workshops || []);
    } catch {
      showToast('Failed to load registrations.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, workshopFilter, search, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    socket.on('registration:updated', loadData);
    socket.on('attendance:checkin', loadData);
    return () => {
      socket.off('registration:updated', loadData);
      socket.off('attendance:checkin', loadData);
    };
  }, [socket, loadData]);

  const handleApprove = async (id) => {
    setBusyId(id);
    try {
      const { data } = await registrationAPI.approve(id);
      showToast(data.message || 'Student approved and QR generated.', 'success');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Approval failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget._id);
    try {
      await registrationAPI.reject(rejectTarget._id, rejectReason);
      showToast('Registration rejected.', 'info');
      setRejectTarget(null);
      setRejectReason('');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Rejection failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleManualMark = async (reg) => {
    setBusyId(reg._id);
    try {
      const { data } = await attendanceAPI.manualMark({
        registrationId: reg._id,
        status: 'present',
      });
      showToast(data.message, 'success');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Manual check-in failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout
      title="Student Registration Approvals"
      subtitle="Verify student enrollments, generate QR check-in passes, or mark manual attendance"
    >
      <div className="space-y-6">
        <div className="card-surface p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name, email, roll ID, or Check-in ID..."
              className="input-field pl-10"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              value={workshopFilter}
              onChange={(e) => setWorkshopFilter(e.target.value)}
              className="input-field w-auto"
            >
              <option value="all">All Workshops</option>
              {workshops.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.title}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field w-auto"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        <div className="card-surface overflow-hidden">
          {loading ? (
            <div className="h-64 animate-pulse bg-slate-100" />
          ) : registrations.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Student</th>
                    <th className="px-5 py-3.5 font-semibold">Workshop</th>
                    <th className="px-5 py-3.5 font-semibold">Check-in ID</th>
                    <th className="px-5 py-3.5 font-semibold">Registration</th>
                    <th className="px-5 py-3.5 font-semibold">Attendance</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registrations.map((reg) => (
                    <tr key={reg._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{reg.student?.name}</p>
                        <p className="text-xs text-slate-500">
                          {reg.student?.studentId} • {reg.student?.department}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">{reg.workshop?.title}</p>
                        {reg.notes && (
                          <p className="text-xs text-slate-500 truncate max-w-xs">{reg.notes}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs font-bold text-blue-700">
                        {reg.checkInId || '—'}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={reg.status} />
                      </td>
                      <td className="px-5 py-4">
                        {reg.isCheckedIn ? (
                          <StatusBadge status="present" />
                        ) : reg.status === 'approved' ? (
                          <StatusBadge status="absent" />
                        ) : (
                          <span className="text-xs text-slate-400">N/A</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {reg.status !== 'approved' && (
                            <button
                              onClick={() => handleApprove(reg._id)}
                              disabled={busyId === reg._id}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-60"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </button>
                          )}
                          {reg.status === 'pending' && (
                            <button
                              onClick={() => setRejectTarget(reg)}
                              disabled={busyId === reg._id}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 transition disabled:opacity-60"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          )}
                          {reg.status === 'approved' && (
                            <>
                              <button
                                onClick={() => setQrModalReg(reg)}
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                                title="View QR Pass"
                              >
                                <QrCode className="h-4 w-4" />
                              </button>
                              {!reg.isCheckedIn && (
                                <button
                                  onClick={() => handleManualMark(reg)}
                                  disabled={busyId === reg._id}
                                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                                  title="Manually Mark Present"
                                >
                                  <UserCheck className="h-3.5 w-3.5" />
                                  Mark Present
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center text-sm text-slate-500">
              No student registrations match the selected filters.
            </div>
          )}
        </div>
      </div>

      {qrModalReg && (
        <QRPassModal registration={qrModalReg} onClose={() => setQrModalReg(null)} />
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 font-display">
              Reject Registration
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Declining {rejectTarget.student?.name} for {rejectTarget.workshop?.title}
            </p>
            <form onSubmit={handleRejectSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Rejection
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g., Workshop capacity reached or prerequisite missing"
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === rejectTarget._id}
                  className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentApprovalPage;
