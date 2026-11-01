import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  ArrowRight,
  Search,
  Sparkles,
  GitMerge,
  UserCheck,
  CheckCircle2,
  Clock,
  MapPin,
  Building2,
  Zap,
  Trash2,
  Droplets,
  Waves,
  Construction,
  TrafficCone,
  HeartPulse,
  Dog,
  Trees,
  GraduationCap,
  AlertTriangle,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { analyticsApi, departmentsApi, complaintsApi } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { StatusBadge } from '../../components/common/StatusBadge';

export const LandingPage = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    total_complaints: 30,
    resolved_complaints: 8,
    consolidated_duplicate_reports: 25,
    consolidation_ratio: 83.3,
    avg_resolution_hours: 31.4,
    sla_compliance_rate: 94.2,
  });

  const [departments, setDepartments] = useState([]);
  const [trackingCode, setTrackingCode] = useState('');
  const [trackedIssue, setTrackedIssue] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackError, setTrackError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [aRes, dRes] = await Promise.all([
          analyticsApi.getDashboard(),
          departmentsApi.getAll({ stats: true }),
        ]);
        if (aRes.data?.summary) setStats(aRes.data.summary);
        if (dRes.data?.departments) setDepartments(dRes.data.departments);
      } catch (e) {
        console.error('Error fetching landing data', e);
      }
    };
    fetchData();
  }, []);

  const handleTrackSubmit = async (e) => {
    e.preventDefault();
    if (!trackingCode.trim()) return;
    setTrackingLoading(true);
    setTrackError('');
    setTrackedIssue(null);

    try {
      const code = trackingCode.trim().toUpperCase();
      const res = await complaintsApi.getAll({ search: code });
      const found = res.data.complaints?.find(
        (c) => c.complaint_code.toUpperCase() === code || c.master_code?.toUpperCase() === code
      );
      if (found) {
        setTrackedIssue(found);
      } else {
        setTrackError(`No complaint found with ID "${code}". Try sample ID: NG-2026-1001 or NG-2026-1005`);
      }
    } catch (err) {
      setTrackError('Failed to lookup complaint. Please verify complaint ID.');
    } finally {
      setTrackingLoading(false);
    }
  };

  const departmentIcons = {
    ELEC: Zap,
    SANI: Trash2,
    WATR: Droplets,
    DRAN: Waves,
    ROAD: Construction,
    TRFF: TrafficCone,
    PUBH: HeartPulse,
    ANIM: Dog,
    PARK: Trees,
    TOWN: Building2,
    REV: Shield,
    EDUC: GraduationCap,
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-teal-600 selection:text-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-slate-100 bg-linear-to-b from-slate-50/80 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          {/* Tagline Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200/80 text-teal-800 text-xs font-semibold mb-6 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>{t('tagline', 'Your Voice. Our Responsibility. A Smarter City.')}</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 max-w-4xl mx-auto leading-tight">
            Your City. Your Voice.{' '}
            <span className="text-transparent bg-clip-text bg-linear-to-r from-teal-600 to-blue-600">
              Your Nagar360.
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Report public issues and track resolutions with AI duplicate consolidation.
          </p>

          {/* Primary Action Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/citizen/report"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-md hover:shadow-lg transition-all duration-200 transform hover:-translate-y-0.5"
            >
              <span>Report Issue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <a
              href="#track-section"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm border border-slate-200 shadow-2xs transition-colors"
            >
              <Search className="w-4 h-4 text-slate-500" />
              <span>Track Issue</span>
            </a>

            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm shadow-sm transition-colors"
            >
              <span>Sign In</span>
            </Link>
          </div>

          {/* Core Concept Banner */}
          <div className="mt-12 max-w-3xl mx-auto p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-around gap-4 text-xs font-semibold text-slate-700">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-500" />
              <span>One Consolidated Issue</span>
            </div>
            <div className="hidden sm:block text-slate-300">|</div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span>One Responsible Officer</span>
            </div>
            <div className="hidden sm:block text-slate-300">|</div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Every Citizen Informed</span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Issue Tracker Section */}
      <section id="track-section" className="py-12 bg-slate-50 border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="text-center max-w-xl mx-auto mb-6">
              <h2 className="text-xl font-bold text-slate-900">
                Track Issue
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Enter Complaint ID or Master Code to view progress.
              </p>
            </div>

            <form onSubmit={handleTrackSubmit} className="flex gap-2 max-w-lg mx-auto">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value)}
                  placeholder="e.g. NG-2026-1001 or MC-2026-101"
                  className="w-full pl-10 pr-4 py-2.5 text-xs font-mono rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>
              <button
                type="submit"
                disabled={trackingLoading}
                className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
              >
                {trackingLoading ? 'Checking...' : 'Track'}
              </button>
            </form>

            <div className="mt-2 text-center">
              <span className="text-[11px] text-slate-400">
                Try quick sample IDs:{' '}
                <button
                  type="button"
                  onClick={() => setTrackingCode('NG-2026-1001')}
                  className="font-mono text-teal-600 hover:underline mr-2"
                >
                  NG-2026-1001
                </button>
                <button
                  type="button"
                  onClick={() => setTrackingCode('NG-2026-1005')}
                  className="font-mono text-teal-600 hover:underline mr-2"
                >
                  NG-2026-1005
                </button>
                <button
                  type="button"
                  onClick={() => setTrackingCode('NG-2026-1008')}
                  className="font-mono text-teal-600 hover:underline"
                >
                  NG-2026-1008
                </button>
              </span>
            </div>

            {trackError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs text-center">
                {trackError}
              </div>
            )}

            {/* Tracking Result Card */}
            {trackedIssue && (
              <div className="mt-6 p-5 rounded-xl border border-teal-200 bg-teal-50/20">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold font-mono text-slate-900">
                      {trackedIssue.complaint_code}
                    </span>
                    <StatusBadge status={trackedIssue.status} />
                    <PriorityBadge level={trackedIssue.priority_level} />
                  </div>
                  <span className="text-xs text-slate-500 font-mono">
                    {trackedIssue.ward}
                  </span>
                </div>

                <div className="mt-3">
                  <h4 className="text-sm font-bold text-slate-900">{trackedIssue.title}</h4>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                    {trackedIssue.description}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Department:</span>
                    <span className="font-semibold text-slate-800">
                      {trackedIssue.department?.name || 'Municipal Corp'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Responsible Officer:</span>
                    <span className="font-semibold text-slate-800">
                      {trackedIssue.officer?.name || 'Assignment Pending'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Consolidated Master:</span>
                    <span className="font-mono font-semibold text-teal-700">
                      #{trackedIssue.master_code || 'Single Issue'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <Link
                    to={`/citizen/complaints/${trackedIssue.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 hover:text-teal-800"
                  >
                    <span>View Full Milestone Timeline & Photos</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How Nagar360 Works - Duplicate Consolidation Innovation */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-3">
            <GitMerge className="w-3.5 h-3.5" />
            <span>Nagar360 Innovation</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            How Nagar360 Works
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            AI consolidates duplicate citizen reports into 1 Master Complaint with one assigned officer.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs relative">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 text-teal-600 flex items-center justify-center font-bold text-sm mb-4">
              1
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Report Issue
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Submit photos, descriptions, or voice. AI identifies category and severity.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-teal-200 p-6 shadow-md relative ring-2 ring-teal-500/10">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold text-sm mb-4">
              2
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Duplicate Consolidation
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Nearby reports are linked into one Master Complaint, boosting priority.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs relative">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm mb-4">
              3
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Resolution & Updates
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              An officer is dispatched. All linked citizens receive live status updates.
            </p>
          </div>
        </div>
      </section>

      {/* 12 Municipal Departments */}
      <section className="py-16 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Municipal Departments
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                SLA timelines across municipal wings.
              </p>
            </div>
            <Link
              to="/citizen/departments"
              className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
            >
              <span>All Departments</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {departments.map((d) => {
              const Icon = departmentIcons[d.code] || Building2;
              return (
                <div
                  key={d.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 hover:border-teal-300 hover:shadow-xs transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="p-2 rounded-lg bg-teal-50 text-teal-600">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {d.sla_hours}h SLA
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900">{d.name}</h4>
                  <div className="text-[11px] text-teal-700 font-medium">{d.name_ta}</div>
                  <p className="text-[11px] text-slate-500 mt-1.5 line-clamp-2">
                    {d.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Civic Telemetry */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 rounded-3xl p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Live Telemetry
            </h2>
            <p className="text-xs text-slate-400 mt-2">
              City-wide tracking and resolution statistics.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-6 pt-6 border-t border-slate-800">
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-teal-400">
                {stats.total_complaints}
              </div>
              <div className="text-xs text-slate-400 mt-1">Total Issues</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400">
                {stats.consolidated_duplicate_reports}
              </div>
              <div className="text-xs text-slate-400 mt-1">Duplicates Merged</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-sky-400">
                {stats.avg_resolution_hours}h
              </div>
              <div className="text-xs text-slate-400 mt-1">Avg Resolution</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-indigo-400">
                {stats.sla_compliance_rate}%
              </div>
              <div className="text-xs text-slate-400 mt-1">SLA Compliance</div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">Nagar360</span>
            <span>&copy; 2026 Smart Civic Complaint Management System.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-slate-900">Sign In</Link>
            <Link to="/citizen/report" className="hover:text-slate-900">Report Problem</Link>
            <span className="text-teal-600 font-medium">Tamil Nadu Municipal Administration</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
