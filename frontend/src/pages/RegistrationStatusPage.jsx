import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode, CheckCircle2, Clock, XCircle, Calendar, MapPin } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import QRPassModal from '../components/QRPassModal';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { registrationAPI } from '../services/api';

const RegistrationStatusPage = () => {
  const { socket } = useSocket() || {};
  const { showToast } = useToast();

  const [registrations, setRegistrations] = useState([]);
  const [selectedPass, setSelectedPass] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadRegistrations = useCallback(async () => {
    try {
      const { data } = await registrationAPI.getMy();
      setRegistrations(data.registrations || []);
    } catch {
      showToast('Failed to load registration status.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = () => {
      loadRegistrations();
    };
    socket.on('registration:updated', onUpdate);
    socket.on('attendance:checkin', onUpdate);
    return () => {
      socket.off('registration:updated', onUpdate);
      socket.off('attendance:checkin', onUpdate);
    };
  }, [socket, loadRegistrations]);

  return (
    <DashboardLayout
      title="Registration Status & QR Passes"
      subtitle="Track organizer approvals and access your unique check-in QR codes"
      actions={
        <Link to="/workshops" className="btn-primary py-2 text-xs sm:text-sm">
          Register New Workshop
        </Link>
      }
    >
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="card-surface h-48 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : registrations.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2">
          {registrations.map((reg) => (
            <div key={reg._id} className="card-surface p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-blue-600">
                      {reg.workshop?.category}
                    </span>
                    <h3 className="mt-1 text-lg font-bold text-slate-900 font-display">
                      {reg.workshop?.title}
                    </h3>
                  </div>
                  <StatusBadge status={reg.status} />
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-blue-600" />
                    <span>
                      {reg.workshop?.date
                        ? new Date(reg.workshop.date).toLocaleDateString()
                        : '-'}{' '}
                      • {reg.workshop?.startTime} – {reg.workshop?.endTime}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-blue-600" />
                    <span>{reg.workshop?.venue}</span>
                  </div>
                </div>

                {reg.status === 'approved' && (
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-blue-600">
                        Unique Check-in ID
                      </p>
                      <p className="text-base font-extrabold tracking-wider text-slate-900">
                        {reg.checkInId}
                      </p>
                    </div>
                    {reg.qrCodeDataUrl && (
                      <img
                        src={reg.qrCodeDataUrl}
                        alt="QR thumbnail"
                        className="h-14 w-14 rounded-lg border border-slate-200 bg-white p-1"
                      />
                    )}
                  </div>
                )}

                {reg.status === 'pending' && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    <Clock className="h-4 w-4 shrink-0" />
                    Waiting for organizer approval. Your QR pass appears automatically once approved.
                  </div>
                )}

                {reg.status === 'rejected' && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <XCircle className="h-4 w-4 shrink-0" />
                    <span>{reg.rejectionReason || 'Registration was declined by the organizer.'}</span>
                  </div>
                )}

                {reg.projectReview && (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        Mentor Review: {reg.projectReview.projectTitle}
                      </span>
                      <span className="font-bold text-blue-600">
                        {reg.projectReview.progressPercentage}%
                      </span>
                    </div>
                    {reg.projectReview.remarks && (
                      <p className="text-xs text-slate-600">{reg.projectReview.remarks}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                {reg.isCheckedIn ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Checked in at {new Date(reg.attendance?.checkedInAt).toLocaleTimeString()}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">
                    Applied {new Date(reg.createdAt).toLocaleDateString()}
                  </span>
                )}

                {reg.status === 'approved' && (
                  <button
                    onClick={() => setSelectedPass(reg)}
                    className="btn-primary py-2 px-3.5 text-xs"
                  >
                    <QrCode className="h-4 w-4" />
                    View QR Pass
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card-surface p-12 text-center">
          <p className="text-slate-600">You have no workshop registrations yet.</p>
          <Link to="/workshops" className="btn-primary mt-4">
            Explore Workshops
          </Link>
        </div>
      )}

      {selectedPass && (
        <QRPassModal registration={selectedPass} onClose={() => setSelectedPass(null)} />
      )}
    </DashboardLayout>
  );
};

export default RegistrationStatusPage;
