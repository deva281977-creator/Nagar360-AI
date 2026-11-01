import React, { useState, useEffect } from 'react';
import {
  MapPin,
  ThumbsUp,
  AlertTriangle,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  GitMerge,
  Search,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { masterComplaintsApi } from '../../api/client';
import { MapComponent } from '../../components/common/MapComponent';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { StatusBadge } from '../../components/common/StatusBadge';

export const NearbyIssues = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [masters, setMasters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [votingId, setVotingId] = useState(null);

  const fetchMasters = async () => {
    try {
      const res = await masterComplaintsApi.getAll({
        status: 'in_progress',
        lat: 13.0418,
        lng: 80.2341,
      });
      const data = res.data.master_complaints || [];
      setMasters(data);
      if (data.length > 0 && !selectedIssue) {
        setSelectedIssue(data[0]);
      }
    } catch (e) {
      console.error('Error loading nearby issues', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMasters();
  }, []);

  const handleConfirm = async (masterId, confirmationType) => {
    setVotingId(masterId);
    setFeedbackMsg('');
    try {
      const res = await masterComplaintsApi.confirm(masterId, {
        confirmation_type: confirmationType,
        note: confirmationType === 'report_worsened' ? 'Resident reported condition degraded' : 'Verified ongoing issue',
      });
      setFeedbackMsg(`✓ Confirmation recorded! Dynamic priority score updated to ${res.data.priority_score}.`);
      fetchMasters();
    } catch (err) {
      setFeedbackMsg(err.response?.data?.error || 'You have already confirmed this issue.');
    } finally {
      setVotingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {t('nearbyIssues', 'Nearby Issues')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Confirm ongoing issues or report worsening conditions.
          </p>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center justify-between">
          <span>{feedbackMsg}</span>
          <button onClick={() => setFeedbackMsg('')} className="text-teal-600 hover:text-teal-900 text-xs">Dismiss</button>
        </div>
      )}

      {/* Main Grid: Interactive Map + Master Issues Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Map */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800">
                Ward Map
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {masters.length} active issues
              </span>
            </div>

            <div className="mt-3">
              <MapComponent
                points={masters}
                selectedPoint={selectedIssue}
                height="420px"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Community Issues Feed with Confirmation Actions */}
        <div className="lg:col-span-5 space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {loading ? (
            <div className="p-10 text-center text-xs text-slate-400">Loading issues...</div>
          ) : (
            masters.map((m) => {
              const isSelected = selectedIssue?.id === m.id;

              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedIssue(m)}
                  className={`bg-white rounded-2xl border p-4.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-teal-500 ring-2 ring-teal-500/10 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-slate-900">
                      #{m.master_code}
                    </span>
                    <PriorityBadge level={m.priority_level} score={m.priority_score} showScore />
                  </div>

                  <h3 className="text-xs font-bold text-slate-900 mt-2 line-clamp-1">
                    {m.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">
                    {m.description}
                  </p>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2.5">
                    <div className="flex items-center gap-1.5 font-medium text-slate-700">
                      <Users className="w-3.5 h-3.5 text-teal-600" />
                      <span>{m.unique_citizens_count || 1} citizens</span>
                    </div>
                    <span className="text-teal-700 font-semibold font-mono">
                      {m.community_confirmations} confirmed
                    </span>
                  </div>

                  {/* Confirmation Action Buttons */}
                  <div className="mt-3 grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={votingId === m.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleConfirm(m.id, 'confirm_exists');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                      title="Confirm this issue is currently affecting the street"
                    >
                      <ThumbsUp className="w-3 h-3 text-teal-600" />
                      <span>Still Exists</span>
                    </button>

                    <button
                      type="button"
                      disabled={votingId === m.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleConfirm(m.id, 'report_worsened');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                      title="Report condition has worsened to escalate priority"
                    >
                      <AlertTriangle className="w-3 h-3 text-rose-600" />
                      <span>Worsened</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
