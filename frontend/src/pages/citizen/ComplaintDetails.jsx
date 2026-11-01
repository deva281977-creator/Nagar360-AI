import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Clock,
  User,
  Phone,
  Building2,
  GitMerge,
  Star,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { complaintsApi } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { StatusTimeline } from '../../components/common/StatusTimeline';
import { MapComponent } from '../../components/common/MapComponent';
import { Modal } from '../../components/common/Modal';

export const ComplaintDetails = () => {
  const { id } = useParams();
  const { t } = useLanguage();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Rating modal
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [ratingVal, setRatingVal] = useState(5);
  const [comments, setComments] = useState('');
  const [savingRating, setSavingRating] = useState(false);
  const [ratedSuccess, setRatedSuccess] = useState(false);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const res = await complaintsApi.getById(id);
      setComplaint(res.data.complaint);
      if (res.data.complaint?.feedback) {
        setRatingVal(res.data.complaint.feedback.rating || 5);
        setComments(res.data.complaint.feedback.comments || '');
      }
    } catch (e) {
      setError('Failed to load complaint details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setSavingRating(true);
    try {
      await complaintsApi.submitFeedback(complaint.id, {
        rating: ratingVal,
        comments,
        is_satisfied: ratingVal >= 3,
      });
      setRatedSuccess(true);
      fetchDetails();
      setTimeout(() => setRatingModalOpen(false), 1200);
    } catch (e) {
      console.error('Error saving feedback', e);
    } finally {
      setSavingRating(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-xs text-slate-400">
        Loading complaint dossier #{id}...
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <h3 className="text-sm font-bold text-slate-800">Complaint Not Found</h3>
        <p className="text-xs text-slate-500 mt-1">{error || 'Please verify the ticket ID'}</p>
        <Link to="/citizen/my-complaints" className="mt-4 inline-block text-xs font-semibold text-teal-600">
          Back to My Complaints
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Breadcrumb & Action */}
      <div className="flex items-center justify-between">
        <Link
          to="/citizen/my-complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Complaints</span>
        </Link>

        {complaint.status === 'resolved' && (
          <button
            type="button"
            onClick={() => {
              setRatedSuccess(false);
              setRatingModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100 transition-colors shadow-2xs"
          >
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span>{complaint.feedback ? 'Update Feedback' : 'Rate Resolution'}</span>
          </button>
        )}
      </div>

      {/* Main Dossier Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        {/* Ticket Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-extrabold text-slate-900">
                {complaint.complaint_code}
              </span>
              <StatusBadge status={complaint.status} />
              <PriorityBadge level={complaint.priority_level} score={complaint.priority_score} showScore />
            </div>
            <p className="text-xs text-slate-400">
              Reported {new Date(complaint.created_at).toLocaleDateString()} by {complaint.citizen?.name}
            </p>
          </div>

          {complaint.master_code && (
            <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200 text-right">
              <div className="text-[10px] font-bold text-teal-800 uppercase tracking-wider">
                Master Issue
              </div>
              <div className="font-mono font-bold text-xs text-teal-900">
                #{complaint.master_code}
              </div>
            </div>
          )}
        </div>

        {/* Title & Description */}
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <h2 className="text-lg font-bold text-slate-900">{complaint.title}</h2>
            {complaint.reporting_mode && complaint.reporting_mode !== 'text' && (
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 uppercase">
                {complaint.reporting_mode === 'multimodal'
                  ? '⚡ Voice + Photo'
                  : complaint.reporting_mode === 'voice'
                  ? '🎙️ Voice'
                  : '📷 Photo'}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
            {complaint.description}
          </p>

          {complaint.voice_transcript && (
            <div className="mt-3 p-3 rounded-xl bg-teal-50/60 border border-teal-200/80 text-xs space-y-1">
              <span className="text-[11px] font-bold text-teal-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                Original Speech Transcript:
              </span>
              <p className="text-teal-800 italic font-medium">"{complaint.voice_transcript}"</p>
            </div>
          )}
        </div>

        {/* Attached Photo */}
        {complaint.image_url && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-slate-700">Defect Photo</h4>
              {complaint.ai_vision_provider && (
                <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                  Verified: {complaint.ai_vision_provider}
                </span>
              )}
            </div>
            <img
              src={complaint.image_url}
              alt="Complaint Photo"
              className="max-h-64 rounded-xl border border-slate-200 object-cover shadow-2xs"
            />
          </div>
        )}

        {/* Status Timeline */}
        <div className="pt-2 border-t border-slate-100">
          <h3 className="text-xs font-bold text-slate-800 mb-2">
            Timeline
          </h3>
          <StatusTimeline
            history={complaint.timeline || []}
            currentStatus={complaint.status}
          />
        </div>

        {/* Before and After Repair Evidence (if resolution submitted) */}
        {complaint.resolution_evidence && (
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Resolution Evidence
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {complaint.resolution_evidence.before_image_url && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    Before:
                  </span>
                  <img
                    src={complaint.resolution_evidence.before_image_url}
                    alt="Before"
                    className="w-full h-44 object-cover rounded-xl border border-slate-200"
                  />
                </div>
              )}
              {complaint.resolution_evidence.after_image_url && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-emerald-700 uppercase">
                    After:
                  </span>
                  <img
                    src={complaint.resolution_evidence.after_image_url}
                    alt="After"
                    className="w-full h-44 object-cover rounded-xl border border-emerald-300 ring-2 ring-emerald-500/10"
                  />
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
              <div className="font-semibold text-slate-800">
                Work Notes:
              </div>
              <p className="text-slate-600 leading-relaxed">
                {complaint.resolution_evidence.work_notes}
              </p>
              {complaint.resolution_evidence.verification_notes && (
                <div className="mt-2 pt-2 border-t border-slate-200 text-emerald-800 font-medium text-[11px]">
                  Sign-Off: {complaint.resolution_evidence.verification_notes}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Responsible Officer & Department Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Assigned Officer
            </span>
            {complaint.officer ? (
              <div>
                <div className="font-bold text-slate-900">{complaint.officer.name}</div>
                <div className="text-[11px] text-slate-500">{complaint.officer.designation}</div>
                {complaint.officer.phone && (
                  <div className="flex items-center gap-1.5 text-[11px] text-teal-700 font-mono mt-1">
                    <Phone className="w-3 h-3" />
                    <span>{complaint.officer.phone}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-500">Auto-routing in progress</div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Department & Location
            </span>
            <div>
              <div className="font-bold text-slate-900">{complaint.department?.name}</div>
              <div className="text-[11px] text-slate-500">{complaint.address || complaint.ward}</div>
              <div className="text-[11px] text-slate-400 font-mono mt-1">
                SLA: {complaint.department?.sla_hours || 48} Hours Standard
              </div>
            </div>
          </div>
        </div>

        {/* Geolocation Map */}
        {complaint.latitude && complaint.longitude && (
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-slate-800">Location Map</h4>
              <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                <span>{complaint.latitude}, {complaint.longitude}</span>
                {complaint.location_accuracy && (
                  <span className="text-teal-700 font-semibold bg-teal-50 px-1.5 py-0.5 rounded">
                    ±{complaint.location_accuracy}m accuracy
                  </span>
                )}
              </div>
            </div>
            <MapComponent
              points={[complaint]}
              selectedPoint={complaint}
              accuracy={complaint.location_accuracy}
              height="220px"
            />
          </div>
        )}
      </div>

      {/* Citizen Feedback Modal */}
      <Modal
        isOpen={ratingModalOpen}
        onClose={() => setRatingModalOpen(false)}
        title="Rate Resolution"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleFeedbackSubmit} className="space-y-4">
          {ratedSuccess ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs text-center font-bold">
              Thank you! Your feedback has been verified and recorded.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Rate resolution quality (1 to 5 Stars):
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingVal(star)}
                      className="p-1 text-slate-300 hover:text-amber-400 transition-colors"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= ratingVal
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold text-slate-700">
                    {ratingVal} Stars
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Comments
                </label>
                <textarea
                  rows={3}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Share details regarding the repair..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRatingModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingRating}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-xs disabled:opacity-50"
                >
                  {savingRating ? 'Saving...' : 'Submit Feedback'}
                </button>
              </div>
            </>
          )}
        </form>
      </Modal>
    </div>
  );
};
