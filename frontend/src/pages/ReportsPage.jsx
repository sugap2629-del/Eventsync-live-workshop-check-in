import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Users, UserCheck, UserX } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { reportAPI, workshopAPI } from '../services/api';

const ReportsPage = () => {
  const { showToast } = useToast();

  const [workshops, setWorkshops] = useState([]);
  const [workshopId, setWorkshopId] = useState('all');
  const [status, setStatus] = useState('all');
  const [report, setReport] = useState({ rows: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const [wsRes, repRes] = await Promise.all([
        workshopAPI.getAll(),
        reportAPI.getReport({ workshopId, status }),
      ]);
      setWorkshops(wsRes.data.workshops || []);
      setReport(repRes.data || { rows: [], summary: {} });
    } catch {
      showToast('Failed to load attendance report.', 'error');
    } finally {
      setLoading(false);
    }
  }, [workshopId, status, showToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleDownloadCsv = async () => {
    setDownloading(true);
    try {
      const response = await reportAPI.downloadCsv({ workshopId, status });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `eventsync-attendance-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('CSV report downloaded successfully!', 'success');
    } catch {
      showToast('Failed to download CSV report.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <DashboardLayout
      title="Attendance Reports & Export"
      subtitle="Filter workshop attendance records and export verified CSV reports"
      actions={
        <button
          onClick={handleDownloadCsv}
          disabled={downloading}
          className="btn-primary py-2 text-xs sm:text-sm"
        >
          <Download className="h-4 w-4" />
          {downloading ? 'Exporting...' : 'Download CSV Report'}
        </button>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Records"
            value={report.summary?.totalRecords ?? 0}
            icon={FileSpreadsheet}
            color="blue"
          />
          <StatCard
            title="Approved Students"
            value={report.summary?.approvedCount ?? 0}
            icon={Users}
            color="cyan"
          />
          <StatCard
            title="Present"
            value={report.summary?.presentCount ?? 0}
            icon={UserCheck}
            color="emerald"
          />
          <StatCard
            title="Absent"
            value={report.summary?.absentCount ?? 0}
            icon={UserX}
            color="rose"
          />
        </div>

        <div className="card-surface p-4 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3">
            <select
              value={workshopId}
              onChange={(e) => setWorkshopId(e.target.value)}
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
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="input-field w-auto"
            >
              <option value="all">All Statuses</option>
              <option value="present">Present Only</option>
              <option value="absent">Absent Only</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <p className="text-xs text-slate-500">
            Showing {report.rows?.length ?? 0} records
          </p>
        </div>

        <div className="card-surface overflow-hidden">
          {loading ? (
            <div className="h-64 animate-pulse bg-slate-100" />
          ) : report.rows?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5 font-semibold">Student</th>
                    <th className="px-4 py-3.5 font-semibold">Department</th>
                    <th className="px-4 py-3.5 font-semibold">Workshop</th>
                    <th className="px-4 py-3.5 font-semibold">Check-in ID</th>
                    <th className="px-4 py-3.5 font-semibold">Registration</th>
                    <th className="px-4 py-3.5 font-semibold">Attendance</th>
                    <th className="px-4 py-3.5 font-semibold">Checked In At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.rows.map((row) => (
                    <tr key={row.registrationId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{row.studentName}</p>
                        <p className="text-xs text-slate-500">
                          {row.studentId} • {row.email}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{row.department}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900">{row.workshopTitle}</p>
                        <p className="text-xs text-slate-500">{row.workshopDate}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-blue-700">
                        {row.checkInId}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={row.registrationStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={row.attendanceStatus} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">{row.checkedInAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              No report records match the selected filters.
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ReportsPage;
