import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  Users,
  CheckCircle2,
  Clock,
  UserCheck,
  UserX,
  Percent,
  QrCode,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { attendanceAPI } from '../services/api';

const PIE_COLORS = ['#10B981', '#F43F5E', '#F59E0B'];

const AdminDashboardPage = () => {
  const { socket } = useSocket() || {};
  const { showToast } = useToast();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    try {
      const { data } = await attendanceAPI.getLiveStats();
      setStats(data);
    } catch {
      showToast('Failed to load dashboard metrics.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (!socket) return;
    const handleLiveStats = (payload) => {
      if (payload?.summary) {
        setStats(payload);
      } else {
        loadStats();
      }
    };
    socket.on('dashboard:stats', handleLiveStats);
    socket.on('attendance:checkin', () => loadStats());
    socket.on('registration:updated', () => loadStats());
    return () => {
      socket.off('dashboard:stats', handleLiveStats);
      socket.off('attendance:checkin');
      socket.off('registration:updated');
    };
  }, [socket, loadStats]);

  const summary = stats?.summary || {};
  const pieData = [
    { name: 'Present', value: summary.presentStudents || 0 },
    { name: 'Absent', value: summary.absentStudents || 0 },
    { name: 'Pending', value: summary.pendingRegistrations || 0 },
  ];

  return (
    <DashboardLayout
      title="Organizer Command Center"
      subtitle="Real-time workshop registrations, approvals, and live attendance analytics"
      actions={
        <div className="flex items-center gap-2">
          <Link to="/checkin" className="btn-primary py-2 text-xs sm:text-sm">
            <QrCode className="h-4 w-4" />
            <span className="hidden sm:inline">Launch QR Scanner</span>
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="card-surface h-28 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Workshops"
              value={summary.totalWorkshops ?? 0}
              subtitle="Active & scheduled sessions"
              icon={CalendarDays}
              color="blue"
            />
            <StatCard
              title="Total Registered"
              value={summary.totalRegisteredStudents ?? 0}
              subtitle={`${summary.approvedRegistrations ?? 0} approved • ${
                summary.pendingRegistrations ?? 0
              } pending`}
              icon={Users}
              color="cyan"
            />
            <StatCard
              title="Present Students"
              value={summary.presentStudents ?? 0}
              subtitle={`${summary.absentStudents ?? 0} approved absent`}
              icon={UserCheck}
              color="emerald"
            />
            <StatCard
              title="Attendance Rate"
              value={`${summary.attendancePercentage ?? 0}%`}
              subtitle="Present vs approved"
              icon={Percent}
              color="indigo"
            />
          </div>

          {/* Secondary Status Row */}
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              title="Approved Registrations"
              value={summary.approvedRegistrations ?? 0}
              icon={CheckCircle2}
              color="emerald"
            />
            <StatCard
              title="Pending Approvals"
              value={summary.pendingRegistrations ?? 0}
              icon={Clock}
              color="amber"
              trend={
                <Link
                  to="/admin/approvals"
                  className="text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  Review pending requests <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            <StatCard
              title="Absent Students"
              value={summary.absentStudents ?? 0}
              icon={UserX}
              color="rose"
            />
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 card-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 font-display">
                    Live Attendance by Workshop
                  </h2>
                  <p className="text-xs text-slate-500">
                    Approved seats vs verified present &amp; absent students
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                  <Activity className="h-4 w-4 animate-pulse" />
                  Live
                </span>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.workshopChartData || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="approved" name="Approved" fill="#2563EB" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="present" name="Present" fill="#10B981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="absent" name="Absent" fill="#F43F5E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 card-surface p-6 flex flex-col">
              <h2 className="text-lg font-bold text-slate-900 font-display">
                Attendance Distribution
              </h2>
              <p className="text-xs text-slate-500 mb-2">
                Real-time breakdown across all registrations
              </p>
              <div className="h-64 w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={4}
                    >
                      {pieData.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Check-in Activity */}
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 font-display">
                Recent Check-in Activity
              </h2>
              <Link
                to="/admin/live-attendance"
                className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                Open Live Feed <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {stats?.recentCheckIns?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                      <th className="pb-2.5 font-semibold">Student</th>
                      <th className="pb-2.5 font-semibold">Workshop</th>
                      <th className="pb-2.5 font-semibold">Method</th>
                      <th className="pb-2.5 font-semibold">Time</th>
                      <th className="pb-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.recentCheckIns.slice(0, 6).map((item) => (
                      <tr key={item._id}>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">{item.student?.name}</p>
                          <p className="text-xs text-slate-500">{item.student?.studentId}</p>
                        </td>
                        <td className="py-3 pr-3 text-slate-700">{item.workshop?.title}</td>
                        <td className="py-3 pr-3 text-xs uppercase text-slate-500">
                          {item.checkInMethod?.replace('_', ' ')}
                        </td>
                        <td className="py-3 pr-3 text-xs text-slate-500">
                          {new Date(item.checkedInAt).toLocaleString()}
                        </td>
                        <td className="py-3">
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-6 text-center">No check-in activity yet.</p>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminDashboardPage;
