import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  Clock,
  AlertTriangle,
  Users,
  ShieldCheck,
  Building2,
  ArrowRight,
  TrendingUp,
  GitMerge,
  Star,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { complaintsApi, officersApi, masterComplaintsApi } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';

export const DeptHeadDashboard = () => {
  const { user } = useAuth();
  const deptId = user?.department_id || 1;

  const [complaints, setComplaints] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [masters, setMasters] = useState([]);
  const [loading, setLoading] = useState(true);

  // Verification modal
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [selectedComp, setSelectedComp] = useState(null);
  const [verifyNotes, setVerifyNotes] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [cRes, oRes, mRes] = await Promise.all([
        complaintsApi.getAll({ department_id: deptId }),
        officersApi.getAll({ department_id: deptId }),
        masterComplaintsApi.getAll({ department_id: deptId }),
      ]);
      setComplaints(cRes.data.complaints || []);
      setOfficers(oRes.data.officers || []);
      setMasters(mRes.data.master_complaints || []);
    } catch (e) {
      console.error('Error loading dept head data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [deptId]);

  const pendingVerification = complaints.filter(
    (c) => c.status === 'verification_pending' || c.status === 'resolution_submitted'
  );
  const criticalComplaints = complaints.filter((c) => c.priority_level === 'critical');
  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;

  const handleOpenVerify = (comp) => {
    setSelectedComp(comp);
    setVerifyNotes('');
    setVerifyModalOpen(true);
  };

  const handleVerifySubmit = async (decision) => {
    if (!selectedComp) return;
    setVerifying(true);
    try {
      await complaintsApi.verifyResolution(selectedComp.id, {
        decision: decision,
        notes: verifyNotes || (decision === 'approve' ? 'Field repair verified and approved.' : 'Rework requested.'),
      });
      setSuccessMsg(
        decision === 'approve'
          ? `✓ Resolution for #${selectedComp.complaint_code} approved! Master issue and all citizen tickets resolved.`
          : `Rework order dispatched for #${selectedComp.complaint_code}.`
      );
      setVerifyModalOpen(false);
      fetchData();
    } catch (err) {
      console.error('Error verifying resolution', err);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Department Banner */}
      <div className="bg-linear-to-r from-purple-900 to-slate-900 rounded-2xl p-6 sm:p-7 text-white shadow-sm flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-purple-300 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Dept Head</span>
            <span>•</span>
            <span>{user?.department?.name || 'Department'} Division</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">
            {user?.name || 'Department Head'}
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Department oversight and resolution verification.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/dept-head/verifications"
            className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <CheckSquare className="w-4 h-4" />
            <span>Verifications ({pendingVerification.length})</span>
          </Link>
          <Link
            to="/dept-head/master-issues"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-xs flex items-center gap-1.5"
          >
            <GitMerge className="w-4 h-4" />
            <span>Master Issues</span>
          </Link>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center justify-between">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="text-teal-600 hover:text-teal-900">Dismiss</button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Cases"
          value={complaints.length}
          icon={Building2}
          color="blue"
          subtitle="All tickets"
        />
        <StatCard
          title="Pending Review"
          value={pendingVerification.length}
          icon={CheckSquare}
          color="amber"
          subtitle="Awaiting sign-off"
        />
        <StatCard
          title="Critical Issues"
          value={criticalComplaints.length}
          icon={AlertTriangle}
          color="rose"
          subtitle="High hazard"
        />
        <StatCard
          title="Field Officers"
          value={officers.length}
          icon={Users}
          color="purple"
          subtitle="Deployed"
        />
      </div>

      {/* Verification Queue & Officer Workload Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Verification Queue */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Pending Verifications
              </h2>
              <p className="text-[11px] text-slate-400">
                Inspect repair evidence and sign off.
              </p>
            </div>
            <span className="text-xs font-bold text-orange-600 font-mono">
              {pendingVerification.length} pending
            </span>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-slate-400">Loading verification queue...</div>
          ) : pendingVerification.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              All submitted repairs verified.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingVerification.map((comp) => (
                <div
                  key={comp.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-orange-300 bg-slate-50/50 space-y-3 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-slate-900">
                      {comp.complaint_code}
                    </span>
                    <PriorityBadge level={comp.priority_level} />
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-slate-800">{comp.title}</h3>
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {comp.address || comp.ward}
                    </p>
                  </div>

                  {comp.resolution_evidence && (
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      {comp.resolution_evidence.before_image_url && (
                        <div>
                          <span className="text-slate-400 block mb-0.5 font-semibold">Before Photo:</span>
                          <img
                            src={comp.resolution_evidence.before_image_url}
                            alt="Before"
                            className="w-full h-20 object-cover rounded-lg border border-slate-200"
                          />
                        </div>
                      )}
                      {comp.resolution_evidence.after_image_url && (
                        <div>
                          <span className="text-emerald-700 block mb-0.5 font-semibold">After Photo:</span>
                          <img
                            src={comp.resolution_evidence.after_image_url}
                            alt="After"
                            className="w-full h-20 object-cover rounded-lg border border-emerald-300"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[11px]">
                    <span className="text-slate-500">
                      Engineer: <strong className="text-slate-800">{comp.officer?.name || 'Officer'}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenVerify(comp)}
                      className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-2xs"
                    >
                      Review
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Officer Workload Meter & Management */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Officer Caseload Capacity</h2>
              <p className="text-[11px] text-slate-400">Headroom for AI auto-routing algorithms</p>
            </div>
            <Link
              to="/dept-head/officers"
              className="text-xs font-semibold text-teal-600 hover:text-teal-700"
            >
              Manage
            </Link>
          </div>

          <div className="space-y-4">
            {officers.map((off) => {
              const maxC = off.max_active_cases || 15;
              const curC = off.active_cases_count || 0;
              const pct = Math.min(100, Math.round((curC / maxC) * 100));

              return (
                <div key={off.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{off.user?.name || 'Officer'}</div>
                      <div className="text-[10px] text-slate-400">{off.designation}</div>
                    </div>
                    <div className="flex items-center gap-1 font-mono font-bold text-amber-500 text-xs">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{off.rating || 4.7}★</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <span>Caseload: {curC} / {maxC}</span>
                      <span className="font-mono font-semibold">{pct}% load</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          pct > 80 ? 'bg-rose-500' : pct > 50 ? 'bg-amber-500' : 'bg-teal-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-[10px] text-slate-400 truncate">
                    Coverage: {off.ward_coverage}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Verification Review Modal */}
      <Modal
        isOpen={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        title="Department Head Resolution Inspection"
        maxWidth="max-w-xl"
      >
        {selectedComp && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <span className="font-mono text-slate-500">#{selectedComp.complaint_code}</span>
                <h4 className="text-sm font-bold text-slate-900">{selectedComp.title}</h4>
              </div>
              <PriorityBadge level={selectedComp.priority_level} />
            </div>

            {/* Before and After Comparison Images */}
            {selectedComp.resolution_evidence && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 block mb-1">
                    BEFORE REPAIR:
                  </span>
                  {selectedComp.resolution_evidence.before_image_url ? (
                    <img
                      src={selectedComp.resolution_evidence.before_image_url}
                      alt="Before"
                      className="w-full h-36 object-cover rounded-xl border border-slate-200"
                    />
                  ) : (
                    <div className="w-full h-36 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 text-xs">
                      No before photo
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-[11px] font-bold text-emerald-700 block mb-1">
                    AFTER COMPLETED REPAIR:
                  </span>
                  {selectedComp.resolution_evidence.after_image_url ? (
                    <img
                      src={selectedComp.resolution_evidence.after_image_url}
                      alt="After"
                      className="w-full h-36 object-cover rounded-xl border border-emerald-300 ring-2 ring-emerald-500/10"
                    />
                  ) : (
                    <div className="w-full h-36 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 text-xs">
                      No after photo
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Work Notes */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="font-semibold text-slate-800">Officer Work Notes:</span>
              <p className="text-slate-600 leading-relaxed">
                {selectedComp.resolution_evidence?.work_notes || 'No work notes logged.'}
              </p>
              {selectedComp.resolution_evidence?.materials_used && (
                <div className="text-[11px] text-slate-500 pt-1">
                  Materials: <strong className="text-slate-700">{selectedComp.resolution_evidence.materials_used}</strong>
                </div>
              )}
            </div>

            {/* Head Verification Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Inspection Verdict Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)}
                placeholder="e.g. Field inspection verified. High quality paving completed. Case closed."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            {/* Approve / Reject Buttons */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={verifying}
                onClick={() => handleVerifySubmit('reject')}
                className="px-4 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold text-xs flex items-center gap-1.5"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject & Request Rework</span>
              </button>

              <button
                type="button"
                disabled={verifying}
                onClick={() => handleVerifySubmit('approve')}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve & Close Ticket</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
