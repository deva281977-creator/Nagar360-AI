import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  MapPin,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { complaintsApi } from '../../api/client';

export const UpdateProgress = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [selectedCompId, setSelectedCompId] = useState('');
  const [newStatus, setNewStatus] = useState('in_progress');
  const [progressNotes, setProgressNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAssigned = async () => {
      try {
        const officerId = user?.officer_profile?.id;
        const res = await complaintsApi.getAll({ officer_id: officerId });
        const list = res.data.complaints || [];
        setComplaints(list);
        if (list.length > 0) {
          setSelectedCompId(String(list[0].id));
        }
      } catch (e) {
        console.error('Error loading complaints', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAssigned();
  }, [user]);

  const handleCompChange = (e) => {
    const id = e.target.value;
    setSelectedCompId(id);
    const found = complaints.find((c) => String(c.id) === id);
    if (found) {
      setNewStatus(found.status === 'assigned' ? 'in_progress' : found.status);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCompId || !progressNotes.trim()) {
      setError('Please select a complaint and enter milestone progress notes.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await complaintsApi.updateStatus(parseInt(selectedCompId), {
        status: newStatus,
        notes: progressNotes,
      });
      setSuccessMsg('Field progress notes recorded and broadcast to linked citizens!');
      setTimeout(() => navigate('/officer/dashboard'), 1400);
    } catch (err) {
      setError('Failed to update progress.');
    } finally {
      setSaving(false);
    }
  };

  const quickProgressSnippets = [
    'Arrived on site. Initial structural and electrical inspection underway.',
    'Mobile jetting suction machine deployed to clear line blockage.',
    'Excavation complete. Repair parts arriving from central warehouse.',
    'Temporary barricades placed around work area for pedestrian safety.',
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Update Progress
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Record on-site milestones and update ticket timeline.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center">
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5 text-xs">
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            Select Assigned Work Order *
          </label>
          <select
            required
            value={selectedCompId}
            onChange={handleCompChange}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-medium"
          >
            {complaints.length === 0 ? (
              <option value="">No assigned complaints available</option>
            ) : (
              complaints.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.complaint_code} — {c.title} ({c.status})
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            Update Workflow Status
          </label>
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-medium"
          >
            <option value="accepted">Accepted (Inspection Scheduled)</option>
            <option value="in_progress">In Progress (Active Work on Field)</option>
            <option value="resolution_submitted">Resolution Submitted (Work Done)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            Progress Notes & Action Detail *
          </label>
          <textarea
            required
            rows={4}
            value={progressNotes}
            onChange={(e) => setProgressNotes(e.target.value)}
            placeholder="Document current milestone: safety inspection results, machines deployed, estimated completion..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
          />
        </div>

        {/* Quick Snippet Chips */}
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
            Quick Milestone Templates
          </span>
          <div className="flex flex-wrap gap-1.5">
            {quickProgressSnippets.map((snip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setProgressNotes(snip)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-800 border border-slate-200 transition-colors text-left"
              >
                {snip.slice(0, 35)}...
              </button>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/officer/dashboard')}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !selectedCompId || !progressNotes.trim()}
            className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-xs disabled:opacity-50 flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{saving ? 'Logging...' : 'Broadcast Progress Update'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
