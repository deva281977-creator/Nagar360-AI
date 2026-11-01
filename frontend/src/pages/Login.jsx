import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Car, Lock, Mail, Shield, User, Sparkles, AlertCircle } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);
      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/driver/dashboard');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Login failed. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-blue-600 selection:text-white">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-500/20 mb-4 ring-4 ring-blue-500/20">
          <Car className="h-8 w-8 text-amber-400" />
        </div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight">
          Taxi<span className="text-blue-500">Track</span>
        </h2>
        <p className="mt-1 text-sm text-slate-400 font-medium">
          Taxi Driver Work Distribution & Fare Management System
        </p>

        {/* Demo Mode Notice */}
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-800/80 px-4 py-1.5 text-xs text-slate-300 border border-slate-700 shadow-inner">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          <span>Interactive Demo Mode Active (MySQL Database Connected)</span>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-2xl rounded-3xl sm:px-10 border border-slate-200">
          {error && (
            <div className="mb-6 flex items-center gap-3 rounded-xl bg-rose-50 p-4 text-xs font-semibold text-rose-700 border border-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Email Address
              </label>
              <div className="relative mt-2 rounded-xl shadow-xs">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@taxitrack.com"
                  className="block w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Password
              </label>
              <div className="relative mt-2 rounded-xl shadow-xs">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="block w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-hidden"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full justify-center rounded-xl bg-blue-900 py-3 px-4 text-sm font-bold text-white shadow-md hover:bg-blue-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-60"
            >
              {loading ? 'Authenticating...' : 'Sign In to Portal'}
            </button>
          </form>

          {/* Quick Demo Switcher Section */}
          <div className="mt-8 border-t border-slate-100 pt-6">
            <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              One-Click Demo Switcher
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickDemo('admin@taxitrack.com', 'Admin@123')}
                className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-left hover:bg-blue-100/70 transition-all text-xs font-medium text-blue-900"
              >
                <div className="flex items-center gap-2.5">
                  <Shield className="h-4 w-4 text-blue-700" />
                  <div>
                    <span className="font-bold">Admin Demo</span>
                    <span className="block text-[11px] text-blue-600/80">admin@taxitrack.com</span>
                  </div>
                </div>
                <span className="rounded-lg bg-blue-200/80 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                  Fleet Manager
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('driver1@taxitrack.com', 'Driver@123')}
                className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-left hover:bg-emerald-100/70 transition-all text-xs font-medium text-emerald-900"
              >
                <div className="flex items-center gap-2.5">
                  <Car className="h-4 w-4 text-emerald-700" />
                  <div>
                    <span className="font-bold">Driver Demo (Rajesh Kumar)</span>
                    <span className="block text-[11px] text-emerald-600/80">driver1@taxitrack.com</span>
                  </div>
                </div>
                <span className="rounded-lg bg-emerald-200/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  Sedan Driver
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('driver2@taxitrack.com', 'Driver@123')}
                className="flex items-center justify-between rounded-xl border border-purple-200 bg-purple-50/70 p-3 text-left hover:bg-purple-100/70 transition-all text-xs font-medium text-purple-900"
              >
                <div className="flex items-center gap-2.5">
                  <User className="h-4 w-4 text-purple-700" />
                  <div>
                    <span className="font-bold">Driver Demo (Amit Singh)</span>
                    <span className="block text-[11px] text-purple-600/80">driver2@taxitrack.com</span>
                  </div>
                </div>
                <span className="rounded-lg bg-purple-200/80 px-2 py-0.5 text-[10px] font-semibold text-purple-800">
                  SUV Driver
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
