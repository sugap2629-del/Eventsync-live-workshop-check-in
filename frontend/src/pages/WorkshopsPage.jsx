import React, { useCallback, useEffect, useState } from 'react';
import { Search, Filter, CheckCircle2 } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import WorkshopCard from '../components/WorkshopCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSocket } from '../context/SocketContext';
import { registrationAPI, workshopAPI } from '../services/api';

const WorkshopsPage = () => {
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const { socket } = useSocket() || {};

  const [workshops, setWorkshops] = useState([]);
  const [myRegMap, setMyRegMap] = useState({});
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [{ data: wsData }, myRes] = await Promise.all([
        workshopAPI.getAll({ search, category, status }),
        isAuthenticated && user?.role === 'student'
          ? registrationAPI.getMy().catch(() => ({ data: { registrations: [] } }))
          : Promise.resolve({ data: { registrations: [] } }),
      ]);

      setWorkshops(wsData.workshops || []);
      const map = {};
      (myRes.data?.registrations || []).forEach((r) => {
        if (r.workshop?._id) map[r.workshop._id] = r.status;
      });
      setMyRegMap(map);
    } catch {
      showToast('Failed to load workshops.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, category, status, isAuthenticated, user?.role, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    socket.on('workshop:updated', loadData);
    socket.on('registration:updated', loadData);
    return () => {
      socket.off('workshop:updated', loadData);
      socket.off('registration:updated', loadData);
    };
  }, [socket, loadData]);

  const handleRegister = async (workshopId) => {
    setRegisteringId(workshopId);
    try {
      await registrationAPI.register({ workshopId });
      showToast('Registered! Your application is pending organizer approval.', 'success');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Registration failed.', 'error');
    } finally {
      setRegisteringId(null);
    }
  };

  const content = (
    <div className="space-y-6">
      <div className="card-surface p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workshops by title, topic, or venue..."
            className="input-field pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Filter className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field pl-9 pr-8"
            >
              <option value="all">All Categories</option>
              <option value="Full-Stack Development">Full-Stack Development</option>
              <option value="AI & Machine Learning">AI &amp; Machine Learning</option>
              <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
              <option value="UI/UX Design">UI/UX Design</option>
              <option value="Cybersecurity">Cybersecurity</option>
            </select>
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input-field w-auto"
          >
            <option value="all">All Status</option>
            <option value="upcoming">Upcoming</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card-surface h-72 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : workshops.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {workshops.map((ws) => {
            const regStatus = myRegMap[ws._id];
            let actionSlot = null;

            if (user?.role === 'student') {
              if (regStatus) {
                actionSlot = (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold capitalize text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {regStatus}
                  </span>
                );
              } else if (ws.status === 'upcoming' || ws.status === 'ongoing') {
                actionSlot = (
                  <button
                    onClick={() => handleRegister(ws._id)}
                    disabled={registeringId === ws._id}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    {registeringId === ws._id ? 'Enrolling...' : 'Register Now'}
                  </button>
                );
              }
            }

            return <WorkshopCard key={ws._id} workshop={ws} actionSlot={actionSlot} />;
          })}
        </div>
      ) : (
        <div className="card-surface p-12 text-center text-slate-500">
          No workshops match your current search filters.
        </div>
      )}
    </div>
  );

  if (isAuthenticated) {
    return (
      <DashboardLayout
        title="Workshop Catalog"
        subtitle="Browse upcoming and ongoing technical workshops across departments"
      >
        {content}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 font-display">
            College Workshops &amp; Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Explore live hands-on labs, bootcamps, and technical sessions.
          </p>
        </div>
        {content}
      </div>
    </PublicLayout>
  );
};

export default WorkshopsPage;
