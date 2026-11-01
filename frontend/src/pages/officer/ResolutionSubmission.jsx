import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { complaintsApi, uploadApi } from '../../api/client';

export const ResolutionSubmission = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [selectedCompId, setSelectedCompId] = useState('');
  const [beforeImg, setBeforeImg] = useState('');
  const [afterImg, setAfterImg] = useState('');
  const [workNotes, setWorkNotes] = useState('');
  const [materialsUsed, setMaterialsUsed] = useState('');
  const [timeSpent, setTimeSpent] = useState('2.5');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchActive = async () => {
      try {
        const officerId = user?.officer_profile?.id;
        const res = await complaintsApi.getAll({
          officer_id: officerId,
        });
        const activeOnly = (res.data.complaints || []).filter(
          (c) => c.status === 'in_progress' || c.status === 'accepted'
        );
        setComplaints(activeOnly);
        if (activeOnly.length > 0) {
          setSelectedCompId(String(activeOnly[0].id));
          setBeforeImg(activeOnly[0].image_url || '');
        }
      } catch (e) {
        console.error('Error loading active tickets', e);
      }
    };
    fetchActive();
  }, [user]);

  const handleCompChange = (e) => {
    const id = e.target.value;
    setSelectedCompId(id);
    const found = complaints.find((c) => String(c.id) === id);
    if (found) {
      setBeforeImg(found.image_url || '');
    }
  };

  const handleUpload = async (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadApi.uploadImage(file);
      if (type === 'before') setBeforeImg(res.data.url);
      else setAfterImg(res.data.url);
    } catch (err) {
      setError('Photo upload failed. Please ensure file is valid JPG/PNG.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCompId || !workNotes.trim()) {
      setError('Please select a work order and enter detailed resolution work notes.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await complaintsApi.submitResolution(parseInt(selectedCompId), {
        before_image_url: beforeImg,
        after_image_url: afterImg,
        work_notes: workNotes,
        materials_used: materialsUsed,
        time_spent_hours: parseFloat(timeSpent) || 2.0,
      });
      setSuccess(true);
      setTimeout(() => navigate('/officer/dashboard'), 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit resolution.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Submit Resolution
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Upload before/after photos and work notes for sign-off.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center">
          ✓ Resolution evidence submitted successfully! Forwarded to Department Head for verification.
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5 text-xs">
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            Select Active Assigned Complaint *
          </label>
          <select
            required
            value={selectedCompId}
            onChange={handleCompChange}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-medium"
          >
            {complaints.length === 0 ? (
              <option value="">No active in-progress complaints available</option>
            ) : (
              complaints.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.complaint_code} — {c.title} ({c.ward})
                </option>
              ))
            )}
          </select>
        </div>

        {/* Before and After Image Upload Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {/* Before Image */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
            <span className="font-bold text-slate-700 block">1. Before Repair Photo</span>
            {beforeImg ? (
              <div className="relative">
                <img src={beforeImg} alt="Before" className="w-full h-36 object-cover rounded-xl border border-slate-200" />
                <button
                  type="button"
                  onClick={() => setBeforeImg('')}
                  className="absolute top-2 right-2 p-1 bg-white/80 hover:bg-white rounded-lg text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="w-full h-36 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                No before photo attached
              </div>
            )}
            <label className="cursor-pointer inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-700 hover:underline">
              <Upload className="w-3 h-3" />
              <span>{uploading ? 'Uploading...' : 'Upload/Change Before Photo'}</span>
              <input type="file" accept="image/*" onChange={(e) => handleUpload(e, 'before')} className="hidden" />
            </label>
          </div>

          {/* After Image */}
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/20 space-y-2">
            <span className="font-bold text-emerald-800 block">2. Completed Repair Photo *</span>
            {afterImg ? (
              <div className="relative">
                <img src={afterImg} alt="After" className="w-full h-36 object-cover rounded-xl border border-emerald-300 ring-2 ring-emerald-500/10" />
                <button
                  type="button"
                  onClick={() => setAfterImg('')}
                  className="absolute top-2 right-2 p-1 bg-white/80 hover:bg-white rounded-lg text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="w-full h-36 rounded-xl border border-dashed border-emerald-300 bg-white flex items-center justify-center text-emerald-700 font-semibold text-center p-3">
                Upload image of completed repair site
              </div>
            )}
            <label className="cursor-pointer inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:underline">
              <Camera className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Choose Completed Photo'}</span>
              <input type="file" accept="image/*" onChange={(e) => handleUpload(e, 'after')} className="hidden" />
            </label>
          </div>
        </div>

        {/* Detailed Work Notes */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            Technical Action Notes & Inspection Report *
          </label>
          <textarea
            required
            rows={4}
            value={workNotes}
            onChange={(e) => setWorkNotes(e.target.value)}
            placeholder="Document all field actions: excavated trench, replaced 150W fixture, tested underground continuity at 230V, sealed junction box, backfilled pavement..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Materials / Spare Parts Used
            </label>
            <input
              type="text"
              value={materialsUsed}
              onChange={(e) => setMaterialsUsed(e.target.value)}
              placeholder="e.g. 150W LED bulb, 2 bags cold mix asphalt, collar clamp"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Time Spent on Field (Hours)
            </label>
            <input
              type="number"
              step="0.5"
              value={timeSpent}
              onChange={(e) => setTimeSpent(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-mono"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/officer/dashboard')}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !selectedCompId || !workNotes.trim()}
            className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-xs disabled:opacity-50 flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{submitting ? 'Submitting...' : 'Submit for Head Verification'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
