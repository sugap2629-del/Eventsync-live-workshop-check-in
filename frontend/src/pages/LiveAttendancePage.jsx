import React, { useCallback, useEffect, useState } from 'react';
import { Activity, UserCheck, UserX, Users, Percent, Clock } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { attendanceAPI, registrationAPI, workshopAPI } from '../services/api';

const LiveAttendancePage = () => {
  const { user } = useAuth();
  const { socket, connected } = useSocket() || {};
  const { showToast } = useToast();

  const [workshops, setWorkshops] = useState([]);
  const [selectedWorkshop, setSelectedWorkshop] = useState('all');
  const [stats, setStats] = useState(null);
  const [absentStudents, setAbsentStudents] = useState([]);
  const [markingId, setMarkingId] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadLiveStats = useCallback(async () => {
    try {
      const [wsRes, statRes, regRes] = await Promise.all([
        workshopAPI.getAll(),
        attendanceAPI.getLiveStats(selectedWorkshop),
        registrationAPI.getAll({ status: 'approved', workshopId: selectedWorkshop }),
      ]);
      setWorkshops(wsRes.data.workshops || []);
      setStats(statRes.data);
      setAbsentStudents((regRes.data.registrations || []).filter((r) => !r.isCheckedIn));
    } catch {
      showToast('Failed to load live attendance metrics.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedWorkshop, showToast]);

  const handleQuickMarkPresent = async (registrationId) => {
    setMarkingId(registrationId);
    try {
      const { data } = await attendanceAPI.manualMark({ registrationId, status: 'present' });
      showToast(data.message, 'success');
      loadLiveStats();
    } catch (err) {
      showToast(err.response?.data?.message || 'Manual check-in failed.', 'error');
    } finally {
      setMarkingId(null);
    }
  };

  useEffect(() => {
    loadLiveStats();
  }, [loadLiveStats]);

  useEffect(() => {
    if (!socket) return;
    const onCheckIn = ({ attendance }) => {
      loadLiveStats();
      if (attendance?.student?.name) {
        showToast(
          `Live Check-in: ${attendance.student.name} (${attendance.workshop?.title})`,
          'info'
        );
      }
    };
    socket.on('attendance:checkin', onCheckIn);
    socket.on('dashboard:stats', loadLiveStats);
    return () => {
      socket.off('attendance:checkin', onCheckIn);
      socket.off('dashboard:stats', loadLiveStats);
    };
  }, [socket, loadLiveStats, showToast]);

  const summary = stats?.summary || {};

  return (
    <DashboardLayout
      title="Live Attendance Monitor"
      subtitle="Real-time Socket.IO attendance stream, hourly check-in velocity, and workshop turnout"
      actions={
        <div className="flex items-center gap-3">
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
              connected
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            <Activity className="h-3.5 w-3.5 animate-pulse" />
            {connected ? 'Socket Connected' : 'Reconnecting'}
          </span>
          <select
            value={selectedWorkshop}
            onChange={(e) => setSelectedWorkshop(e.target.value)}
            className="input-field w-auto py-1.5 text-xs sm:text-sm"
          >
            <option value="all">All Workshops</option>
            {workshops.map((w) => (
              <option key={w._id} value={w._id}>
                {w.title}
              </option>
            ))}
          </select>
        </div>
      }
    >
      {loading ? (
        <div className="card-surface h-80 animate-pulse bg-slate-100" />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Approved Seats"
              value={summary.approvedRegistrations ?? 0}
              icon={Users}
              color="blue"
            />
            <StatCard
              title="Present Now"
              value={summary.presentStudents ?? 0}
              icon={UserCheck}
              color="emerald"
            />
            <StatCard
              title="Absent / Not Checked In"
              value={summary.absentStudents ?? 0}
              icon={UserX}
              color="rose"
            />
            <StatCard
              title="Attendance Percentage"
              value={`${summary.attendancePercentage ?? 0}%`}
              icon={Percent}
              color="cyan"
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card-surface p-6">
              <h2 className="text-base font-bold text-slate-900 font-display mb-1">
                Workshop Turnout Comparison
              </h2>
              <p className="text-xs text-slate-500 mb-4">Present vs Absent across workshops</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.workshopChartData || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="present" name="Present" fill="#10B981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="absent" name="Absent" fill="#F43F5E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card-surface p-6">
              <h2 className="text-base font-bold text-slate-900 font-display mb-1">
                Check-in Velocity Timeline
              </h2>
              <p className="text-xs text-slate-500 mb-4">Number of check-ins per hour</p>
              <div className="h-72">
                {stats?.timelineData?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.timelineData}>
                      <defs>
                        <linearGradient id="checkInFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="checkIns"
                        name="Check-ins"
                        stroke="#2563EB"
                        strokeWidth={2.5}
                        fill="url(#checkInFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    Waiting for check-ins to plot timeline...
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card-surface p-6">
            <h2 className="text-base font-bold text-slate-900 font-display mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600" />
              Live Check-in Feed
            </h2>
            {stats?.recentCheckIns?.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {stats.recentCheckIns.map((item) => (
                  <div
                    key={item._id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {item.student?.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {item.workshop?.title}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {new Date(item.checkedInAt).toLocaleTimeString()} •{' '}
                        {item.checkInMethod?.replace('_', ' ')}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-6">
                No check-ins recorded yet.
              </p>
            )}
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                  <UserX className="h-4 w-4 text-rose-500" />
                  Approved Students Awaiting Check-in ({absentStudents.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Students approved for attendance who have not checked in yet
                </p>
              </div>
            </div>
            {absentStudents.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {absentStudents.map((reg) => (
                  <div
                    key={reg._id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {reg.student?.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {reg.workshop?.title}
                      </p>
                      <p className="text-[11px] font-mono text-blue-600 mt-0.5">
                        {reg.checkInId}
                      </p>
                    </div>
                    {user?.role === 'admin' ? (
                      <button
                        onClick={() => handleQuickMarkPresent(reg._id)}
                        disabled={markingId === reg._id}
                        className="btn-primary py-1.5 px-2.5 text-xs shrink-0"
                      >
                        {markingId === reg._id ? 'Saving...' : 'Mark Present'}
                      </button>
                    ) : (
                      <StatusBadge status="absent" />
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
                All approved students for this selection have checked in!
              </p>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default LiveAttendancePage;
