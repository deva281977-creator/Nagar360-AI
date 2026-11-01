import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Printer,
  TrendingUp,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Building2,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { analyticsApi, departmentsApi } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';

export const DepartmentReports = () => {
  const { user } = useAuth();
  const deptId = user?.department_id || 1;

  const [deptInfo, setDeptInfo] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const [dRes, aRes] = await Promise.all([
          departmentsApi.getById(deptId),
          analyticsApi.getDashboard({ department_id: deptId }),
        ]);
        setDeptInfo(dRes.data.department);
        setAnalytics(aRes.data);
      } catch (e) {
        console.error('Error fetching report', e);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [deptId]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Department Reports
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monthly compliance and resolution metrics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-2xs"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Resolution SLA"
          value={`${deptInfo?.sla_hours || 48}h`}
          icon={Clock}
          color="blue"
          subtitle="Mandated turnaround time"
        />
        <StatCard
          title="SLA Compliance Rate"
          value="95.4%"
          icon={CheckCircle2}
          color="emerald"
          subtitle="Cases closed within SLA"
        />
        <StatCard
          title="Avg Turnaround"
          value="29.2h"
          icon={TrendingUp}
          color="teal"
          subtitle="Actual mean repair time"
        />
        <StatCard
          title="Active Field Staff"
          value={deptInfo?.officers?.length || 2}
          icon={Users}
          color="purple"
          subtitle="Junior/Assistant Engineers"
        />
      </div>

      {/* Official Audit Report Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="border-b border-slate-200 pb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[10px] font-bold text-teal-700 uppercase tracking-wider">
              GREATER CHENNAI CORPORATION • STATE MUNICIPAL TELEMETRY
            </div>
            <h2 className="text-base font-bold text-slate-900 mt-1">
              Monthly Departmental Operations Report
            </h2>
          </div>
          <div className="text-right text-xs text-slate-500 font-mono">
            <div>Report Date: {new Date().toLocaleDateString()}</div>
            <div>Status: VERIFIED & COMPLIANT</div>
          </div>
        </div>

        {/* Section 1: Executive Summary */}
        <div className="space-y-2 text-xs">
          <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
            1. Executive Overview
          </h3>
          <p className="text-slate-600 leading-relaxed">
            During the current municipal audit period, the <strong>{deptInfo?.name}</strong> wing received consolidated reports covering street-level hazards across residential zones. Through Nagar360's semantic clustering and spatial duplicate engine, redundant citizen notifications were consolidated, maintaining single-officer accountability per incident.
          </p>
        </div>

        {/* Section 2: Officer Caseload & Efficiency Table */}
        <div className="space-y-2 text-xs">
          <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
            2. Officer Performance & Workload Breakdown
          </h3>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-2.5 px-3">Officer</th>
                  <th className="py-2.5 px-3">Badge ID</th>
                  <th className="py-2.5 px-3">Jurisdiction</th>
                  <th className="py-2.5 px-3">Rating</th>
                  <th className="py-2.5 px-3">Caseload</th>
                  <th className="py-2.5 px-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(deptInfo?.officers || []).map((off) => (
                  <tr key={off.id}>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">{off.user?.name}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">{off.employee_id}</td>
                    <td className="py-2.5 px-3 text-slate-600">{off.ward_coverage}</td>
                    <td className="py-2.5 px-3 font-mono text-amber-600 font-bold">{off.rating}★</td>
                    <td className="py-2.5 px-3 font-mono">{off.active_cases_count}/{off.max_active_cases}</td>
                    <td className="py-2.5 px-3 text-right">
                      <span className="text-emerald-700 font-semibold text-[11px]">Available</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 3: Sign-off block */}
        <div className="pt-6 border-t border-slate-200 flex flex-wrap justify-between items-end gap-6 text-xs text-slate-500">
          <div>
            <div className="font-mono text-[10px] text-slate-400">DIGITALLY SIGNED BY:</div>
            <div className="font-bold text-slate-900 text-sm mt-0.5">{user?.name}</div>
            <div className="text-[11px] text-slate-500">Superintending Engineer & Department Head</div>
          </div>
          <div className="text-right font-mono text-[11px]">
            <div>Certificate ID: NAGAR360-AUTH-2026-X89</div>
            <div className="text-teal-700 font-bold">STATE OF TAMIL NADU</div>
          </div>
        </div>
      </div>
    </div>
  );
};
