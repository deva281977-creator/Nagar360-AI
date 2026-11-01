import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Building2,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { complaintsApi, masterComplaintsApi } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MapComponent } from '../../components/common/MapComponent';

export const CitizenDashboard = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();

  const [myComplaints, setMyComplaints] = useState([]);
  const [nearbyMasters, setNearbyMasters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [myRes, masterRes] = await Promise.all([
          complaintsApi.getAll({ my_only: true }),
          masterComplaintsApi.getAll({ status: 'in_progress' }),
        ]);
        setMyComplaints(myRes.data.complaints || []);
        setNearbyMasters(masterRes.data.master_complaints || []);
      } catch (e) {
        console.error('Error fetching citizen dashboard data', e);
      } finally {
        setLoading(false);
      }
    };
    loadDashboardData();
  }, []);

  const activeCount = myComplaints.filter((c) => c.status !== 'resolved').length;
  const resolvedCount = myComplaints.filter((c) => c.status === 'resolved').length;

  return (
    <div className="space-y-6">
      {/* Welcome & Primary Action Header */}
      <div className="bg-linear-to-r from-teal-700 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-wrap items-center justify-between gap-6">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ward: {user?.ward || 'Chennai Zone'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {language === 'ta' ? `வணக்கம், ${user?.name || 'குடிமகன்'}!` : `Welcome, ${user?.name || 'Citizen'}!`}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-200 leading-relaxed">
            Report civic issues. AI consolidates duplicates and routes tickets directly to field officers.
          </p>
        </div>

        <Link
          to="/citizen/report"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-teal-900 font-bold text-xs shadow-md hover:shadow-lg transition-all duration-150 shrink-0 transform hover:-translate-y-0.5"
        >
          <PlusCircle className="w-4 h-4 text-teal-600" />
          <span>{t('reportIssue', 'Report Issue')}</span>
        </Link>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Issues"
          value={activeCount}
          icon={Clock}
          color="amber"
          subtitle="In progress"
        />
        <StatCard
          title="Resolved"
          value={resolvedCount}
          icon={CheckCircle2}
          color="emerald"
          subtitle="Completed"
        />
        <StatCard
          title="Nearby Issues"
          value={nearbyMasters.length}
          icon={MapPin}
          color="teal"
          subtitle="In your ward"
        />
        <StatCard
          title="SLA Rate"
          value="94.2%"
          icon={ShieldCheck}
          color="blue"
          subtitle="On-time rate"
        />
      </div>

      {/* Main Content Layout: Active Complaints & Live Map */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: My Reported Issues */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {t('myComplaints', 'My Issues')}
                </h2>
                <p className="text-[11px] text-slate-400">
                  Track status and updates
                </p>
              </div>
              <Link
                to="/citizen/my-complaints"
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
              >
                <span>View All ({myComplaints.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {loading ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Loading your complaints...
                </div>
              ) : myComplaints.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                    <FileText className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-700">No Issues Yet</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                    Report a pothole, streetlight, garbage, or leak.
                  </p>
                  <Link
                    to="/citizen/report"
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Report Issue</span>
                  </Link>
                </div>
              ) : (
                myComplaints.slice(0, 5).map((comp) => (
                  <div key={comp.id} className="py-4 hover:bg-slate-50/60 rounded-xl px-2 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-slate-900">
                          {comp.complaint_code}
                        </span>
                        <StatusBadge status={comp.status} />
                        <PriorityBadge level={comp.priority_level} />
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {comp.created_at ? new Date(comp.created_at).toLocaleDateString() : ''}
                      </span>
                    </div>

                    <div className="mt-2">
                      <h4 className="text-xs font-bold text-slate-800 line-clamp-1">
                        {comp.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {comp.description}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-slate-700">
                          {comp.department?.name || 'Department'}
                        </span>
                        {comp.master_code && (
                          <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-mono font-medium">
                            Master #{comp.master_code}
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/citizen/complaints/${comp.id}`}
                        className="font-semibold text-teal-600 hover:text-teal-800 flex items-center gap-1"
                      >
                        Details <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Nearby Active Master Issues & Map */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {t('nearbyIssues', 'Nearby Map')}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Live ward map
                </p>
              </div>
              <Link
                to="/citizen/nearby"
                className="text-xs font-semibold text-teal-600 hover:text-teal-700"
              >
                Full Map
              </Link>
            </div>

            <div className="mt-3">
              <MapComponent
                points={nearbyMasters}
                height="230px"
              />
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Community Issues
              </div>
              {nearbyMasters.slice(0, 3).map((m) => (
                <div
                  key={m.id}
                  className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/70 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-800 text-[11px]">
                      {m.master_code}
                    </span>
                    <PriorityBadge level={m.priority_level} />
                  </div>
                  <div className="font-semibold text-slate-800 text-xs truncate">
                    {m.title}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                    <span>{m.unique_citizens_count || 1} citizens</span>
                    <span className="text-teal-700 font-semibold">{m.community_confirmations} confirmed</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
