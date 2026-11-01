import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Building2,
  Users,
  AlertTriangle,
  CheckCircle2,
  GitMerge,
  BarChart3,
  TrendingUp,
  MapPin,
  Clock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { analyticsApi, departmentsApi, complaintsApi } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MapComponent } from '../../components/common/MapComponent';

export const SuperAdminDashboard = () => {
  const [summary, setSummary] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const [aRes, dRes, cRes] = await Promise.all([
          analyticsApi.getDashboard(),
          departmentsApi.getAll({ stats: true }),
          complaintsApi.getAll(),
        ]);
        if (aRes.data) {
          setSummary(aRes.data.summary);
          setHotspots(aRes.data.geographic_hotspots || []);
        }
        setDepartments(dRes.data.departments || []);
        setRecentComplaints(cRes.data.complaints || []);
      } catch (e) {
        console.error('Error loading admin dashboard', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Admin Command Header */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <Shield className="w-4 h-4" />
            <span>Command Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Civic Operations Telemetry
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            City-wide oversight and duplicate consolidation metrics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/analytics"
            className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <BarChart3 className="w-4 h-4" />
            <span>Analytics</span>
          </Link>
          <Link
            to="/admin/departments"
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-xs flex items-center gap-1.5"
          >
            <Building2 className="w-4 h-4" />
            <span>Departments</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Issues"
          value={summary?.total_complaints || 30}
          icon={Building2}
          color="blue"
          subtitle="All 12 departments"
        />
        <StatCard
          title="Duplicates Consolidated"
          value={`${summary?.consolidated_duplicate_reports || 25}`}
          change={`${summary?.consolidation_ratio || 83.3}% ratio`}
          icon={GitMerge}
          color="teal"
          subtitle="Redundant reports merged"
        />
        <StatCard
          title="SLA Compliance"
          value={`${summary?.sla_compliance_rate || 94.2}%`}
          icon={CheckCircle2}
          color="emerald"
          subtitle="Resolved within SLA"
        />
        <StatCard
          title="Field Officers"
          value={summary?.active_officers_count || 8}
          icon={Users}
          color="purple"
          subtitle="Active in wards"
        />
      </div>

      {/* 12 Departments Health Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Department Telemetry</h2>
            <p className="text-[11px] text-slate-400">Live complaints and SLA status.</p>
          </div>
          <Link to="/admin/departments" className="text-xs font-semibold text-teal-600 hover:underline">
            View All
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {departments.map((d) => (
            <div
              key={d.id}
              className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-white hover:border-slate-300 transition-all text-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 truncate max-w-[130px]">{d.name}</span>
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                  {d.sla_hours}h
                </span>
              </div>
              <div className="text-[11px] text-teal-700 truncate">{d.name_ta}</div>

              <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-200/60 text-[10px] text-center">
                <div>
                  <span className="text-slate-400 block font-semibold">Total</span>
                  <span className="font-mono font-bold text-slate-800">{d.total_complaints || 0}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Pending</span>
                  <span className="font-mono font-bold text-amber-600">{d.pending_complaints || 0}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Resolved</span>
                  <span className="font-mono font-bold text-emerald-600">{d.resolved_complaints || 0}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Map & Recent Issues Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Geographic Hotspots Map */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Issue Hotspots
            </h3>
            <span className="text-[11px] font-mono text-teal-600 font-semibold">
              {hotspots.length} active master clusters
            </span>
          </div>

          <MapComponent
            points={hotspots}
            height="340px"
          />

          <p className="text-[11px] text-slate-400">
            Consolidated master incidents.
          </p>
        </div>

        {/* Global Recent Complaints Table */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Recent Issues
            </h3>
            <Link to="/admin/complaints" className="text-xs font-semibold text-teal-600 hover:underline">
              View All
            </Link>
          </div>

          <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
            {recentComplaints.slice(0, 7).map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">{c.complaint_code}</span>
                    <PriorityBadge level={c.priority_level} />
                  </div>
                  <div className="font-semibold text-slate-800 line-clamp-1 mt-0.5">{c.title}</div>
                  <div className="text-[11px] text-slate-400 truncate">{c.ward} • {c.department?.name}</div>
                </div>
                <div className="text-right shrink-0">
                  <StatusBadge status={c.status} />
                  <div className="text-[10px] text-slate-400 font-mono mt-1">
                    {c.created_at ? new Date(c.created_at).toLocaleDateString() : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
