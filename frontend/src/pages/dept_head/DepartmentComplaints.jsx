import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Search,
  Filter,
  UserCheck,
  Building2,
  GitMerge,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { complaintsApi, officersApi } from '../../api/client';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';

export const DepartmentComplaints = () => {
  const { user } = useAuth();
  const deptId = user?.department_id || 1;

  const [complaints, setComplaints] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Reassignment modal
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [selectedComp, setSelectedComp] = useState(null);
  const [targetOfficerId, setTargetOfficerId] = useState('');
  const [submittingReassign, setSubmittingReassign] = useState(false);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const [cRes, oRes] = await Promise.all([
        complaintsApi.getAll({
          department_id: deptId,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: search.trim() || undefined,
        }),
        officersApi.getAll({ department_id: deptId }),
      ]);
      setComplaints(cRes.data.complaints || []);
      setOfficers(oRes.data.officers || []);
    } catch (e) {
      console.error('Error fetching department complaints', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [deptId, statusFilter]);

  const handleOpenReassign = (c) => {
    setSelectedComp(c);
    setTargetOfficerId(c.assigned_officer_id ? String(c.assigned_officer_id) : '');
    setReassignModalOpen(true);
  };

  const handleReassignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedComp || !targetOfficerId) return;
    setSubmittingReassign(true);
    try {
      await complaintsApi.reassign(selectedComp.id, {
        officer_id: parseInt(targetOfficerId),
      });
      setReassignModalOpen(false);
      fetchComplaints();
    } catch (err) {
      console.error('Error reassigning officer', err);
    } finally {
      setSubmittingReassign(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Department Issues
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            All incoming, in-progress, and resolved issues.
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {['all', 'assigned', 'in_progress', 'verification_pending', 'resolved'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'bg-purple-700 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'all' ? 'All' : st.replace(/_/g, ' ').toUpperCase()}
            </button>
          ))}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); fetchComplaints(); }} className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code or street..."
              className="pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 w-56"
            />
          </div>
          <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
            Filter
          </button>
        </form>
      </div>

      {/* Complaints Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading department records...</div>
        ) : complaints.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No complaints found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Title & Ward</th>
                  <th className="py-3 px-4">Responsible Officer</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                      <Link to={`/citizen/complaints/${c.id}`} className="hover:text-purple-700">
                        {c.complaint_code}
                      </Link>
                      {c.master_code && (
                        <div className="text-[10px] text-teal-700 font-mono">#{c.master_code}</div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-semibold text-slate-800 line-clamp-1">{c.title}</div>
                      <div className="text-[11px] text-slate-400 truncate">{c.address || c.ward}</div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {c.officer ? (
                        <div>
                          <div className="font-semibold text-slate-800">{c.officer.name}</div>
                          <div className="text-[10px] text-slate-400">{c.officer.designation}</div>
                        </div>
                      ) : (
                        <span className="text-rose-600 font-semibold text-[11px]">Unassigned</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityBadge level={c.priority_level} score={c.priority_score} showScore />
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={c.status} />
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenReassign(c)}
                          className="px-2.5 py-1 rounded-lg border border-purple-200 text-purple-700 hover:bg-purple-50 text-[11px] font-semibold"
                        >
                          Reassign
                        </button>
                        <Link
                          to={`/citizen/complaints/${c.id}`}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-[11px]"
                        >
                          Dossier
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

      {/* Reassignment Modal */}
      <Modal
        isOpen={reassignModalOpen}
        onClose={() => setReassignModalOpen(false)}
        title="Override Officer Assignment"
        maxWidth="max-w-md"
      >
        {selectedComp && (
          <form onSubmit={handleReassignSubmit} className="space-y-4 text-xs">
            <div>
              <span className="font-mono text-slate-500">#{selectedComp.complaint_code}</span>
              <h4 className="text-sm font-bold text-slate-900 mt-0.5">{selectedComp.title}</h4>
              <p className="text-slate-500 mt-1">Ward: {selectedComp.ward}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Select Responsible Field Officer *
              </label>
              <select
                required
                value={targetOfficerId}
                onChange={(e) => setTargetOfficerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
              >
                <option value="">Choose Officer</option>
                {officers.map((off) => (
                  <option key={off.id} value={off.id}>
                    {off.user?.name} ({off.designation}) — {off.active_cases_count}/{off.max_active_cases} cases ({off.rating}★)
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReassignModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReassign || !targetOfficerId}
                className="px-5 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold shadow-xs disabled:opacity-50"
              >
                {submittingReassign ? 'Reassigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
