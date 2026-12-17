import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, ArrowRight, UserCheck } from 'lucide-react';
import StatusBadge from './StatusBadge';

const WorkshopCard = ({ workshop, actionSlot }) => {
  const formattedDate = workshop.date
    ? new Date(workshop.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'TBA';

  const approvedCount = workshop.stats?.approvedCount ?? 0;
  const seatsRemaining = workshop.stats?.seatsRemaining ?? workshop.capacity;
  const fillPercent = Math.min(100, Math.round((approvedCount / (workshop.capacity || 1)) * 100));

  return (
    <div className="card-surface flex flex-col justify-between overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
            {workshop.category}
          </span>
          <StatusBadge status={workshop.status} />
        </div>

        <h3 className="text-lg font-bold text-slate-900 line-clamp-2 font-display">
          {workshop.title}
        </h3>
        <p className="mt-2 text-sm text-slate-600 line-clamp-2">{workshop.description}</p>

        <div className="mt-4 space-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-600 shrink-0" />
            <span>{formattedDate}</span>
            <span className="text-slate-300">•</span>
            <Clock className="h-4 w-4 text-blue-600 shrink-0" />
            <span>
              {workshop.startTime} – {workshop.endTime}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-blue-600 shrink-0" />
            <span className="truncate">{workshop.venue}</span>
          </div>
          {workshop.mentor?.user?.name && (
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-blue-600 shrink-0" />
              <span>Mentor: {workshop.mentor.user.name}</span>
            </div>
          )}
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="flex items-center gap-1 font-medium text-slate-600">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              {approvedCount}/{workshop.capacity} seats filled
            </span>
            <span className="font-semibold text-blue-600">{seatsRemaining} left</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-500 transition-all"
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 flex items-center justify-between gap-2">
        <Link
          to={`/workshops/${workshop._id}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
        >
          View Details <ArrowRight className="h-4 w-4" />
        </Link>
        {actionSlot}
      </div>
    </div>
  );
};

export default WorkshopCard;
