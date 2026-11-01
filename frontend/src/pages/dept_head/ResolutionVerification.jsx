import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  CheckCircle2,
  XCircle,
  Building2,
  ShieldCheck,
  AlertTriangle,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { complaintsApi } from '../../api/client';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';

export const ResolutionVerification = () => {
  const { user } = useAuth();
  const deptId = user?.department_id;

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComp, setSelectedComp] = useState(null);
  const [verifyNotes, setVerifyNotes] = useState('');
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const fetchVerifications = async () => {
    setLoading(true);
    try {
      const res = await complaintsApi.getAll({
        department_id: deptId || undefined,
        status: 'verification_pending',
      });
      setComplaints(res.data.complaints || []);
    } catch (e) {
      console.error('Error fetching verifications', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVerifications();
  }, [deptId]);

  const handleOpenReview = (c) => {
    setSelectedComp(c);
    setVerifyNotes('');
    setVerifyModalOpen(true);
  };

  const handleVerify = async (decision) => {
    if (!selectedComp) return;
    setSubmitting(true);
    try {
      await complaintsApi.verifyResolution(selectedComp.id, {
        decision,
        notes: verifyNotes || (decision === 'approve' ? 'Field repair verified and approved by Department Head.' : 'Rework requested.'),
      });
      setToastMsg(
        decision === 'approve'
          ? `✓ Resolution for #${selectedComp.complaint_code} approved! Case closed and citizens notified.`
          : `Rework order dispatched to engineer for #${selectedComp.complaint_code}.`
      );
      setVerifyModalOpen(false);
      fetchVerifications();
    } catch (e) {
      console.error('Error verifying', e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Resolution Verification
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Review before/after evidence photos to verify and close tickets.
        </p>
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center justify-between">
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg('')} className="text-teal-600 hover:text-teal-900">Dismiss</button>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
          Loading resolution queue...
        </div>
      ) : complaints.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800">All Resolutions Verified</h3>
          <p className="text-xs text-slate-500 mt-1">
            No work orders are currently awaiting Department Head sign-off.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {complaints.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 hover:border-orange-300 transition-all"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-slate-900 text-xs">
                    {c.complaint_code}
                  </span>
                  {c.master_code && (
                    <span className="ml-2 font-mono text-[10px] text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                      Master #{c.master_code}
                    </span>
                  )}
                </div>
                <PriorityBadge level={c.priority_level} />
              </div>

              <div>
                <h3 className="font-bold text-sm text-slate-900">{c.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{c.address || c.ward}</p>
              </div>

              {/* Before and After Images */}
              {c.resolution_evidence && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 block mb-1">
                      Before Repair:
                    </span>
                    {c.resolution_evidence.before_image_url ? (
                      <img
                        src={c.resolution_evidence.before_image_url}
                        alt="Before"
                        className="w-full h-32 object-cover rounded-xl border border-slate-200"
                      />
                    ) : (
                      <div className="w-full h-32 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 text-xs">
                        No photo
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-emerald-700 block mb-1">
                      After Completed Fix:
                    </span>
                    {c.resolution_evidence.after_image_url ? (
                      <img
                        src={c.resolution_evidence.after_image_url}
                        alt="After"
                        className="w-full h-32 object-cover rounded-xl border border-emerald-300 ring-2 ring-emerald-500/10"
                      />
                    ) : (
                      <div className="w-full h-32 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 text-xs">
                        No photo
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Work Notes */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                <div className="font-semibold text-slate-800">
                  Officer: {c.officer?.name || 'Engineer'} ({c.officer?.designation})
                </div>
                <p className="text-slate-600 line-clamp-2">
                  {c.resolution_evidence?.work_notes}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => handleOpenReview(c)}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-xs"
                >
                  Inspect & Sign Off
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      <Modal
        isOpen={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        title="Resolution Verification Sign-Off"
        maxWidth="max-w-xl"
      >
        {selectedComp && (
          <div className="space-y-4 text-xs">
            <div>
              <span className="font-mono text-slate-500">#{selectedComp.complaint_code}</span>
              <h4 className="text-sm font-bold text-slate-900 mt-0.5">{selectedComp.title}</h4>
            </div>

            {selectedComp.resolution_evidence && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 block mb-1">BEFORE:</span>
                  <img
                    src={selectedComp.resolution_evidence.before_image_url}
                    alt="Before"
                    className="w-full h-36 object-cover rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-emerald-700 block mb-1">AFTER FIX:</span>
                  <img
                    src={selectedComp.resolution_evidence.after_image_url}
                    alt="After"
                    className="w-full h-36 object-cover rounded-xl border border-emerald-300"
                  />
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="font-semibold text-slate-800">Officer Work Notes:</span>
              <p className="text-slate-600">{selectedComp.resolution_evidence?.work_notes}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Verdict Notes / Comments
              </label>
              <textarea
                rows={2}
                value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)}
                placeholder="Enter sign-off comments..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleVerify('reject')}
                className="px-4 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold"
              >
                Reject & Rework
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleVerify('approve')}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
              >
                {submitting ? 'Verifying...' : 'Approve & Close Master Case'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
