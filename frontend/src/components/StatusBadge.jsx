import React from 'react';

const BADGE_VARIANTS = {
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  reviewed: 'bg-blue-50 text-blue-700 border-blue-200',
  ongoing: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  upcoming: 'bg-blue-50 text-blue-700 border-blue-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'in progress': 'bg-amber-50 text-amber-700 border-amber-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  absent: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  'not started': 'bg-slate-100 text-slate-600 border-slate-200',
};

const StatusBadge = ({ status }) => {
  const normalized = String(status || 'unknown').toLowerCase();
  const classes = BADGE_VARIANTS[normalized] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${classes}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
};

export default StatusBadge;
