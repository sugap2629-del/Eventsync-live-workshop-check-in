import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Mail, Lock, Shield, User, GraduationCap } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getRoleHomePath } from '../components/ProtectedRoute';

const DEMO_ACCOUNTS = [
  {
    label: 'Student Demo',
    email: 'arjun@student.edu',
    password: 'Password@123',
    icon: GraduationCap,
  },
  {
    label: 'Admin / Organizer',
    email: 'admin@eventsync.edu',
    password: 'Password@123',
    icon: Shield,
  },
  {
    label: 'Mentor Demo',
    email: 'mentor.ananya@eventsync.edu',
    password: 'Password@123',
    icon: User,
  },
];

const LoginPage = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const performLogin = async (loginEmail, loginPassword) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email: loginEmail, password: loginPassword });
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid email or password.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleDemoFill = (demo) => {
    setEmail(demo.email);
    setPassword(demo.password);
    performLogin(demo.email, demo.password);
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="card-surface p-6 sm:p-8">
          <div className="text-center mb-6">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-sky-400 shadow-md">
              <LogIn className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 font-display">
              Sign in to EventSync
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Access your Student, Organizer, or Mentor portal.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@eventsync.edu"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 text-center">
              Quick Demo Access (Password@123)
            </p>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((demo) => {
                const Icon = demo.icon;
                return (
                  <button
                    key={demo.email}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoFill(demo)}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-left text-xs hover:border-blue-300 hover:bg-blue-50/50 transition"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-700">
                      <Icon className="h-4 w-4 text-blue-600" />
                      {demo.label}
                    </span>
                    <span className="text-slate-500">{demo.email}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            New student?{' '}
            <Link to="/register" className="font-semibold text-blue-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
};

export default LoginPage;
