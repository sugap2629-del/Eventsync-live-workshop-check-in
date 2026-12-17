import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  UserCheck,
  QrCode,
  Tag,
  CheckCircle2,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import QRPassModal from '../components/QRPassModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { registrationAPI, workshopAPI } from '../services/api';

const WorkshopDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();

  const [workshop, setWorkshop] = useState(null);
  const [myReg, setMyReg] = useState(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  const loadDetails = useCallback(async () => {
    try {
      const { data } = await workshopAPI.getById(id);
      setWorkshop(data.workshop);

      if (isAuthenticated && user?.role === 'student') {
        const myRes = await registrationAPI.getMy();
        const found = (myRes.data?.registrations || []).find(
          (r) => r.workshop?._id === id
        );
        setMyReg(found || null);
      }
    } catch {
      showToast('Could not load workshop details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated, user?.role, showToast]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      await registrationAPI.register({ workshopId: id, notes });
      showToast('Successfully registered! Awaiting organizer approval.', 'success');
      loadDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Registration failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const body = loading ? (
    <div className="card-surface h-80 animate-pulse bg-slate-100" />
  ) : !workshop ? (
    <div className="card-surface p-10 text-center">
      <p className="text-slate-600">Workshop not found.</p>
      <Link to="/workshops" className="btn-primary mt-4">
        Back to Workshops
      </Link>
    </div>
  ) : (
    <div className="space-y-6">
      <Link
        to="/workshops"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Workshops
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card-surface p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {workshop.category}
            </span>
            <StatusBadge status={workshop.status} />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display">
              {workshop.title}
            </h1>
            <p className="mt-3 text-slate-600 leading-relaxed">{workshop.description}</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-sm">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-xs text-slate-500">Date</p>
                <p className="font-semibold text-slate-900">
                  {new Date(workshop.date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-xs text-slate-500">Schedule</p>
                <p className="font-semibold text-slate-900">
                  {workshop.startTime} – {workshop.endTime}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-xs text-slate-500">Venue</p>
                <p className="font-semibold text-slate-900">{workshop.venue}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <UserCheck className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-xs text-slate-500">Assigned Mentor</p>
                <p className="font-semibold text-slate-900">
                  {workshop.mentor?.user?.name || 'TBA'}
                </p>
              </div>
            </div>
          </div>

          {workshop.tags?.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <Tag className="h-4 w-4 text-slate-400" />
              {workshop.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="card-surface p-6 space-y-5 h-fit">
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-display">Enrollment &amp; Seats</h2>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-slate-600">
                <Users className="h-4 w-4 text-blue-600" />
                Approved Seats
              </span>
              <span className="font-bold text-slate-900">
                {workshop.stats?.approvedCount ?? 0} / {workshop.capacity}
              </span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((workshop.stats?.approvedCount ?? 0) / (workshop.capacity || 1)) * 100
                    )
                  )}%`,
                }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {workshop.stats?.seatsRemaining ?? workshop.capacity} seats remaining •{' '}
              {workshop.stats?.pendingCount ?? 0} pending approvals
            </p>
          </div>

          {user?.role === 'student' ? (
            myReg ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Your Status</span>
                  <StatusBadge status={myReg.status} />
                </div>
                {myReg.status === 'approved' && (
                  <>
                    <p className="text-xs text-slate-600">
                      Check-in ID:{' '}
                      <span className="font-bold text-blue-700">{myReg.checkInId}</span>
                    </p>
                    <button
                      onClick={() => setShowQrModal(true)}
                      className="btn-primary w-full"
                    >
                      <QrCode className="h-4 w-4" />
                      Open QR Pass
                    </button>
                  </>
                )}
                {myReg.status === 'pending' && (
                  <p className="text-xs text-amber-700">
                    Your registration is awaiting organizer verification. Your QR pass will unlock
                    once approved.
                  </p>
                )}
                {myReg.status === 'rejected' && (
                  <p className="text-xs text-rose-700">
                    Reason: {myReg.rejectionReason || 'Registration was declined.'}
                  </p>
                )}
                {myReg.isCheckedIn && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Attendance Verified!
                  </div>
                )}
              </div>
            ) : workshop.status === 'upcoming' || workshop.status === 'ongoing' ? (
              <form onSubmit={handleRegister} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Interest / Project Idea (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Briefly mention what you'd like to build..."
                    className="input-field"
                  />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full">
                  {submitting ? 'Submitting...' : 'Register for Workshop'}
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-500">
                Registration is closed for this {workshop.status} workshop.
              </p>
            )
          ) : !isAuthenticated ? (
            <div className="space-y-2.5">
              <Link to="/login" className="btn-primary w-full">
                Sign in as Student to Register
              </Link>
              <Link to="/register" className="btn-secondary w-full">
                Create Student Account
              </Link>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Logged in as <span className="font-semibold capitalize">{user?.role}</span>.
              Manage approvals and check-ins from your portal.
            </p>
          )}
        </div>
      </div>

      {showQrModal && (
        <QRPassModal registration={myReg} onClose={() => setShowQrModal(false)} />
      )}
    </div>
  );

  if (isAuthenticated) {
    return (
      <DashboardLayout title="Workshop Details" subtitle="Session details & enrollment">
        {body}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">{body}</div>
    </PublicLayout>
  );
};

export default WorkshopDetailsPage;
