import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardCheck,
  QrCode,
  Activity,
  FileSpreadsheet,
  Users,
  Award,
  CheckSquare,
  LogOut,
  Zap,
  X,
  Home,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const ROLE_LINKS = {
  student: [
    { to: '/student/dashboard', label: 'Student Dashboard', icon: LayoutDashboard },
    { to: '/workshops', label: 'Browse Workshops', icon: CalendarDays },
    { to: '/student/registrations', label: 'Registration & QR Pass', icon: ClipboardCheck },
    { to: '/checkin', label: 'Workshop Check-in', icon: QrCode },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    { to: '/admin/workshops', label: 'Workshop Management', icon: CalendarDays },
    { to: '/admin/approvals', label: 'Student Approvals', icon: CheckSquare },
    { to: '/checkin', label: 'QR Check-in Scanner', icon: QrCode },
    { to: '/admin/live-attendance', label: 'Live Attendance', icon: Activity },
    { to: '/admin/reports', label: 'Attendance Reports', icon: FileSpreadsheet },
  ],
  mentor: [
    { to: '/mentor/dashboard', label: 'Mentor Dashboard', icon: LayoutDashboard },
    { to: '/workshops', label: 'All Workshops', icon: CalendarDays },
    { to: '/admin/live-attendance', label: 'Live Attendance', icon: Activity },
    { to: '/admin/reports', label: 'Reports & Export', icon: FileSpreadsheet },
  ],
};

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { connected } = useSocket() || {};
  const navigate = useNavigate();

  const links = ROLE_LINKS[user?.role] || ROLE_LINKS.student;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-navy-900 text-slate-200 border-r border-slate-800 transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-400 text-white shadow-lg shadow-blue-600/30">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold text-white font-display">
                Event<span className="text-sky-400">Sync</span>
              </span>
              <p className="text-[10px] uppercase tracking-widest text-slate-400">
                {user?.role} portal
              </p>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-slate-800/80">
          <div className="flex items-center justify-between rounded-xl bg-slate-800/60 px-3 py-2">
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span className="font-medium text-slate-300">
                {connected ? 'Live Sync Active' : 'Connecting Sync...'}
              </span>
            </div>
            <Award className="h-4 w-4 text-sky-400" />
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-800/80">
            <Link
              to="/"
              onClick={onClose}
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 hover:bg-slate-800/80 hover:text-white transition"
            >
              <Home className="h-4 w-4 shrink-0" />
              <span>Public Home</span>
            </Link>
          </div>
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-800/50 p-3 mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600/20 border border-blue-500/40 text-sky-300 font-bold text-sm">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-rose-600 hover:border-rose-600 hover:text-white transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
