import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Shield,
  User,
  Briefcase,
  Building,
  Eye,
  EyeOff,
  AlertCircle,
  Lock,
  Mail,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const LoginPage = () => {
  const [activePortal, setActivePortal] = useState('citizen'); // 'citizen' | 'officer' | 'admin'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, isAuthenticated, role } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      redirectByRole(role);
    }
  }, [isAuthenticated, role]);

  const redirectByRole = (userRole) => {
    switch (userRole) {
      case 'officer':
        navigate('/officer/dashboard');
        break;
      case 'dept_head':
        navigate('/dept-head/dashboard');
        break;
      case 'admin':
        navigate('/admin/dashboard');
        break;
      case 'citizen':
      default:
        navigate('/citizen/dashboard');
        break;
    }
  };

  const handlePortalSwitch = (portal) => {
    setActivePortal(portal);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setError(
        activePortal === 'officer'
          ? 'Please enter your Officer Email or Employee ID.'
          : 'Please enter your registered Email address.'
      );
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);

    try {
      const user = await login(trimmedId, password, activePortal);

      // Verify role alignment with active portal
      if (activePortal === 'citizen' && user.role !== 'citizen') {
        setError('This account belongs to the Officer or Administrator portal. Please switch tabs above.');
        setLoading(false);
        return;
      }
      if (activePortal === 'officer' && !['officer', 'dept_head'].includes(user.role)) {
        setError('This account does not have Department Officer credentials. Please use the Citizen portal.');
        setLoading(false);
        return;
      }
      if (activePortal === 'admin' && !['admin', 'dept_head'].includes(user.role)) {
        setError('Administrative privileges required. Access denied.');
        setLoading(false);
        return;
      }

      redirectByRole(user.role);
    } catch (err) {
      const serverMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Authentication failed. Please verify your credentials and try again.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  const portalConfig = {
    citizen: {
      title: 'Citizen Portal',
      subtitle: 'Report civic issues, track real-time milestones & receive resolution updates',
      identifierLabel: 'Registered Email Address',
      identifierPlaceholder: 'citizen@example.com',
      submitText: 'Sign In to Citizen Portal',
      accentBg: 'bg-teal-600 hover:bg-teal-700',
      tabActive: 'bg-teal-600 text-white shadow-xs',
      icon: User,
    },
    officer: {
      title: 'Department Officer Portal',
      subtitle: 'Field defect inspections, work orders & resolution photo verification',
      identifierLabel: 'Officer Email or Employee ID',
      identifierPlaceholder: 'officer@nagar360.gov.in or EMP-XXXX-000',
      submitText: 'Sign In as Department Officer',
      accentBg: 'bg-blue-600 hover:bg-blue-700',
      tabActive: 'bg-blue-600 text-white shadow-xs',
      icon: Briefcase,
    },
    admin: {
      title: 'Administrator Portal',
      subtitle: 'City-wide governance, 5 department workflows & executive analytics',
      identifierLabel: 'Administrator Email or ID',
      identifierPlaceholder: 'admin@nagar360.gov.in',
      submitText: 'Sign In as Administrator',
      accentBg: 'bg-slate-800 hover:bg-slate-900',
      tabActive: 'bg-slate-800 text-white shadow-xs',
      icon: Shield,
    },
  };

  const current = portalConfig[activePortal];
  const PortalIcon = current.icon;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Brand & Portal Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-3">
          <div className="w-11 h-11 rounded-2xl bg-teal-600 flex items-center justify-center text-white font-black text-2xl shadow-sm">
            N
          </div>
          <div className="text-left">
            <span className="text-2xl font-black tracking-tight text-slate-900">
              Nagar<span className="text-teal-600">360</span>
            </span>
            <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-400">
              Civic Complaint System
            </span>
          </div>
        </Link>
        <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">
          Official Portal Authentication
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Select your portal to access your authorized workspace
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        {/* Three Portal Segmented Selector */}
        <div className="bg-slate-200/80 p-1.5 rounded-2xl flex items-center gap-1 mb-5">
          <button
            type="button"
            onClick={() => handlePortalSwitch('citizen')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activePortal === 'citizen'
                ? portalConfig.citizen.tabActive
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Citizen</span>
          </button>

          <button
            type="button"
            onClick={() => handlePortalSwitch('officer')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activePortal === 'officer'
                ? portalConfig.officer.tabActive
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Officer</span>
          </button>

          <button
            type="button"
            onClick={() => handlePortalSwitch('admin')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activePortal === 'admin'
                ? portalConfig.admin.tabActive
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Login Card */}
        <div className="bg-white py-8 px-6 shadow-sm rounded-2xl border border-slate-200 sm:px-8">
          <div className="mb-6 pb-4 border-b border-slate-100 flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 shrink-0">
              <PortalIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">{current.title}</h2>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                {current.subtitle}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {current.identifierLabel}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type={activePortal === 'officer' ? 'text' : 'email'}
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={current.identifierPlaceholder}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your account password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-hidden"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full mt-3 py-2.5 px-4 rounded-xl text-white font-semibold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 ${
                current.accentBg
              } disabled:opacity-50`}
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>{current.submitText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {activePortal === 'citizen' && (
            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-500">
                New citizen?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-teal-600 hover:text-teal-700 hover:underline"
                >
                  Create an Account
                </Link>
              </p>
            </div>
          )}

          {activePortal !== 'citizen' && (
            <div className="mt-6 pt-4 border-t border-slate-100 text-center">
              <p className="text-[11px] text-slate-400">
                Official use only. Access attempts are audited under the Tamil Nadu Municipal Administration Framework.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
