import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Upload,
  MapPin,
  AlertTriangle,
  GitMerge,
  CheckCircle2,
  Clock,
  Building2,
  X,
  ArrowRight,
  ShieldAlert,
  Mic,
  MicOff,
  Camera,
  RotateCcw,
  Volume2,
  Eye,
  Edit3,
  FileText,
  Layers,
  Info,
  Check,
  AlertCircle,
  Navigation,
  Crosshair,
  Compass,
  CheckCircle,
  RefreshCw,
  LocateFixed
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { complaintsApi, departmentsApi, uploadApi, aiApi, geoApi } from '../../api/client';
import { MapComponent } from '../../components/common/MapComponent';
import { Modal } from '../../components/common/Modal';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { getDevicePosition, captureDevicePhoto, isNative } from '../../utils/mobile';

export const ReportComplaint = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  // Reporting Modes: 'write', 'voice', 'image', 'multimodal'
  const [activeMode, setActiveMode] = useState('write');

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    department_id: '',
    category: '',
    severity: 'medium',
    address: 'Panagal Park, T. Nagar, Chennai',
    landmark: 'Near bus shelter',
    ward: user?.ward || 'Ward 117 (T. Nagar)',
    city: user?.city || 'Chennai',
    latitude: 13.0418,
    longitude: 80.2341,
    location_accuracy: null,
    image_url: '',
    audio_url: '',
    voice_transcript: '',
    original_description: '',
    ai_generated_description: '',
    reporting_mode: 'write',
    ai_vision_provider: '',
  });

  const [departments, setDepartments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // AI Live NLP Analysis state (for manual typing)
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const debounceTimer = useRef(null);

  // Duplicate prompt modal
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);

  // --- 1. VOICE-TO-TEXT STATE ---
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceLanguage, setVoiceLanguage] = useState(language === 'ta' ? 'ta-IN' : 'en-IN');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const recognitionRef = useRef(null);
  const timerIntervalRef = useRef(null);

  // --- 2. AI VISION STATE ---
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [imageAnalysisResult, setImageAnalysisResult] = useState(null);
  const [imageRejectionError, setImageRejectionError] = useState('');

  // --- 3. MULTIMODAL SYNTHESIS & PREVIEW STATE ---
  const [synthesizing, setSynthesizing] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // --- 4. GEOLOCATION & MAP STATE ---
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [reverseGeocoding, setReverseGeocoding] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [locationAccuracy, setLocationAccuracy] = useState(null);
  const [nearbyComplaints, setNearbyComplaints] = useState([]);
  const [geocodingAttribution, setGeocodingAttribution] = useState('Data © OpenStreetMap contributors, ODbL 1.0');

  // Fetch departments and initial nearby complaints on mount
  useEffect(() => {
    const fetchDepts = async () => {
      try {
        const res = await departmentsApi.getAll();
        setDepartments(res.data.departments || []);
      } catch (e) {
        console.error('Error loading departments', e);
      }
    };
    fetchDepts();
    fetchNearbyComplaints(formData.latitude, formData.longitude);
  }, []);

  // Sync voice language with global language toggle if citizen changes it
  useEffect(() => {
    setVoiceLanguage(language === 'ta' ? 'ta-IN' : 'en-IN');
  }, [language]);

  // Check Web Speech API availability
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  // Live AI NLP Analysis as user types description
  useEffect(() => {
    if (!formData.description || formData.description.trim().length < 10) {
      setAiAnalysis(null);
      return;
    }

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(async () => {
      setAnalyzing(true);
      try {
        const res = await complaintsApi.analyze({
          title: formData.title,
          description: formData.description,
          latitude: formData.latitude,
          longitude: formData.longitude,
          ward: formData.ward,
        });

        const analysis = res.data.analysis;
        setAiAnalysis(analysis);

        // Auto-select department and category if not manually selected
        if (!formData.department_id && analysis.department_id) {
          setFormData((prev) => ({
            ...prev,
            department_id: String(analysis.department_id),
            category: analysis.category,
            severity: analysis.severity,
          }));
        }

        if (analysis.duplicate_candidates && analysis.duplicate_candidates.length > 0) {
          const topCandidate = analysis.duplicate_candidates[0];
          if (topCandidate.composite_score >= 0.65 || topCandidate.is_auto_duplicate) {
            setSelectedCandidate(topCandidate);
          }
        }
      } catch (e) {
        console.error('Live AI analysis error', e);
      } finally {
        setAnalyzing(false);
      }
    }, 600);

    return () => clearTimeout(debounceTimer.current);
  }, [formData.description, formData.title, formData.latitude, formData.longitude]);

  // -------------------------------------------------------------
  // GEOLOCATION & REVERSE GEOCODING LOGIC
  // -------------------------------------------------------------
  const handleUseCurrentLocation = async () => {
    setLocationError('');
    setDetectingLocation(true);

    try {
      const position = await getDevicePosition({ enableHighAccuracy: true, timeout: 12000 });
      const { latitude, longitude, accuracy } = position;
      const cleanLat = Number(latitude.toFixed(6));
      const cleanLng = Number(longitude.toFixed(6));
      const roundedAcc = accuracy ? Math.round(accuracy) : null;

      setLocationAccuracy(roundedAcc);
      setFormData((prev) => ({
        ...prev,
        latitude: cleanLat,
        longitude: cleanLng,
        location_accuracy: roundedAcc,
      }));

      setDetectingLocation(false);
      setLocationConfirmed(false); // Reset confirmation to prompt user review

      // Reverse geocode to readable street address
      await reverseGeocodeLocation(cleanLat, cleanLng);
      // Refresh nearby complaints around this detected point
      await fetchNearbyComplaints(cleanLat, cleanLng);
    } catch (err) {
      setDetectingLocation(false);
      let errorMsg = 'Unable to determine your GPS coordinates. Please select your defect location on the map.';
      if (err.code === 1 || err.message?.includes('denied')) {
        errorMsg = 'Location permission was denied. Please allow location access in your device/browser settings or drag the marker to your issue site.';
      } else if (err.code === 2 || err.message?.includes('unavailable')) {
        errorMsg = 'Location information is currently unavailable. Please verify device location settings or click on the map.';
      } else if (err.code === 3 || err.message?.includes('timed out')) {
        errorMsg = 'Location request timed out. Please try again or drag the pin on the map.';
      }
      setLocationError(errorMsg);
    }
  };

  const reverseGeocodeLocation = async (lat, lng) => {
    setReverseGeocoding(true);
    try {
      const res = await geoApi.reverseGeocode(lat, lng);
      const data = res.data;
      if (data && data.address) {
        setFormData((prev) => ({
          ...prev,
          address: data.address,
          ward: data.ward || prev.ward,
          city: data.city || prev.city,
        }));
        if (data.attribution) {
          setGeocodingAttribution(data.attribution);
        }
      }
    } catch (e) {
      console.error('Reverse geocode error:', e);
    } finally {
      setReverseGeocoding(false);
    }
  };

  const fetchNearbyComplaints = async (lat, lng) => {
    try {
      const res = await geoApi.getNearbyComplaints(lat, lng, 1500);
      setNearbyComplaints(res.data.nearby_complaints || []);
    } catch (e) {
      console.error('Error fetching nearby complaints:', e);
    }
  };

  const handleLocationSelect = async (lat, lng) => {
    const cleanLat = Number(lat.toFixed(6));
    const cleanLng = Number(lng.toFixed(6));

    setFormData((prev) => ({
      ...prev,
      latitude: cleanLat,
      longitude: cleanLng,
      location_accuracy: null, // manual placement indicates refined pin
    }));
    setLocationAccuracy(null);
    setLocationConfirmed(false);
    setLocationError('');

    await reverseGeocodeLocation(cleanLat, cleanLng);
    await fetchNearbyComplaints(cleanLat, cleanLng);
  };

  const handleConfirmLocation = () => {
    setLocationConfirmed(true);
  };

  // -------------------------------------------------------------
  // VOICE-TO-TEXT HANDLERS
  // -------------------------------------------------------------
  const startRecording = () => {
    setError('');
    setMicPermissionDenied(false);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      setError('Web Speech API is not supported in this browser. Please type manually or upload an audio file.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = voiceLanguage;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsRecording(true);
        setRecordingSeconds(0);
        timerIntervalRef.current = setInterval(() => {
          setRecordingSeconds((prev) => prev + 1);
        }, 1000);
      };

      recognition.onresult = (event) => {
        let finalTrans = '';
        for (let i = 0; i < event.results.length; i++) {
          finalTrans += event.results[i][0].transcript + ' ';
        }
        const clean = finalTrans.trim();
        setVoiceTranscript(clean);

        // Update form description dynamically
        setFormData((prev) => ({
          ...prev,
          description: clean,
          voice_transcript: clean,
          original_description: clean,
          reporting_mode: activeMode === 'multimodal' ? 'multimodal' : 'voice',
        }));
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicPermissionDenied(true);
          setError('Microphone permission denied. Please allow microphone access in your browser or type your issue.');
        } else if (event.error !== 'no-speech') {
          setError(`Speech recognition encountered an issue (${event.error}). You can continue speaking or type manually.`);
        }
        stopRecording();
      };

      recognition.onend = () => {
        setIsRecording(false);
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Failed to initialize speech recognition', err);
      setError('Unable to activate microphone. Please verify device settings.');
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Already stopped
      }
    }
    setIsRecording(false);
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

    if (voiceTranscript) {
      triggerVoiceStructuring(voiceTranscript);
    }
  };

  const clearVoiceTranscript = () => {
    if (isRecording) stopRecording();
    setVoiceTranscript('');
    setFormData((prev) => ({
      ...prev,
      description: '',
      voice_transcript: '',
      title: '',
    }));
  };

  const triggerVoiceStructuring = async (transcriptText) => {
    try {
      const res = await aiApi.synthesize({
        voice_text: transcriptText,
        image_analysis: imageAnalysisResult,
        language: voiceLanguage.startsWith('ta') ? 'ta' : 'en',
      });

      const structured = res.data;
      setFormData((prev) => ({
        ...prev,
        title: prev.title || structured.title,
        description: structured.description || transcriptText,
        ai_generated_description: structured.description,
        voice_transcript: transcriptText,
        department_id: structured.department_id ? String(structured.department_id) : prev.department_id,
        category: structured.category || prev.category,
        severity: structured.severity || prev.severity,
        reporting_mode: activeMode === 'multimodal' ? 'multimodal' : 'voice',
      }));
    } catch (e) {
      console.error('Error auto-structuring voice', e);
    }
  };

  // -------------------------------------------------------------
  // AI IMAGE ANALYSIS HANDLERS
  // -------------------------------------------------------------
  const processImageFile = async (file) => {
    if (!file) return;

    setImageRejectionError('');
    setAnalyzingImage(true);
    setUploading(true);

    try {
      const uploadRes = await uploadApi.uploadImage(file);
      const imageUrl = uploadRes.data.url;

      setFormData((prev) => ({
        ...prev,
        image_url: imageUrl,
        reporting_mode: activeMode === 'multimodal' ? 'multimodal' : 'image',
      }));

      const visionRes = await aiApi.analyzeImage({
        image_url: imageUrl,
        filename: file.name,
        hint: formData.description || formData.title,
      });

      const visionData = visionRes.data;

      if (!visionData.is_civic_issue) {
        setImageRejectionError(
          visionData.error ||
            'The uploaded image does not appear to show a recognizable municipal civic problem or is unclear. Please provide a clear photograph of the defect or describe it manually.'
        );
        setImageAnalysisResult(null);
        return;
      }

      setImageAnalysisResult(visionData);

      setFormData((prev) => ({
        ...prev,
        title: prev.title || visionData.title,
        description: prev.description ? `${prev.description}\n\nVisual Context: ${visionData.description}` : visionData.description,
        ai_generated_description: visionData.description,
        department_id: visionData.department_id ? String(visionData.department_id) : prev.department_id,
        category: visionData.category || prev.category,
        severity: visionData.severity || prev.severity,
        ai_vision_provider: visionData.provider_label || visionData.provider,
        reporting_mode: activeMode === 'multimodal' ? 'multimodal' : 'image',
      }));
    } catch (err) {
      console.error('Vision analysis error', err);
      setImageRejectionError('Could not complete AI image analysis. You can still submit your complaint with this photo.');
    } finally {
      setAnalyzingImage(false);
      setUploading(false);
    }
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    await processImageFile(file);
  };

  const handleNativeCamera = async () => {
    const photoFile = await captureDevicePhoto();
    if (photoFile) {
      await processImageFile(photoFile);
    }
  };

  const removeImage = () => {
    setImageAnalysisResult(null);
    setImageRejectionError('');
    setFormData((prev) => ({
      ...prev,
      image_url: '',
      ai_vision_provider: '',
    }));
  };

  // -------------------------------------------------------------
  // COMBINED MULTIMODAL SYNTHESIS
  // -------------------------------------------------------------
  const handleMultimodalSynthesize = async () => {
    if (!formData.image_url && !voiceTranscript && !formData.description) {
      setError('Please provide a photo or voice recording to run AI Multimodal Synthesis.');
      return;
    }

    setSynthesizing(true);
    setError('');

    try {
      const res = await aiApi.synthesize({
        voice_text: voiceTranscript || formData.description,
        image_analysis: imageAnalysisResult,
        manual_notes: formData.description,
        language: voiceLanguage.startsWith('ta') ? 'ta' : 'en',
      });

      const synthesized = res.data;

      setFormData((prev) => ({
        ...prev,
        title: synthesized.title,
        description: synthesized.description,
        ai_generated_description: synthesized.description,
        voice_transcript: synthesized.voice_transcript || prev.voice_transcript,
        department_id: synthesized.department_id ? String(synthesized.department_id) : prev.department_id,
        category: synthesized.category,
        severity: synthesized.severity,
        reporting_mode: 'multimodal',
        ai_vision_provider: synthesized.provider_label || synthesized.provider,
      }));

      setShowPreviewModal(true);
    } catch (err) {
      console.error('Synthesis error:', err);
      setError('AI synthesis failed to complete. You can review and edit your fields manually.');
    } finally {
      setSynthesizing(false);
    }
  };

  // -------------------------------------------------------------
  // FORM & SUBMISSION HANDLERS
  // -------------------------------------------------------------
  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e, forceLinkMasterId = null) => {
    if (e) e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) {
      setError('Please provide a title and detailed description of the civic problem.');
      return;
    }

    // Auto-confirm location if not explicitly clicked
    if (!locationConfirmed) {
      setLocationConfirmed(true);
    }

    // Check duplicate candidates
    if (aiAnalysis?.duplicate_candidates?.length > 0 && forceLinkMasterId === null && !duplicateModalOpen) {
      setSelectedCandidate(aiAnalysis.duplicate_candidates[0]);
      setDuplicateModalOpen(true);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const payload = {
        ...formData,
        link_to_master_id: forceLinkMasterId,
      };

      const res = await complaintsApi.create(payload);
      const newComp = res.data.complaint;
      navigate(`/citizen/complaints/${newComp.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit complaint. Please check fields.');
    } finally {
      setSubmitting(false);
      setShowPreviewModal(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          {t('reportIssue', 'Report Issue')}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Describe the defect by voice, photo, or text. AI routes and triages automatically.
        </p>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 shadow-2xs">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Duplicate Alert Banner */}
      {selectedCandidate && (
        <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-teal-600 text-white shrink-0 mt-0.5">
              <GitMerge className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-teal-900">
                  Potential Duplicate Found Nearby ({Math.round(selectedCandidate.distance_meters)}m away)
                </span>
                <span className="font-mono text-[11px] font-semibold text-teal-700">
                  #{selectedCandidate.master_code}
                </span>
              </div>
              <p className="text-xs text-teal-800 mt-0.5 line-clamp-1">
                "{selectedCandidate.title}" — {selectedCandidate.address}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDuplicateModalOpen(true)}
            className="px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs shadow-2xs"
          >
            Review Consolidation Options
          </button>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SECTION: REPORT YOUR ISSUE (Mode Switcher) */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600" />
              <span>Report Your Issue</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Choose input method:
            </p>
          </div>

          {/* Mode Selector Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveMode('write')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeMode === 'write'
                  ? 'bg-white text-teal-800 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Write</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMode('voice')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeMode === 'voice'
                  ? 'bg-teal-600 text-white shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Speak 🎙</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMode('image')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeMode === 'image'
                  ? 'bg-teal-600 text-white shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Upload Image 📷</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMode('multimodal')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeMode === 'multimodal'
                  ? 'bg-slate-900 text-white shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-teal-400" />
              <span>Voice + Image ⚡</span>
            </button>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* MODE 1 & 4: VOICE-TO-TEXT PANEL */}
        {/* ------------------------------------------------------------- */}
        {(activeMode === 'voice' || activeMode === 'multimodal') && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-teal-50/50 to-slate-50 border border-teal-200/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-xl text-white ${isRecording ? 'bg-rose-600 animate-pulse' : 'bg-teal-600'}`}>
                  <Mic className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    Voice Complaint
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Speak naturally in Tamil or English.
                  </p>
                </div>
              </div>

              {/* Language Selector for Voice */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500">Language:</span>
                <select
                  value={voiceLanguage}
                  onChange={(e) => setVoiceLanguage(e.target.value)}
                  disabled={isRecording}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20"
                >
                  <option value="ta-IN">தமிழ் (Tamil)</option>
                  <option value="en-IN">English (India)</option>
                  <option value="en-US">English (US)</option>
                </select>
              </div>
            </div>

            {/* Microphone Permission Warning / Unsupported Browser */}
            {micPermissionDenied && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>
                  Microphone access blocked. Click lock icon in browser URL bar to allow microphone permissions.
                </span>
              </div>
            )}

            {!speechSupported && (
              <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0 text-teal-600" />
                <span>
                  Web Speech API is not supported in this browser. Please type or upload an audio file.
                </span>
              </div>
            )}

            {/* Recording Controls & Visualizer */}
            <div className="flex flex-wrap items-center gap-3">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-transform active:scale-95 cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                  <span>Speak</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs animate-pulse cursor-pointer"
                >
                  <MicOff className="w-4 h-4" />
                  <span>Stop ({recordingSeconds}s)</span>
                </button>
              )}

              {voiceTranscript && !isRecording && (
                <>
                  <button
                    type="button"
                    onClick={startRecording}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-teal-600" />
                    <span>Speak Again</span>
                  </button>

                  <button
                    type="button"
                    onClick={clearVoiceTranscript}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 font-semibold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                </>
              )}

              {isRecording && (
                <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200">
                  <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                  <span className="text-[11px] font-bold text-rose-700">Listening...</span>
                </div>
              )}
            </div>

            {/* Transcript Preview Card */}
            {voiceTranscript && (
              <div className="p-3.5 rounded-xl bg-white border border-teal-200 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-teal-800 flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5 text-teal-600" />
                    Recognized Text:
                  </span>
                  <span className="text-slate-400">Editable</span>
                </div>
                <p className="text-xs text-slate-800 font-medium leading-relaxed italic bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  "{voiceTranscript}"
                </p>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* MODE 2 & 4: AI IMAGE VISION PANEL */}
        {/* ------------------------------------------------------------- */}
        {(activeMode === 'image' || activeMode === 'multimodal') && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-sky-50/40 to-slate-50 border border-sky-200/80 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-teal-600 text-white">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    AI Image Analysis
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Upload or capture defect image.
                  </p>
                </div>
              </div>

              {formData.image_url && (
                <button
                  type="button"
                  onClick={removeImage}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            {/* Upload Area */}
            {!formData.image_url ? (
              <div className="border-2 border-dashed border-sky-200 hover:border-teal-500 rounded-2xl p-6 text-center bg-white transition-colors">
                <input
                  type="file"
                  id="defect-photo-input"
                  accept="image/*"
                  capture="environment"
                  onChange={handleImageSelect}
                  disabled={uploading || analyzingImage}
                  className="hidden"
                />
                {isNative() ? (
                  <button
                    type="button"
                    onClick={handleNativeCamera}
                    disabled={uploading || analyzingImage}
                    className="cursor-pointer flex flex-col items-center justify-center space-y-2 w-full focus:outline-hidden"
                  >
                    <div className="p-3 rounded-full bg-teal-50 text-teal-600">
                      <Camera className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-teal-700 hover:underline">
                        Capture Photo with Device Camera
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Native Android Camera & Gallery
                      </p>
                    </div>
                  </button>
                ) : (
                  <label
                    htmlFor="defect-photo-input"
                    className="cursor-pointer flex flex-col items-center justify-center space-y-2"
                  >
                    <div className="p-3 rounded-full bg-teal-50 text-teal-600">
                      <Camera className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-teal-700 hover:underline">
                        Upload or Capture Image
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        JPG, PNG, WEBP
                      </p>
                    </div>
                  </label>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-slate-200">
                  <img
                    src={formData.image_url}
                    alt="Defect"
                    className="w-16 h-16 object-cover rounded-xl border border-slate-200 shadow-2xs"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">Image Attached</span>
                      {analyzingImage ? (
                        <span className="text-[11px] text-teal-600 font-semibold flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-teal-500 animate-ping" />
                          AI Inspecting...
                        </span>
                      ) : imageAnalysisResult ? (
                        <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      ) : null}
                    </div>
                    {imageAnalysisResult?.provider_label && (
                      <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                        Engine: {imageAnalysisResult.provider_label}
                      </p>
                    )}
                  </div>
                </div>

                {/* AI Vision Rejection Notice */}
                {imageRejectionError && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-amber-800">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>No Issue Detected</span>
                    </div>
                    <p className="text-[11px] text-amber-700 leading-relaxed">
                      {imageRejectionError}
                    </p>
                  </div>
                )}

                {/* AI Vision Success Card */}
                {imageAnalysisResult && imageAnalysisResult.is_civic_issue && (
                  <div className="p-4 rounded-xl bg-white border border-teal-200 shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-teal-600" />
                        <span className="text-xs font-bold text-slate-900">
                          AI Analysis
                        </span>
                      </div>
                      <PriorityBadge
                        level={imageAnalysisResult.severity}
                        score={imageAnalysisResult.priority_score}
                        showScore
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[11px] text-slate-400 block">Issue:</span>
                        <span className="font-bold text-slate-800">{imageAnalysisResult.title}</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-400 block">Department:</span>
                        <span className="font-bold text-teal-700">
                          {imageAnalysisResult.department_name} • {imageAnalysisResult.category}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      {imageAnalysisResult.description}
                    </p>

                    {imageAnalysisResult.detected_objects && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[11px] font-semibold text-slate-400">Features:</span>
                        {imageAnalysisResult.detected_objects.map((obj, i) => (
                          <span
                            key={i}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-100 font-semibold"
                          >
                            {obj}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* COMBINED MODE ACTION BAR */}
        {/* ------------------------------------------------------------- */}
        {activeMode === 'multimodal' && (
          <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-teal-400" />
                <span className="text-xs font-black uppercase tracking-wider">
                  AI Synthesis
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Combine voice and image into one structured report.
              </p>
            </div>

            <button
              type="button"
              onClick={handleMultimodalSynthesize}
              disabled={synthesizing || (!formData.image_url && !voiceTranscript)}
              className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-900 font-bold text-xs flex items-center gap-2 shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{synthesizing ? 'Synthesizing...' : 'Synthesize ⚡'}</span>
            </button>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* EDITABLE COMPLAINT FORM FIELDS */}
        {/* ------------------------------------------------------------- */}
        <div className="pt-2 space-y-4 border-t border-slate-100">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Title *
            </label>
            <input
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleInputChange}
              placeholder="e.g. Streetlight Not Working near Panagal Park"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-medium"
            />
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-800">
                Description *
              </label>
              {analyzing ? (
                <span className="text-[11px] text-teal-600 flex items-center gap-1 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-teal-500 animate-ping" />
                  Evaluating...
                </span>
              ) : aiAnalysis ? (
                <span className="text-[11px] text-emerald-600 flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Match: {Math.round(aiAnalysis.confidence * 100)}%
                </span>
              ) : null}
            </div>
            <textarea
              name="description"
              required
              rows={4}
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Describe the issue, location, and hazard..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 leading-relaxed font-sans"
            />
          </div>

          {/* Live AI Analysis Insight Card */}
          {aiAnalysis && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span className="text-xs font-bold text-slate-900">
                    AI Triage Preview
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Score:</span>
                  <PriorityBadge level={aiAnalysis.priority_level} score={aiAnalysis.priority_score} showScore />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Department:</span>
                  <span className="font-bold text-teal-700">
                    {aiAnalysis.department_name} ({aiAnalysis.department_code})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Category:</span>
                  <span className="font-semibold text-slate-800">
                    {aiAnalysis.category}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Officer:</span>
                  <span className="font-semibold text-slate-800">
                    {aiAnalysis.suggested_officer?.name || 'Municipal Field Team'}
                  </span>
                </div>
              </div>

              {aiAnalysis.priority_reasons && (
                <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500 space-y-0.5">
                  <span className="font-semibold text-slate-700">Factors:</span>
                  {aiAnalysis.priority_reasons.map((r, i) => (
                    <div key={i}>• {r}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Department & Category Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Department
              </label>
              <select
                name="department_id"
                value={formData.department_id}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              >
                <option value="">Select Department (Optional)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code}) - {d.sla_hours}h SLA
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Category
              </label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                placeholder="e.g. Streetlight Malfunction"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* LOCATION & GEOTAGGING SECTION (COMPLETE CURRENT LOCATION IMPLEMENTATION) */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Issue Location
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {t('dragMarkerHint', 'Drag the pin to adjust defect location')}
            </p>
          </div>

          {/* Action: Use Current Location Button */}
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={detectingLocation}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold transition-all shadow-2xs self-start sm:self-auto disabled:opacity-50 cursor-pointer active:scale-95"
            title="Detect GPS coordinates using browser Geolocation API"
          >
            {detectingLocation ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-600" />
                <span>{t('locating', 'Locating GPS...')}</span>
              </>
            ) : (
              <>
                <LocateFixed className="w-3.5 h-3.5 text-teal-600" />
                <span>{t('useCurrentLocation', 'Use Current Location')}</span>
              </>
            )}
          </button>
        </div>

        {/* Clear Notice: Defect Location vs Citizen Physical Location */}
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 text-teal-600 mt-0.5" />
          <span>
            Pinned location marks the defect site. Drag to adjust.
          </span>
        </div>

        {/* Geolocation Error Alert */}
        {locationError && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2 shadow-2xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <div className="flex-1">
              <span className="font-semibold block">Location Notice:</span>
              <span className="text-[11px] text-amber-800">{locationError}</span>
            </div>
          </div>
        )}

        {/* Nearby Active Complaints Badge */}
        {nearbyComplaints.length > 0 && (
          <div className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-100 text-sky-900">
            <span className="font-semibold flex items-center gap-1.5 text-[11px]">
              <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
              {nearbyComplaints.length} {t('nearbyIssuesFound', 'nearby active issues in this area')}
            </span>
            <span className="text-[10px] text-sky-700">Nearby defect markers</span>
          </div>
        )}

        {/* Interactive Leaflet OpenStreetMap */}
        <div className="relative">
          <MapComponent
            center={[formData.latitude, formData.longitude]}
            selectedPoint={{ latitude: formData.latitude, longitude: formData.longitude }}
            accuracy={locationAccuracy}
            zoom={15}
            interactive={true}
            draggable={true}
            points={nearbyComplaints}
            onLocationSelect={handleLocationSelect}
            height="300px"
          />

          {/* Reverse Geocoding Loading Overlay */}
          {reverseGeocoding && (
            <div className="absolute top-2 right-2 z-20 bg-white/90 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm flex items-center gap-2 text-[11px] font-semibold text-slate-700">
              <RefreshCw className="w-3 h-3 animate-spin text-teal-600" />
              <span>Resolving address...</span>
            </div>
          )}
        </div>

        {/* Map Attribution & Coordinates Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 font-mono border-b border-slate-100 pb-2">
          <span>{geocodingAttribution}</span>
          <div className="flex items-center gap-3">
            <span>Lat: {formData.latitude}, Lng: {formData.longitude}</span>
            {locationAccuracy && (
              <span className="text-teal-700 font-bold bg-teal-50 px-1.5 py-0.5 rounded">
                ±{locationAccuracy}m GPS accuracy
              </span>
            )}
          </div>
        </div>

        {/* Action: Confirm Location Card */}
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-slate-50 to-teal-50/30 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 max-w-md">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">Address:</span>
              {locationConfirmed ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3 text-emerald-600" />
                  {t('locationConfirmed', 'Location Confirmed')}
                </span>
              ) : (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  Confirmation Recommended
                </span>
              )}
            </div>
            <p className="text-xs text-slate-700 line-clamp-1 font-medium">
              {formData.address || 'Street address resolving...'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleConfirmLocation}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
              locationConfirmed
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-teal-600 hover:bg-teal-700 text-white'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{locationConfirmed ? 'Location Confirmed ✓' : t('confirmLocation', 'Confirm Location')}</span>
          </button>
        </div>

        {/* Address and Ward Editable Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ward</label>
            <input
              type="text"
              name="ward"
              value={formData.ward}
              onChange={handleInputChange}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Address & Landmark</label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              placeholder="e.g. North Usman Road, Near Panagal Park bus shelter"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* SUBMISSION & PREVIEW BUTTONS */}
      {/* ------------------------------------------------------------- */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => setShowPreviewModal(true)}
          className="px-4 py-2.5 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
        >
          <Eye className="w-4 h-4 text-teal-600" />
          <span>Preview</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/citizen/dashboard')}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => handleSubmit(null, null)}
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-md transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            <span>{submitting ? 'Submitting...' : 'Report Issue'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* AI-GENERATED COMPLAINT PREVIEW MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        title="AI Complaint Preview"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-center justify-between">
            <span className="font-semibold">Review before submitting</span>
            <span className="text-[10px] font-mono font-bold bg-teal-200/60 px-2 py-0.5 rounded-full text-teal-800 uppercase">
              Mode: {formData.reporting_mode}
            </span>
          </div>

          {/* Preview Content */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Title</span>
              <span className="font-bold text-slate-900 text-sm">{formData.title || 'Untitled Complaint'}</span>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Description</span>
              <p className="text-slate-700 whitespace-pre-line leading-relaxed bg-white p-3 rounded-lg border border-slate-200 mt-1">
                {formData.description || 'No description provided.'}
              </p>
            </div>

            {formData.image_url && (
              <div className="flex items-center gap-3 bg-white p-2.5 rounded-lg border border-slate-200">
                <img
                  src={formData.image_url}
                  alt="Defect Preview"
                  className="w-12 h-12 object-cover rounded-lg border border-slate-200"
                />
                <div>
                  <span className="font-bold text-slate-800 block text-xs">Image Attached</span>
                  <span className="text-[11px] text-slate-400">
                    {formData.ai_vision_provider || 'Visual Evidence Verified'}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
              <div>
                <span className="text-slate-400 block text-[11px]">Department:</span>
                <span className="font-semibold text-teal-700">
                  {departments.find((d) => String(d.id) === String(formData.department_id))?.name || 'Auto-Routing'} • {formData.category || 'General'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Severity:</span>
                <PriorityBadge level={formData.severity} score={aiAnalysis?.priority_score || 65} showScore />
              </div>
            </div>

            {/* Geotagged Location with Accuracy in Preview */}
            <div className="text-[11px] text-slate-600 pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-1">
              <div>
                <span className="font-semibold text-slate-800">Location:</span> {formData.address}, {formData.ward} ({formData.latitude}, {formData.longitude})
                {formData.location_accuracy && (
                  <span className="ml-1 text-teal-700 font-mono font-semibold">
                    (±{formData.location_accuracy}m accuracy)
                  </span>
                )}
              </div>
              {locationConfirmed && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  ✓ Confirmed
                </span>
              )}
            </div>
          </div>

          {/* Three Actions as per Master Prompt */}
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowPreviewModal(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-teal-600" />
              <span>Edit</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (activeMode === 'multimodal') {
                    handleMultimodalSynthesize();
                  } else if (voiceTranscript) {
                    triggerVoiceStructuring(voiceTranscript);
                  }
                }}
                className="px-3.5 py-2 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Regenerate</span>
              </button>

              <button
                type="button"
                onClick={() => handleSubmit(null, null)}
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>{submitting ? 'Submitting...' : 'Submit Issue'}</span>
                <Check className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* DUPLICATE RESOLUTION MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={duplicateModalOpen}
        onClose={() => setDuplicateModalOpen(false)}
        title="Nearby Duplicate Issue"
        maxWidth="max-w-lg"
      >
        {selectedCandidate && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 space-y-1">
              <div className="font-bold">
                Similar issue already reported nearby:
              </div>
              <div className="text-teal-800">
                Distance: <span className="font-mono font-bold">{Math.round(selectedCandidate.distance_meters)}m away</span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-xs text-slate-900">
                  #{selectedCandidate.master_code}
                </span>
                <span className="text-[11px] font-semibold text-teal-700 bg-teal-100/60 px-2 py-0.5 rounded-full">
                  Status: {selectedCandidate.status}
                </span>
              </div>
              <div className="text-xs font-bold text-slate-800">
                {selectedCandidate.title}
              </div>
              <p className="text-[11px] text-slate-500">
                Address: {selectedCandidate.address}
              </p>
            </div>

            <div className="text-xs text-slate-600 leading-relaxed">
              Linking adds your support, raises priority, and updates you when resolved.
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  setDuplicateModalOpen(false);
                  handleSubmit(null, null); // proceed as distinct
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Submit Separately
              </button>
              <button
                type="button"
                onClick={() => {
                  setDuplicateModalOpen(false);
                  handleSubmit(null, selectedCandidate.master_id); // link to master
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
              >
                Link to Issue
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
