import React, { useState, useEffect } from 'react';
import {
  X,
  MessageSquare,
  Send,
  BellOff,
  User,
  CheckCircle2,
  Loader2,
  Sparkles,
  Edit3
} from 'lucide-react';

export default function MessageConfirmationModal({
  isOpen,
  onClose,
  title = "Review & Confirm WhatsApp Dispatch",
  subtitle = "Review the automated message draft before notifying citizens via OpenWA API.",
  recipients = [],
  defaultMessage = "",
  onConfirm,
  actionLoading = false
}) {
  const [message, setMessage] = useState(defaultMessage);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setMessage(defaultMessage || "");
  }, [defaultMessage, isOpen]);

  if (!isOpen) return null;

  const handleSendWhatsApp = () => {
    if (onConfirm) {
      onConfirm(message, false);
    }
  };

  const handleSkipNotification = () => {
    if (onConfirm) {
      onConfirm(null, true);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 p-5 text-white flex items-start justify-between relative">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner">
              <MessageSquare className="w-5 h-5 text-emerald-100" />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight flex items-center gap-2">
                {title}
                <span className="text-[10px] uppercase font-extrabold bg-emerald-800/60 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-500/40">
                  OpenWA Gateway
                </span>
              </h3>
              <p className="text-xs text-emerald-100/90 mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={actionLoading}
            className="text-white/80 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 bg-slate-50/50">
          {/* Recipients List */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Recipients ({recipients.length})
            </label>
            {recipients.length === 0 ? (
              <div className="text-xs text-slate-400 italic">No direct phone contacts provided. Notification will be stored in-app.</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {recipients.map((party, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm"
                  >
                    <User className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-semibold">{party.name}</span>
                    <span className="text-slate-400">({party.role || 'party'})</span>
                    <span className="text-emerald-700 font-mono text-[11px] bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">
                      {party.phone || 'No phone'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Draft Message Editor */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5 text-slate-600" /> Draft Message Content
              </label>
              <span className="text-[11px] text-slate-400">Editable before dispatch</span>
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              disabled={actionLoading}
              className="w-full p-3.5 bg-white border border-slate-300 rounded-xl text-sm font-sans text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition shadow-sm leading-relaxed"
              placeholder="Type or edit the message to be sent via WhatsApp..."
            />
          </div>

          {/* Live WhatsApp Preview Box */}
          <div className="bg-emerald-950/5 border border-emerald-200/60 rounded-xl p-3.5 relative">
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-800 mb-1.5">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Live Citizen Preview
              </span>
              <span className="text-emerald-600 font-normal">WhatsApp Format</span>
            </div>
            <div className="bg-emerald-100/90 text-slate-900 rounded-xl rounded-tl-none p-3 text-xs leading-relaxed font-sans shadow-sm whitespace-pre-wrap border border-emerald-200/80">
              {message || "(Empty message)"}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={actionLoading}
            className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleSkipNotification}
              disabled={actionLoading}
              className="flex-1 sm:flex-initial px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-300 transition flex items-center justify-center gap-1.5"
            >
              <BellOff className="w-3.5 h-3.5 text-slate-500" />
              Skip WhatsApp
            </button>

            <button
              type="button"
              onClick={handleSendWhatsApp}
              disabled={actionLoading || !message.trim()}
              className="flex-1 sm:flex-initial px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-md shadow-emerald-600/20 hover:shadow-lg transition flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {actionLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Send WhatsApp & Save
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
