import React from 'react';
import { X, Download, ShieldCheck, Calendar, MapPin, Hash } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import StatusBadge from './StatusBadge';

const QRPassModal = ({ registration, onClose }) => {
  if (!registration) return null;

  const qrPayload = JSON.stringify({
    type: 'EVENTSYNC_PASS',
    registrationId: registration._id,
    studentId: registration.student?._id || registration.student,
    workshopId: registration.workshop?._id || registration.workshop,
    checkInId: registration.checkInId,
    qrToken: registration.qrToken,
  });

  const handleDownloadQR = () => {
    if (registration.qrCodeDataUrl) {
      const link = document.createElement('a');
      link.href = registration.qrCodeDataUrl;
      link.download = `EventSync-Pass-${registration.checkInId || 'QR'}.png`;
      link.click();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-gradient-to-r from-navy-900 via-navy-800 to-blue-900 px-6 py-5 text-white flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="h-4 w-4" />
              Verified Workshop Pass
            </div>
            <h3 className="mt-1 text-lg font-bold font-display line-clamp-1">
              {registration.workshop?.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center text-center">
          <div className="rounded-2xl border-2 border-dashed border-blue-200 bg-slate-50 p-4">
            {registration.qrCodeDataUrl ? (
              <img
                src={registration.qrCodeDataUrl}
                alt={`QR Pass ${registration.checkInId}`}
                className="h-52 w-52 rounded-xl bg-white p-2 shadow-sm"
              />
            ) : (
              <div className="bg-white p-3 rounded-xl shadow-sm">
                <QRCodeSVG value={qrPayload} size={192} />
              </div>
            )}
          </div>

          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 px-4 py-2">
            <Hash className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-bold tracking-wider text-blue-900">
              {registration.checkInId}
            </span>
          </div>

          <div className="mt-4 w-full rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-left space-y-2 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-500">Approval Status</span>
              <StatusBadge status={registration.status} />
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600 shrink-0" />
              <span>
                {registration.workshop?.date
                  ? new Date(registration.workshop.date).toLocaleDateString()
                  : '-'}{' '}
                • {registration.workshop?.startTime}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-blue-600 shrink-0" />
              <span>{registration.workshop?.venue}</span>
            </div>
          </div>

          <div className="mt-5 flex w-full gap-3">
            {registration.qrCodeDataUrl && (
              <button onClick={handleDownloadQR} className="btn-primary flex-1">
                <Download className="h-4 w-4" />
                Download QR Pass
              </button>
            )}
            <button onClick={onClose} className="btn-secondary">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRPassModal;
