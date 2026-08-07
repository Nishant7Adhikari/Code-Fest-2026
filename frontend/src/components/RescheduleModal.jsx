import React, { useState } from 'react';
import axios from 'axios';
import {
  X,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Send
} from 'lucide-react';
import MessageConfirmationModal from './MessageConfirmationModal';

const RESCHEDULE_REASONS = [
  'Judge Unavailable / Judicial Conference',
  'Witness Absent / Summons Pending',
  'Missing Required Documents',
  'Public Holiday / Court Recess',
  'Lawyer Request / Extension Granted',
  'Other (Custom Notes)'
];

export default function RescheduleModal({ caseData, isOpen, onClose, onSuccess }) {
  const [newDate, setNewDate] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [showMsgConfirm, setShowMsgConfirm] = useState(false);

  if (!isOpen || !caseData) return null;

  const todayStr = new Date().toISOString().split('T')[0];
  const currentHearing = caseData.next_hearing || caseData.hearings?.[caseData.hearings.length - 1]?.date || 'N/A';

  const finalReason = reason === 'Other (Custom Notes)' && notes
    ? `Other: ${notes}`
    : notes
    ? `${reason} — ${notes}`
    : reason;

  const defaultWaNotice = `🏛️ *Nyaya Sathi — Court Notice*\n\nDear Citizen,\n\nThe hearing for Case *${caseData.case_number || caseData.case_id}* has been rescheduled.\n\n📅 *New Date:* ${newDate}\n📋 *Reason:* ${finalReason}\n\nPlease ensure your presence on the new date.\n\n— District Court Registry`;

  const handleOpenReview = (e) => {
    e.preventDefault();
    if (!newDate || !reason) return;
    setShowMsgConfirm(true);
  };

  const handleFinalReschedule = async (customMessage, skipNotif) => {
    setLoading(true);
    setError(null);

    try {
      await axios.post('/api/hearings/reschedule', {
        case_id: caseData.case_id,
        new_date: newDate,
        reason: finalReason,
        skip_notification: skipNotif,
        custom_message: customMessage
      });

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setNewDate('');
        setReason('');
        setNotes('');
        setShowMsgConfirm(false);
        if (onSuccess) onSuccess();
        onClose();
      }, 2000);
    } catch (err) {
      console.error('Reschedule error:', err);
      setError(
        err.response?.data?.error ||
        'Failed to reschedule hearing.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-base">Reschedule Hearing</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition p-1 rounded-lg hover:bg-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Toast */}
        {success && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-3 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <p className="text-sm font-medium text-emerald-800">
              Hearing rescheduled to {newDate}. Auto-notifications dispatched to linked parties.
            </p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border-b border-red-200 px-6 py-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <p className="text-sm font-medium text-red-800">{error}</p>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleOpenReview} className="p-6 space-y-5">
          {/* Read-only Case Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Case Number
              </label>
              <p className="font-bold text-slate-900 text-sm mt-0.5 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                {caseData.case_number || `#${caseData.case_id}`}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Current Hearing Date
              </label>
              <p className="font-bold text-slate-900 text-sm mt-0.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                {currentHearing}
              </p>
            </div>
          </div>

          {/* New Date */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              New Proposed Hearing Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={newDate}
              min={todayStr}
              onChange={(e) => setNewDate(e.target.value)}
              required
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
            />
          </div>

          {/* Reason Dropdown */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Reschedule Reason <span className="text-red-500">*</span>
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition appearance-none"
            >
              <option value="">Select a reason...</option>
              {RESCHEDULE_REASONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {/* Additional Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Additional Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Optional remarks for the court record..."
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-sm transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !newDate || !reason}
              className="flex-1 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg text-sm transition flex items-center justify-center gap-2 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Review WhatsApp Notice
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Confirmation Modal */}
      {showMsgConfirm && (
        <MessageConfirmationModal
          isOpen={showMsgConfirm}
          onClose={() => setShowMsgConfirm(false)}
          title="Confirm Hearing Reschedule Notice"
          subtitle={`Review automated notification for Case #${caseData.case_number || caseData.case_id}`}
          recipients={caseData.parties || []}
          defaultMessage={defaultWaNotice}
          onConfirm={(customMsg, skipNotif) => handleFinalReschedule(customMsg, skipNotif)}
          actionLoading={loading}
        />
      )}
    </div>
  );
}
