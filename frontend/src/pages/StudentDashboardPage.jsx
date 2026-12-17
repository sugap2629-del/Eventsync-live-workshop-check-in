import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  QrCode,
  Award,
  ArrowRight,
  Percent,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import QRPassModal from '../components/QRPassModal';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { attendanceAPI, registrationAPI, workshopAPI } from '../services/api';

const StudentDashboardPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket() || {};
  const { showToast } = useToast();

  const [registrations, setRegistrations] = useState([]);
  const [attendanceData, setAttendanceData] = useState({ summary: {}, attendance: [] });
  const [upcomingWorkshops, setUpcomingWorkshops] = useState([]);
  const [selectedPass, setSelectedPass] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const [regRes, attRes, wsRes] = await Promise.all([
        registrationAPI.getMy(),
        attendanceAPI.getMy(),
        workshopAPI.getAll(),
      ]);
      setRegistrations(regRes.data.registrations || []);
      setAttendanceData(attRes.data || { summary: {}, attendance: [] });
      setUpcomingWorkshops((wsRes.data.workshops || []).slice(0, 4));
    } catch {
      showToast('Failed to load student dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return;
    const handleUpdate = () => loadDashboard();
    socket.on('registration:updated', handleUpdate);
    socket.on('attendance:checkin', handleUpdate);
    return () => {
      socket.off('registration:updated', handleUpdate);
      socket.off('attendance:checkin', handleUpdate);
    };
  }, [socket, loadDashboard]);

  const approvedCount = registrations.filter((r) => r.status === 'approved').length;
  const pendingCount = registrations.filter((r) => r.status === 'pending').length;

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name}`}
      subtitle={`Student ID: ${user?.studentId || 'N/A'} • ${user?.department || 'Department'}`}
      actions={
        <Link to="/workshops" className="btn-primary py-2 text-xs sm:text-sm">
          Browse Workshops
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="My Registrations"
            value={registrations.length}
            subtitle={`${pendingCount} pending approval`}
            icon={CalendarDays}
            color="blue"
          />
          <StatCard
            title="Approved Passes"
            value={approvedCount}
            subtitle="Ready for QR check-in"
            icon={QrCode}
            color="cyan"
          />
          <StatCard
            title="Workshops Attended"
            value={attendanceData.summary?.attendedWorkshops ?? 0}
            subtitle="Verified check-ins"
            icon={CheckCircle2}
            color="emerald"
          />
          <StatCard
            title="Attendance Rate"
            value={`${attendanceData.summary?.attendanceRate ?? 0}%`}
            subtitle="Across approved workshops"
            icon={Percent}
            color="indigo"
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Active QR Passes & Registration Status */}
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 font-display">
                Recent Registrations &amp; QR Passes
              </h2>
              <Link
                to="/student/registrations"
                className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="h-44 animate-pulse bg-slate-100 rounded-xl" />
            ) : registrations.length > 0 ? (
              <div className="space-y-3">
                {registrations.slice(0, 4).map((reg) => (
                  <div
                    key={reg._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {reg.workshop?.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {reg.workshop?.venue} •{' '}
                        {reg.workshop?.date
                          ? new Date(reg.workshop.date).toLocaleDateString()
                          : '-'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={reg.status} />
                      {reg.status === 'approved' && (
                        <button
                          onClick={() => setSelectedPass(reg)}
                          className="btn-primary py-1.5 px-3 text-xs"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          QR Pass
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                You haven&apos;t registered for any workshops yet.{' '}
                <Link to="/workshops" className="text-blue-600 font-semibold hover:underline">
                  Explore workshops
                </Link>
              </div>
            )}
          </div>

          {/* Personal Attendance History */}
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 font-display">
                Personal Attendance History
              </h2>
              <Award className="h-5 w-5 text-blue-600" />
            </div>

            {attendanceData.attendance?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                      <th className="pb-2.5 font-semibold">Workshop</th>
                      <th className="pb-2.5 font-semibold">Method</th>
                      <th className="pb-2.5 font-semibold">Checked In</th>
                      <th className="pb-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendanceData.attendance.map((att) => (
                      <tr key={att._id}>
                        <td className="py-3 pr-2 font-medium text-slate-900">
                          {att.workshop?.title}
                        </td>
                        <td className="py-3 pr-2 text-xs uppercase text-slate-500">
                          {att.checkInMethod?.replace('_', ' ')}
                        </td>
                        <td className="py-3 pr-2 text-xs text-slate-500">
                          {new Date(att.checkedInAt).toLocaleString()}
                        </td>
                        <td className="py-3">
                          <StatusBadge status={att.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                <Clock className="mx-auto h-7 w-7 text-slate-300 mb-2" />
                No check-ins recorded yet. Show your approved QR pass at the workshop venue.
              </div>
            )}
          </div>
        </div>

        {/* Recommended Workshops */}
        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 font-display">
              Available Workshops
            </h2>
            <Link to="/workshops" className="text-xs font-semibold text-blue-600 hover:underline">
              See Full Catalog
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {upcomingWorkshops.map((ws) => (
              <Link
                key={ws._id}
                to={`/workshops/${ws._id}`}
                className="rounded-xl border border-slate-200 p-4 hover:border-blue-300 hover:bg-blue-50/30 transition"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold text-blue-600">{ws.category}</span>
                  <StatusBadge status={ws.status} />
                </div>
                <p className="font-bold text-sm text-slate-900 line-clamp-2">{ws.title}</p>
                <p className="mt-2 text-xs text-slate-500">{ws.venue}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {selectedPass && (
        <QRPassModal registration={selectedPass} onClose={() => setSelectedPass(null)} />
      )}
    </DashboardLayout>
  );
};

export default StudentDashboardPage;
