import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserPlus,
  ClipboardCheck,
  QrCode,
  BarChart3,
  FileSpreadsheet,
  ArrowRight,
  Zap,
  ShieldCheck,
  Users,
  Sparkles,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import WorkshopCard from '../components/WorkshopCard';
import { workshopAPI } from '../services/api';

const WORKFLOW_STEPS = [
  {
    step: 'Step 1',
    title: 'Student Registration',
    desc: 'Students browse active college workshops and register online in seconds.',
    icon: UserPlus,
  },
  {
    step: 'Step 2',
    title: 'Registration Approval',
    desc: 'Organizers verify student details and approve registrations with one click.',
    icon: ClipboardCheck,
  },
  {
    step: 'Step 3',
    title: 'Live Check-in',
    desc: 'Approved students check in using their unique QR pass or Check-in ID.',
    icon: QrCode,
  },
  {
    step: 'Step 4',
    title: 'Attendance Dashboard',
    desc: 'Organizers monitor live attendance, present counts, and absent students.',
    icon: BarChart3,
  },
  {
    step: 'Step 5',
    title: 'Report Generation',
    desc: 'Generate and download clean CSV attendance reports after every session.',
    icon: FileSpreadsheet,
  },
];

const HomePage = () => {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWorkshops = async () => {
      try {
        const { data } = await workshopAPI.getAll();
        setWorkshops((data.workshops || []).slice(0, 3));
      } catch {
        setWorkshops([]);
      } finally {
        setLoading(false);
      }
    };
    fetchWorkshops();
  }, []);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-blue-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,0.18),transparent_45%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-300 mb-6">
                <Sparkles className="h-3.5 w-3.5" />
                Real-Time Campus Event &amp; Workshop Management
              </div>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight font-display">
                Streamline Workshop{' '}
                <span className="bg-gradient-to-r from-sky-400 to-blue-400 bg-clip-text text-transparent">
                  Check-ins &amp; Live Attendance
                </span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                EventSync connects students, organizers, and mentors in one synchronized SaaS platform—from
                online workshop registration and approval-based QR passes to live Socket.IO attendance
                analytics and CSV reporting.
              </p>

              <div className="mt-8 flex flex-wrap gap-3.5">
                <Link
                  to="/workshops"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500 transition"
                >
                  Explore Workshops
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition"
                >
                  Student Registration
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-5 py-3 text-sm font-semibold text-sky-300 hover:bg-sky-500/20 transition"
                >
                  Organizer / Mentor Login
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-sky-400">
                      <Zap className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">Live Check-in Engine</p>
                      <p className="text-xs text-slate-400">Socket.IO + QR Verification</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-slate-800/70 p-4 border border-slate-700/60">
                    <ShieldCheck className="h-5 w-5 text-sky-400 mb-2" />
                    <p className="text-sm font-bold text-white">Duplicate Guard</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Strict verification prevents repeat scans &amp; unapproved entry.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-800/70 p-4 border border-slate-700/60">
                    <Users className="h-5 w-5 text-blue-400 mb-2" />
                    <p className="text-sm font-bold text-white">3 Role Portals</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Dedicated dashboards for Students, Organizers, and Mentors.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5-Step Workflow Section */}
      <section className="py-16 bg-white border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
              End-to-End Check-in Flow
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 font-display">
              How EventSync Works
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              A structured 5-step pipeline from workshop sign-up to verified CSV attendance reports.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 text-center transition hover:border-blue-300 hover:bg-blue-50/30"
                >
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                    {item.step}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-slate-900 font-display">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Workshops */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Active Schedule
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 font-display">
                Featured College Workshops
              </h2>
            </div>
            <Link to="/workshops" className="btn-secondary">
              View All Workshops
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="card-surface h-72 animate-pulse bg-slate-100" />
              ))}
            </div>
          ) : workshops.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-3">
              {workshops.map((ws) => (
                <WorkshopCard key={ws._id} workshop={ws} />
              ))}
            </div>
          ) : (
            <div className="card-surface p-10 text-center text-slate-500">
              No workshops found right now. Log in as an organizer to create one.
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};

export default HomePage;
