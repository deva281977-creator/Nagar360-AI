import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  MapPin,
  ClipboardList,
  CheckSquare,
  XSquare,
  Camera,
  Star,
  Users,
  Building2,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { complaintsApi, officersApi, uploadApi } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MapComponent } from '../../components/common/MapComponent';
import { Modal } from '../../components/common/Modal';

export const OfficerDashboard = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  // Accept / Reject assignment modal
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [selectedComp, setSelectedComp] = useState(null);
  const [actionType, setActionType] = useState('accept');
  const [rejectReason, setRejectReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  // Resolution modal
  const [resModalOpen, setResModalOpen] = useState(false);
  const [resComp, setResComp] = useState(null);
  const [beforeImg, setBeforeImg] = useState('');
  const [afterImg, setAfterImg] = useState('');
  const [workNotes, setWorkNotes] = useState('');
  const [materialsUsed, setMaterialsUsed] = useState('');
  const [timeSpent, setTimeSpent] = useState('2.5');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submittingRes, setSubmittingRes] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  const fetchAssigned = async () => {
    setLoading(true);
    try {
      const officerId = user?.officer_profile?.id;
      const res = await complaintsApi.getAll({ officer_id: officerId });
      setComplaints(res.data.complaints || []);
    } catch (e) {
      console.error('Error fetching officer assignments', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssigned();
  }, [user]);

  const handleOpenAction = (comp, action) => {
    setSelectedComp(comp);
    setActionType(action);
    setRejectReason('');
    setActionModalOpen(true);
  };

  const handleActionSubmit = async (e) => {
    e.preventDefault();
    if (!selectedComp) return;
    setSubmittingAction(true);
    try {
      await complaintsApi.officerAction(selectedComp.id, {
        action: actionType,
        reason: rejectReason,
      });
      setActionSuccessMsg(`Successfully ${actionType}ed assignment #${selectedComp.complaint_code}`);
      setActionModalOpen(false);
      fetchAssigned();
    } catch (err) {
      console.error('Error performing officer action', err);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleOpenResolution = (comp) => {
    setResComp(comp);
    setBeforeImg(comp.image_url || '');
    setAfterImg('');
    setWorkNotes('');
    setMaterialsUsed('');
    setResModalOpen(true);
  };

  const handleImageUpload = async (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const res = await uploadApi.uploadImage(file);
      if (type === 'before') setBeforeImg(res.data.url);
      else setAfterImg(res.data.url);
    } catch (err) {
      alert('Upload failed. Please upload PNG/JPG.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleResolutionSubmit = async (e) => {
    e.preventDefault();
    if (!resComp || !workNotes.trim()) return;
    setSubmittingRes(true);
    try {
      await complaintsApi.submitResolution(resComp.id, {
        before_image_url: beforeImg,
        after_image_url: afterImg,
        work_notes: workNotes,
        materials_used: materialsUsed,
        time_spent_hours: parseFloat(timeSpent) || 2.0,
      });
      setActionSuccessMsg(`Resolution submitted for #${resComp.complaint_code}! Awaiting Department Head review.`);
      setResModalOpen(false);
      fetchAssigned();
    } catch (err) {
      console.error('Error submitting resolution', err);
    } finally {
      setSubmittingRes(false);
    }
  };

  const activeCases = complaints.filter((c) => c.status !== 'resolved').length;
  const resolvedCases = complaints.filter((c) => c.status === 'resolved').length;
  const maxCases = user?.officer_profile?.max_active_cases || 15;
  const capacityPct = Math.round((activeCases / maxCases) * 100);

  return (
    <div className="space-y-6">
      {/* Officer Profile Banner */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-7 text-white shadow-sm flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>{user?.officer_profile?.designation || 'Field Engineer'}</span>
            <span>•</span>
            <span>{user?.department?.name || 'Department'}</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {user?.name || 'Officer Workspace'}
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Ward: <span className="text-white font-medium">{user?.officer_profile?.ward_coverage || 'Zone 8'}</span>
            {' | '}
            ID: <span className="font-mono text-teal-300">{user?.officer_profile?.employee_id || 'EMP-101'}</span>
          </p>
        </div>

        <div className="flex items-center gap-4 bg-slate-800/80 p-3.5 rounded-xl border border-slate-700">
          <div className="text-right">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Rating</div>
            <div className="text-lg font-mono font-bold text-amber-400 flex items-center justify-end gap-1">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>{user?.officer_profile?.rating || 4.8}★</span>
            </div>
          </div>
          <div className="h-8 w-px bg-slate-700" />
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Workload</div>
            <div className="text-lg font-mono font-bold text-teal-400">
              {activeCases}/{maxCases} ({capacityPct}%)
            </div>
          </div>
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center justify-between">
          <span>{actionSuccessMsg}</span>
          <button onClick={() => setActionSuccessMsg('')} className="text-teal-600 hover:text-teal-900">Dismiss</button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Assigned"
          value={complaints.length}
          icon={ClipboardList}
          color="blue"
          subtitle="Total assigned"
        />
        <StatCard
          title="In Progress"
          value={activeCases}
          icon={Clock}
          color="amber"
          subtitle="Active on field"
        />
        <StatCard
          title="Resolved"
          value={resolvedCases}
          icon={CheckCircle2}
          color="emerald"
          subtitle="Closed"
        />
        <StatCard
          title="Available"
          value={`${maxCases - activeCases} slots`}
          icon={Users}
          color="teal"
          subtitle="Capacity"
        />
      </div>

      {/* Assigned Complaints Queue & Field Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Table of Assigned Cases */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Assigned Issues</h2>
              <p className="text-[11px] text-slate-400">Manage and resolve field issues.</p>
            </div>
            <span className="text-xs font-semibold text-slate-600 font-mono">
              {complaints.length} cases
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading assigned cases...</div>
          ) : complaints.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">No complaints currently assigned.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-3">ID</th>
                    <th className="py-3 px-3">Description</th>
                    <th className="py-3 px-3">Priority</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                        <Link to={`/citizen/complaints/${c.id}`} className="hover:text-teal-600">
                          {c.complaint_code}
                        </Link>
                        {c.master_code && (
                          <div className="text-[10px] text-teal-700 font-mono">#{c.master_code}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 max-w-xs">
                        <div className="font-semibold text-slate-800 line-clamp-1">{c.title}</div>
                        <div className="text-[11px] text-slate-400 truncate">{c.address || c.ward}</div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <PriorityBadge level={c.priority_level} score={c.priority_score} showScore />
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusBadge status={c.status} />
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {c.status === 'assigned' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenAction(c, 'accept')}
                                className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold text-[11px]"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenAction(c, 'reject')}
                                className="px-2 py-1 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px]"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {(c.status === 'accepted' || c.status === 'in_progress') && (
                            <button
                              type="button"
                              onClick={() => handleOpenResolution(c)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] flex items-center gap-1"
                            >
                              <Camera className="w-3 h-3" />
                              <span>Resolve</span>
                            </button>
                          )}

                          {c.status === 'verification_pending' && (
                            <span className="text-[11px] font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded">
                              Pending Sign-Off
                            </span>
                          )}

                          <Link
                            to={`/citizen/complaints/${c.id}`}
                            className="px-2 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-[11px]"
                          >
                            Details
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: Assigned Location Map */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Issue Locations
            </h3>
            <span className="text-[11px] font-mono text-teal-600 font-semibold">
              {complaints.length} locations
            </span>
          </div>

          <MapComponent
            points={complaints}
            height="360px"
          />

          <p className="text-[11px] text-slate-400 mt-2">
            Locations across your ward.
          </p>
        </div>
      </div>

      {/* Accept / Reject Assignment Modal */}
      <Modal
        isOpen={actionModalOpen}
        onClose={() => setActionModalOpen(false)}
        title={actionType === 'accept' ? 'Accept Work Assignment' : 'Reject Work Assignment'}
        maxWidth="max-w-md"
      >
        {selectedComp && (
          <form onSubmit={handleActionSubmit} className="space-y-4 text-xs">
            <div>
              <span className="font-mono text-slate-500">#{selectedComp.complaint_code}</span>
              <h4 className="text-sm font-bold text-slate-900 mt-0.5">{selectedComp.title}</h4>
              <p className="text-slate-500 mt-1">{selectedComp.description}</p>
            </div>

            {actionType === 'reject' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reason for Rejecting Assignment *
                </label>
                <textarea
                  required
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Out of jurisdiction, requires specialized electrical contractor, duplicate of another sector..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingAction}
                className={`px-5 py-2 rounded-xl text-white font-semibold shadow-xs ${
                  actionType === 'accept' ? 'bg-teal-600 hover:bg-teal-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submittingAction
                  ? 'Processing...'
                  : actionType === 'accept'
                  ? 'Confirm & Begin Inspection'
                  : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Resolution Submission Modal */}
      <Modal
        isOpen={resModalOpen}
        onClose={() => setResModalOpen(false)}
        title="Submit Resolution & Field Evidence"
        maxWidth="max-w-lg"
      >
        {resComp && (
          <form onSubmit={handleResolutionSubmit} className="space-y-4 text-xs">
            <div>
              <span className="font-mono text-slate-500">#{resComp.complaint_code}</span>
              <h4 className="text-sm font-bold text-slate-900">{resComp.title}</h4>
            </div>

            {/* Before and After Image Uploads */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Before Repair Photo
                </label>
                {beforeImg ? (
                  <img src={beforeImg} alt="Before" className="w-full h-28 object-cover rounded-xl border border-slate-200 mb-1" />
                ) : (
                  <div className="w-full h-28 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-slate-400 mb-1">
                    No photo attached
                  </div>
                )}
                <label className="cursor-pointer text-[11px] font-semibold text-teal-700 hover:underline">
                  Upload/Change Photo
                  <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'before')} className="hidden" />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  After Repair Photo *
                </label>
                {afterImg ? (
                  <img src={afterImg} alt="After" className="w-full h-28 object-cover rounded-xl border border-emerald-300 mb-1" />
                ) : (
                  <div className="w-full h-28 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/30 flex items-center justify-center text-emerald-700 mb-1 font-semibold">
                    Upload Completed Photo
                  </div>
                )}
                <label className="cursor-pointer text-[11px] font-semibold text-emerald-700 hover:underline">
                  {uploadingImg ? 'Uploading...' : 'Choose Completed Image'}
                  <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'after')} className="hidden" />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Field Work Notes & Actions Taken *
              </label>
              <textarea
                required
                rows={3}
                value={workNotes}
                onChange={(e) => setWorkNotes(e.target.value)}
                placeholder="Detail the repair steps: replaced blown 150W bulb, repaired underground cable connection, tested voltage at 230V..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Materials / Spares Used
                </label>
                <input
                  type="text"
                  value={materialsUsed}
                  onChange={(e) => setMaterialsUsed(e.target.value)}
                  placeholder="e.g. 150W LED fixture, 10m cable"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Time Spent (Hours)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={timeSpent}
                  onChange={(e) => setTimeSpent(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingRes || !workNotes.trim()}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-xs disabled:opacity-50"
              >
                {submittingRes ? 'Submitting...' : 'Submit for Head Verification'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
