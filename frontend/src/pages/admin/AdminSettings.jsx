import React, { useState } from 'react';
import {
  Settings,
  Sparkles,
  GitMerge,
  Shield,
  Bell,
  Clock,
  Key,
  CheckCircle2,
  Save,
} from 'lucide-react';

export const AdminSettings = () => {
  const [proximityRadius, setProximityRadius] = useState(350);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.60);
  const [autoEscalateHours, setAutoEscalateHours] = useState(48);
  const [inAppNotifs, setInAppNotifs] = useState(true);
  const [llmProvider, setLlmProvider] = useState('rules_plus_nlp');
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    setSavedMsg('System configuration parameters successfully saved & deployed!');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          System Settings
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure spatial thresholds, priority weights, and escalation triggers.
        </p>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center justify-between">
          <span>{savedMsg}</span>
          <button onClick={() => setSavedMsg('')} className="text-teal-600 hover:text-teal-900">Dismiss</button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* Section 1: AI Duplicate Engine Configuration */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <GitMerge className="w-4 h-4 text-teal-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Module 4: Duplicate Complaint Engine Parameters
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Geographic Proximity Radius (Meters)
              </label>
              <input
                type="number"
                min="50"
                max="2000"
                step="50"
                value={proximityRadius}
                onChange={(e) => setProximityRadius(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-mono"
              />
              <span className="text-[11px] text-slate-400">Complaints within this radius are evaluated for semantic match</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Semantic Match Threshold (0.0 to 1.0)
              </label>
              <input
                type="number"
                min="0.1"
                max="0.99"
                step="0.05"
                value={similarityThreshold}
                onChange={(e) => setSimilarityThreshold(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-mono"
              />
              <span className="text-[11px] text-slate-400">Composite TF-IDF score required for auto-consolidation</span>
            </div>
          </div>
        </div>

        {/* Section 2: AI & LLM Engine Mode */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              AI NLP Classification & Civic Assistant Mode
            </h2>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Active NLP Classification Provider
            </label>
            <select
              value={llmProvider}
              onChange={(e) => setLlmProvider(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-medium"
            >
              <option value="rules_plus_nlp">Built-in High Performance Pure Python TF-IDF + Rules Engine (Zero External Dependency)</option>
              <option value="gemini_env">Gemini 1.5 API Integration (Configured via GEMINI_API_KEY)</option>
              <option value="openai_env">OpenAI API Integration (Configured via OPENAI_API_KEY)</option>
            </select>
            <p className="text-[11px] text-slate-400 mt-1">
              For the MVP, high-performance offline NLP classification runs out-of-the-box with zero paid API dependencies.
            </p>
          </div>
        </div>

        {/* Section 3: SLA & Escalation Settings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Clock className="w-4 h-4 text-blue-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              SLA Auto-Escalation Hierarchy
            </h2>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Global Default SLA Breach Window (Hours)
            </label>
            <input
              type="number"
              min="12"
              max="168"
              value={autoEscalateHours}
              onChange={(e) => setAutoEscalateHours(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-mono"
            />
            <span className="text-[11px] text-slate-400">Tickets exceeding this window automatically elevate to Critical</span>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={inAppNotifs}
                onChange={(e) => setInAppNotifs(e.target.checked)}
                className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
              />
              <span className="font-semibold text-slate-800">
                Enable In-App Real-Time Webhook / Polling Notifications
              </span>
            </label>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Deploy System Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
};
