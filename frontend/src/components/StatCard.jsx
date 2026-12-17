import React from 'react';

const COLOR_STYLES = {
  blue: 'bg-blue-50 text-blue-600 border-blue-100',
  cyan: 'bg-sky-50 text-sky-600 border-sky-100',
  emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  amber: 'bg-amber-50 text-amber-600 border-amber-100',
  rose: 'bg-rose-50 text-rose-600 border-rose-100',
  indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
};

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'blue', trend }) => {
  return (
    <div className="card-surface p-5 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 font-display">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`rounded-xl border p-2.5 ${COLOR_STYLES[color] || COLOR_STYLES.blue}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-3 pt-3 border-t border-slate-100 text-xs font-medium text-slate-600">
          {trend}
        </div>
      )}
    </div>
  );
};

export default StatCard;
