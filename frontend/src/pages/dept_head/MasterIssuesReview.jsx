import React, { useState, useEffect } from 'react';
import {
  GitMerge,
  Users,
  Search,
  Building2,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { masterComplaintsApi } from '../../api/client';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';

export const MasterIssuesReview = () => {
  const { user } = useAuth();
  const deptId = user?.department_id;

  const [masters, setMasters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMaster, setSelectedMaster] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const fetchMasters = async () => {
    setLoading(true);
    try {
      const res = await masterComplaintsApi.getAll({
        department_id: deptId || undefined,
      });
      setMasters(res.data.master_complaints || []);
    } catch (e) {
      console.error('Error fetching master complaints', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMasters();
  }, [deptId]);

  const handleOpenDetails = (m) => {
    setSelectedMaster(m);
    setDetailModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Master Issues
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Consolidated master issues and linked duplicate tickets.
          </p>
        </div>
      </div>

      {/* Grid of Master Complaints */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading master issues...</div>
        ) : masters.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No consolidated master issues found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-3.5 px-4">Master ID</th>
                  <th className="py-3.5 px-4">Consolidated Issue Title</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Impact / Duplicates</th>
                  <th className="py-3.5 px-4">Assigned Officer</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {masters.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                      #{m.master_code}
                    </td>

                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-semibold text-slate-800 line-clamp-1">{m.title}</div>
                      <div className="text-[11px] text-slate-400 truncate">{m.address || m.ward}</div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap font-medium">
                      {m.department?.name}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200 text-[11px]">
                          <Users className="w-3 h-3 text-teal-600" />
                          {m.unique_citizens_count || 1} Citizens
                        </span>
                        <span className="text-[10px] text-slate-400">
                          ({m.total_reports_count || 1} reports)
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-800">
                      {m.officer?.name || <span className="text-slate-400">Unassigned</span>}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityBadge level={m.priority_level} score={m.priority_score} showScore />
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={m.status} />
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(m)}
                        className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-[11px]"
                      >
                        Inspect Linked ({m.linked_complaints?.length || m.total_reports_count || 1})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Linked Complaints Inspection Modal */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Consolidated Master Complaint Dossier"
        maxWidth="max-w-2xl"
      >
        {selectedMaster && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="font-mono text-slate-500 font-bold">#{selectedMaster.master_code}</span>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5">{selectedMaster.title}</h3>
                <p className="text-slate-500 text-[11px] mt-0.5">{selectedMaster.address} • {selectedMaster.ward}</p>
              </div>
              <PriorityBadge level={selectedMaster.priority_level} score={selectedMaster.priority_score} showScore />
            </div>

            <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Reports</div>
                <div className="font-mono font-bold text-base text-slate-900">{selectedMaster.total_reports_count || 1}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Unique Citizens</div>
                <div className="font-mono font-bold text-base text-teal-700">{selectedMaster.unique_citizens_count || 1}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Community Votes</div>
                <div className="font-mono font-bold text-base text-purple-700">{selectedMaster.community_confirmations || 0}</div>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
                Linked Citizen Complaint Tickets (Preserving Every Citizen's ID)
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
                {(selectedMaster.linked_complaints || []).map((c, i) => (
                  <div key={c.id || i} className="p-3 bg-white flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{c.complaint_code}</span>
                        <span className="text-[10px] text-slate-500">by {c.citizen?.name || 'Citizen'}</span>
                      </div>
                      <div className="text-[11px] text-slate-600 truncate max-w-sm mt-0.5">{c.title}</div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      {c.created_at ? new Date(c.created_at).toLocaleDateString() : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold text-xs"
              >
                Close Dossier
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
