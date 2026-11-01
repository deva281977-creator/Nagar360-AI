import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, X, Sparkles, HelpCircle, FileText, ArrowRight, CornerDownLeft } from 'lucide-react';
import { aiApi } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigate } from 'react-router-dom';

export const CivicAssistantDrawer = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { language } = useLanguage();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);

  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text:
        language === 'ta'
          ? 'வணக்கம்! நான் நகர்360 AI குடிமக்கள் உதவியாளர். உங்கள் புகார் எண் (எ.கா: NG-2026-1001) அல்லது புகாரைப் பற்றிய தகவல்களை என்னிடம் கேட்கலாம்.'
          : 'Hello! I am your Nagar360 AI Civic Assistant. You can track complaints (e.g. NG-2026-1001), ask about municipal departments, or learn about our dynamic priority consolidation.',
    },
  ]);

  const quickPrompts = [
    { label: 'Voice & Photo Reporting 🎙️📷', query: language === 'ta' ? 'குரல் மற்றும் புகைப்படம் மூலம் புகார் அளிப்பது எப்படி?' : 'How do I use voice-to-text and photo vision to report issues?' },
    { label: 'Track NG-2026-1001', query: 'Track NG-2026-1001' },
    { label: 'Where to report sewage?', query: 'Who handles overflowing sewage in my street?' },
    { label: 'How does Duplicate AI work?', query: 'How does Nagar360 detect and merge duplicate complaints?' },
    { label: 'SLA Escalation Policy', query: 'What is the municipal resolution SLA and escalation process?' },
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async (customText = null) => {
    const textToSend = customText || input;
    if (!textToSend.trim() || loading) return;

    const userMsg = { sender: 'user', text: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput('');
    setLoading(true);

    try {
      const res = await aiApi.chat({
        message: textToSend,
        language: language,
      });

      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: res.data.response,
          intent: res.data.intent,
          suggestedDept: res.data.suggested_department,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text:
            language === 'ta'
              ? 'மன்னிக்கவும், AI சேவையை இணைக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
              : 'I apologize, but I am unable to connect right now. Please try again or browse our departmental directory.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 transform hover:-translate-y-0.5"
        title="Open AI Civic Assistant"
      >
        <div className="relative">
          <Bot className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full" />
        </div>
        <span className="text-sm font-semibold tracking-wide">
          {language === 'ta' ? 'AI உதவியாளர்' : 'Civic Assistant'}
        </span>
      </button>

      {/* Slide-over Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => setIsOpen(false)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200">
              {/* Header */}
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">Nagar360 AI Civic Assistant</h3>
                    <p className="text-[11px] text-slate-300">
                      Live status, smart routing & municipal policies
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Chat Message List */}
              <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/50">
                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                        m.sender === 'user'
                          ? 'bg-teal-600 text-white rounded-tr-none shadow-xs'
                          : 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-none shadow-xs'
                      }`}
                    >
                      {m.text}

                      {m.suggestedDept && (
                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                          <span className="font-medium text-teal-700">
                            Ready to report this?
                          </span>
                          <button
                            onClick={() => {
                              setIsOpen(false);
                              navigate('/citizen/report');
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:text-teal-800"
                          >
                            Go to Form <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none px-4 py-3 text-xs text-slate-500 flex items-center gap-2 shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-teal-500 animate-bounce" />
                      <span className="w-2 h-2 rounded-full bg-teal-500 animate-bounce [animation-delay:0.2s]" />
                      <span className="w-2 h-2 rounded-full bg-teal-500 animate-bounce [animation-delay:0.4s]" />
                      <span>AI analyzing municipal query...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Prompt Suggestions */}
              <div className="p-3 border-t border-slate-100 bg-white">
                <div className="text-[11px] font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                  Suggested Prompts
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickPrompts.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => handleSend(p.query)}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-700 border border-slate-200 transition-colors"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Bar */}
              <div className="p-3 border-t border-slate-200 bg-white">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={
                      language === 'ta'
                        ? 'உங்கள் கேள்வியை உள்ளிடவும்...'
                        : 'Ask about departments, track NG-..., or civic policies...'
                    }
                    className="flex-1 text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || loading}
                    className="p-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
