import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Calendar, MapPin, Users, KeyRound } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { mentorAPI, workshopAPI } from '../services/api';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Full-Stack Development',
  date: '',
  startTime: '09:30 AM',
  endTime: '04:00 PM',
  venue: '',
  capacity: 50,
  status: 'upcoming',
  mentor: '',
  tags: '',
  checkInCode: '',
};

const WorkshopManagementPage = () => {
  const { showToast } = useToast();

  const [workshops, setWorkshops] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [wsRes, mentorRes] = await Promise.all([
        workshopAPI.getAll(),
        mentorAPI.getAll(),
      ]);
      setWorkshops(wsRes.data.workshops || []);
      setMentors(mentorRes.data.mentors || []);
    } catch {
      showToast('Failed to load workshops.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (ws) => {
    setEditingId(ws._id);
    setForm({
      title: ws.title || '',
      description: ws.description || '',
      category: ws.category || 'Full-Stack Development',
      date: ws.date ? new Date(ws.date).toISOString().split('T')[0] : '',
      startTime: ws.startTime || '',
      endTime: ws.endTime || '',
      venue: ws.venue || '',
      capacity: ws.capacity || 50,
      status: ws.status || 'upcoming',
      mentor: ws.mentor?._id || '',
      tags: (ws.tags || []).join(', '),
      checkInCode: ws.checkInCode || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await workshopAPI.update(editingId, form);
        showToast('Workshop updated successfully.', 'success');
      } else {
        await workshopAPI.create(form);
        showToast('Workshop created successfully.', 'success');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save workshop.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}" and all its registrations/attendance records?`)) {
      return;
    }
    try {
      await workshopAPI.remove(id);
      showToast('Workshop deleted.', 'success');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  return (
    <DashboardLayout
      title="Workshop Management"
      subtitle="Create, schedule, edit, and assign mentors to campus workshops"
      actions={
        <button onClick={openCreateModal} className="btn-primary py-2 text-xs sm:text-sm">
          <Plus className="h-4 w-4" />
          New Workshop
        </button>
      }
    >
      {loading ? (
        <div className="card-surface h-64 animate-pulse bg-slate-100" />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Workshop</th>
                  <th className="px-5 py-3.5 font-semibold">Schedule &amp; Venue</th>
                  <th className="px-5 py-3.5 font-semibold">Mentor</th>
                  <th className="px-5 py-3.5 font-semibold">Seats</th>
                  <th className="px-5 py-3.5 font-semibold">Venue Code</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workshops.map((ws) => (
                  <tr key={ws._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">{ws.title}</p>
                      <p className="text-xs text-blue-600 font-medium">{ws.category}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {new Date(ws.date).toLocaleDateString()} • {ws.startTime}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {ws.venue}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-700">
                      {ws.mentor?.user?.name || 'Unassigned'}
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                        <Users className="h-3.5 w-3.5 text-blue-600" />
                        {ws.stats?.approvedCount ?? 0} / {ws.capacity}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-mono font-semibold text-slate-700">
                        <KeyRound className="h-3 w-3 text-blue-600" />
                        {ws.checkInCode || '-'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={ws.status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(ws)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition"
                          title="Edit Workshop"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(ws._id, ws.title)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition"
                          title="Delete Workshop"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-bold text-slate-900 font-display">
                {editingId ? 'Edit Workshop' : 'Create New Workshop'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Workshop Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="input-field"
                  placeholder="Full-Stack MERN Bootcamp"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="input-field"
                  >
                    <option value="Full-Stack Development">Full-Stack Development</option>
                    <option value="AI & Machine Learning">AI &amp; Machine Learning</option>
                    <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
                    <option value="UI/UX Design">UI/UX Design</option>
                    <option value="Cybersecurity">Cybersecurity</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Mentor
                  </label>
                  <select
                    value={form.mentor}
                    onChange={(e) => setForm({ ...form, mentor: e.target.value })}
                    className="input-field"
                  >
                    <option value="">-- Select Mentor --</option>
                    {mentors.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.user?.name} ({m.specialization})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Venue *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    className="input-field"
                    placeholder="Cybernaut Lab A"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Capacity *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="input-field"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Venue Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.checkInCode}
                    onChange={(e) => setForm({ ...form, checkInCode: e.target.value })}
                    className="input-field uppercase"
                    placeholder="Auto-generated"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    className="input-field"
                    placeholder="React, Node, MongoDB"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editingId ? 'Update Workshop' : 'Create Workshop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default WorkshopManagementPage;
