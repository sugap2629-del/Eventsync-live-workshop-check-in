import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Users, UserCheck, Percent, FileCheck2, X } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { mentorAPI } from '../services/api';

const MentorDashboardPage = () => {
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    projectTitle: '',
    progressPercentage: 50,
    status: 'Reviewed',
    remarks: '',
  });
  const [saving, setSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await mentorAPI.getDashboard();
      setData(res.data);
    } catch {
      showToast('Failed to load mentor dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const openReviewModal = (item) => {
    setReviewTarget(item);
    setReviewForm({
      projectTitle: item.projectReview?.projectTitle || `${item.workshop?.title} Project`,
      progressPercentage: item.projectReview?.progressPercentage ?? 50,
      status: item.projectReview?.status || 'Reviewed',
      remarks: item.projectReview?.remarks || '',
    });
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSaving(true);
    try {
      await mentorAPI.saveReview({
        workshopId: reviewTarget.workshop?._id,
        studentId: reviewTarget.student?._id,
        ...reviewForm,
      });
      showToast('Project review saved successfully!', 'success');
      setReviewTarget(null);
      loadDashboard();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save project review.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const summary = data?.summary || {};

  return (
    <DashboardLayout
      title="Mentor Portal"
      subtitle={
        data?.mentor
          ? `${data.mentor.designation} • ${data.mentor.specialization}`
          : 'Monitor assigned workshops, attendance, and student project implementation'
      }
    >
      {loading ? (
        <div className="card-surface h-80 animate-pulse bg-slate-100" />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Assigned Workshops"
              value={summary.assignedWorkshopsCount ?? 0}
              icon={BookOpen}
              color="blue"
            />
            <StatCard
              title="Approved Students"
              value={summary.approvedStudents ?? 0}
              subtitle={`${summary.pendingApprovals ?? 0} pending`}
              icon={Users}
              color="cyan"
            />
            <StatCard
              title="Present Students"
              value={summary.presentStudents ?? 0}
              icon={UserCheck}
              color="emerald"
            />
            <StatCard
              title="Attendance Rate"
              value={`${summary.attendanceRate ?? 0}%`}
              subtitle={`${summary.reviewedProjects ?? 0} project reviews`}
              icon={Percent}
              color="indigo"
            />
          </div>

          {/* Assigned Workshops */}
          <div className="card-surface p-6">
            <h2 className="text-lg font-bold text-slate-900 font-display mb-4">
              Assigned Workshops
            </h2>
            {data?.assignedWorkshops?.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {data.assignedWorkshops.map((ws) => (
                  <div
                    key={ws._id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-blue-600">{ws.category}</span>
                      <StatusBadge status={ws.status} />
                    </div>
                    <h3 className="font-bold text-slate-900">{ws.title}</h3>
                    <p className="text-xs text-slate-600">
                      {new Date(ws.date).toLocaleDateString()} • {ws.startTime} – {ws.endTime} •{' '}
                      {ws.venue}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No workshops assigned yet.</p>
            )}
          </div>

          {/* Student Registration, Attendance & Project Review Table */}
          <div className="card-surface overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 font-display">
                  Student Progress &amp; Project Reviews
                </h2>
                <p className="text-xs text-slate-500">
                  Track registration, attendance, and implementation progress for assigned workshops
                </p>
              </div>
            </div>

            {data?.studentProgress?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5 font-semibold">Student</th>
                      <th className="px-5 py-3.5 font-semibold">Workshop</th>
                      <th className="px-5 py-3.5 font-semibold">Registration</th>
                      <th className="px-5 py-3.5 font-semibold">Attendance</th>
                      <th className="px-5 py-3.5 font-semibold">Project Progress</th>
                      <th className="px-5 py-3.5 font-semibold text-right">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.studentProgress.map((item) => (
                      <tr key={item.registrationId} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-bold text-slate-900">{item.student?.name}</p>
                          <p className="text-xs text-slate-500">
                            {item.student?.studentId} • {item.student?.department}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-xs font-medium text-slate-800">
                          {item.workshop?.title}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={item.registrationStatus} />
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={item.attendanceStatus} />
                        </td>
                        <td className="px-5 py-4 min-w-[180px]">
                          {item.projectReview ? (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-800 truncate max-w-[140px]">
                                  {item.projectReview.projectTitle}
                                </span>
                                <span className="font-bold text-blue-600">
                                  {item.projectReview.progressPercentage}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-blue-600"
                                  style={{ width: `${item.projectReview.progressPercentage}%` }}
                                />
                              </div>
                              <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                                {item.projectReview.remarks}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Not reviewed yet</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() => openReviewModal(item)}
                            className="btn-secondary py-1.5 px-3 text-xs"
                          >
                            <FileCheck2 className="h-3.5 w-3.5 text-blue-600" />
                            {item.projectReview ? 'Update Review' : 'Review Project'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center text-sm text-slate-500">
                No student registrations in your assigned workshops yet.
              </div>
            )}
          </div>
        </div>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-display">
                  Review Project Report
                </h3>
                <p className="text-xs text-slate-500">
                  {reviewTarget.student?.name} • {reviewTarget.workshop?.title}
                </p>
              </div>
              <button
                onClick={() => setReviewTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  value={reviewForm.projectTitle}
                  onChange={(e) => setReviewForm({ ...reviewForm, projectTitle: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Implementation Progress ({reviewForm.progressPercentage}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={reviewForm.progressPercentage}
                    onChange={(e) =>
                      setReviewForm({
                        ...reviewForm,
                        progressPercentage: Number(e.target.value),
                      })
                    }
                    className="w-full accent-blue-600 mt-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Review Status
                  </label>
                  <select
                    value={reviewForm.status}
                    onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}
                    className="input-field"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Reviewed">Reviewed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mentor Remarks &amp; Feedback
                </label>
                <textarea
                  rows={3}
                  value={reviewForm.remarks}
                  onChange={(e) => setReviewForm({ ...reviewForm, remarks: e.target.value })}
                  placeholder="Provide implementation feedback, next steps, or score notes..."
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : 'Save Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default MentorDashboardPage;
