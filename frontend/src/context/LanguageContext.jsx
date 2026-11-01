import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext(null);

const translations = {
  en: {
    // Navigation
    dashboard: 'Dashboard',
    reportIssue: 'Report Issue',
    myComplaints: 'My Issues',
    nearbyIssues: 'Nearby Issues',
    departments: 'Departments',
    analytics: 'Analytics',
    notifications: 'Notifications',
    logout: 'Sign Out',
    login: 'Sign In',
    register: 'Register',

    // Hero & Tagline
    tagline: 'Your Voice. Our Responsibility. A Smarter City.',
    heroTitle: 'Your City. Your Voice. Your Nagar360.',
    heroSubtitle: 'Report public issues, track resolutions and help build a smarter, safer community with AI duplicate consolidation.',
    trackComplaintBtn: 'Track Issue',
    howItWorks: 'How It Works',
    liveCivicStats: 'Live Telemetry',

    // Statuses
    submitted: 'Submitted',
    under_ai_analysis: 'AI Analysis',
    assigned: 'Assigned',
    accepted: 'Accepted',
    in_progress: 'In Progress',
    resolution_submitted: 'Resolution Submitted',
    verification_pending: 'Pending Verification',
    resolved: 'Resolved',
    reopened: 'Reopened',

    // Priorities
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',

    // Actions & Form
    confirmExists: 'Still Exists',
    reportWorsened: 'Worsened',
    submitReport: 'Report Issue',
    confirming: 'Recording...',
    duplicateAlert: 'Nearby Duplicate Found',
    viewDetails: 'View Details',
    uploadPhoto: 'Upload Image',
    enterLocation: 'Select Location',
    aiAssistant: 'AI Assistant',
    feedbackTitle: 'Rate Resolution',
    speakComplaint: 'Speak',
    writeComplaint: 'Write',
    uploadIssueImage: 'Upload Image',
    combinedVoiceImage: 'Voice + Image',
    listening: 'Listening...',
    stopRecording: 'Stop',
    speakAgain: 'Speak Again',
    clearText: 'Clear',
    analyzingImage: 'AI Inspecting...',
    synthesizing: 'AI Synthesizing...',
    previewComplaint: 'Preview',
    regenerateAnalysis: 'Regenerate',
    editComplaint: 'Edit',
    confirmAndSubmit: 'Confirm & Submit',
    useCurrentLocation: 'Use Current Location',
    locating: 'Locating GPS...',
    confirmLocation: 'Confirm Location',
    locationConfirmed: 'Location Confirmed',
    dragMarkerHint: 'Drag the pin or click on the map to set defect location',
    nearbyIssuesFound: 'nearby active issues in this area',
  },
  ta: {
    // Navigation
    dashboard: 'முகப்பு பலகை',
    reportIssue: 'புகார் செய்க',
    myComplaints: 'எனது புகார்கள்',
    nearbyIssues: 'அருகிலுள்ளவை',
    departments: 'துறைகள்',
    analytics: 'புள்ளிவிவரம்',
    notifications: 'அறிவிப்புகள்',
    logout: 'வெளியேறு',
    login: 'உள்நுழை',
    register: 'பதிவு',

    // Hero & Tagline
    tagline: 'உங்கள் குரல். எங்கள் பொறுப்பு. சீர்மிகு நகரம்.',
    heroTitle: 'உங்கள் நகரம். உங்கள் குரல். உங்கள் நகர்360.',
    heroSubtitle: 'பொதுப் பிரச்சனைகளைப் புகாரளிக்கவும், தீர்வுகளைக் கண்காணிக்கவும், AI தொழில்நுட்பத்துடன் கூடிய ஸ்மார்ட் நகரம்.',
    trackComplaintBtn: 'கண்காணிக்க',
    howItWorks: 'செயல்படும் விதம்',
    liveCivicStats: 'நேரலை புள்ளிவிவரம்',

    // Statuses
    submitted: 'பதிவு செய்யப்பட்டது',
    under_ai_analysis: 'AI பகுப்பாய்வு',
    assigned: 'ஒதுக்கப்பட்டது',
    accepted: 'ஏற்கப்பட்டது',
    in_progress: 'பணியில்',
    resolution_submitted: 'தீர்வு சமர்ப்பிக்கப்பட்டது',
    verification_pending: 'சரிபார்ப்பு நிலுவை',
    resolved: 'தீர்க்கப்பட்டது',
    reopened: 'மீண்டும் திறக்கப்பட்டது',

    // Priorities
    critical: 'அவசரம் (Critical)',
    high: 'உயர் (High)',
    medium: 'நடுத்தரம் (Medium)',
    low: 'குறைந்த (Low)',

    // Actions & Form
    confirmExists: 'தொடர்கிறது',
    reportWorsened: 'மோசமானது',
    submitReport: 'புகார் செய்க',
    confirming: 'பதிவாகிறது...',
    duplicateAlert: 'அருகிலுள்ள தொடர்புடைய புகார்',
    viewDetails: 'விவரங்கள்',
    uploadPhoto: 'படம் பதிவேற்ற',
    enterLocation: 'இருப்பிடம்',
    aiAssistant: 'AI உதவியாளர்',
    feedbackTitle: 'தீர்வு தரம்',
    speakComplaint: 'பேச',
    writeComplaint: 'எழுத',
    uploadIssueImage: 'படம் பதிவேற்ற',
    combinedVoiceImage: 'குரல் + படம்',
    listening: 'கேட்கிறது...',
    stopRecording: 'நிறுத்து',
    speakAgain: 'மீண்டும் பேச',
    clearText: 'அழிக்க',
    analyzingImage: 'AI பகுப்பாய்வு...',
    synthesizing: 'AI ஒருங்கிணைப்பு...',
    previewComplaint: 'முன்னோட்டம்',
    regenerateAnalysis: 'மீண்டும் செய்',
    editComplaint: 'மாற்றியமைக்க',
    confirmAndSubmit: 'உறுதிசெய்து சமர்ப்பிக்க',
    useCurrentLocation: 'தற்போதைய இருப்பிடம்',
    locating: 'கண்டறிகிறது...',
    confirmLocation: 'இடத்தை உறுதிசெய்',
    locationConfirmed: 'உறுதியானது',
    dragMarkerHint: 'இடத்தை மாற்ற பின்னை இழுக்கவும் அல்லது வரைபடத்தில் கிளிக் செய்யவும்',
    nearbyIssuesFound: 'அருகிலுள்ள புகார்கள்',
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('nagar360_lang') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('nagar360_lang', language);
  }, [language]);

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'ta' : 'en'));
  };

  const t = (key, fallback = '') => {
    return translations[language]?.[key] || translations['en']?.[key] || fallback || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
};
