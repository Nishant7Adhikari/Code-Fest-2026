import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  FileX,
  Send,
  Loader2,
  CheckCircle2,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import MessageConfirmationModal from './MessageConfirmationModal';

const REJECTION_TEMPLATES = [
  'Illegible or Invalid Citizenship Certificate / Identity Document',
  'Missing Power of Attorney / Wariyat (वारिसनामा)',
  'Insufficient Court Fee Stamps / Voucher Unverified',
  'Land Ownership / Boundary Seal Unverified',
  'Jurisdiction Mismatch / Incomplete Affidavit',
  'Other / Custom Remarks'
];

export default function RejectCaseModal({
  isOpen,
  onClose,
  caseData,
  onConfirmReject,
  actionLoading = false
}) {
  const [selectedTemplate, setSelectedTemplate] = useState(REJECTION_TEMPLATES[0]);
  const [customReason, setCustomReason] = useState('');
  const [showConfirmMsgModal, setShowConfirmMsgModal] = useState(false);

  if (!isOpen || !caseData) return null;

  const fullRejectionReason = selectedTemplate === 'Other / Custom Remarks'
    ? customReason
    : `${selectedTemplate}${customReason ? `. Details: ${customReason}` : ''}`;

  const defaultWaNotice = `🏛️ *Nyaya Sathi — Case Filing Update*\n\nDear Citizen,\n\nYour case *${caseData.case_number || caseData.case_id}* has been *REJECTED* by the District Court Registry.\n\n❌ *Reason for Rejection:* ${fullRejectionReason || 'Documents or filing details failed verification'}\n\nPlease visit the court registry or re-submit with the necessary corrections.\n\n— District Court Registry`;

  const handleOpenReview = (e) => {
    e.preventDefault();
    if (!fullRejectionReason.trim()) return;
    setShowConfirmMsgModal(true);
  };

  const handleFinalSubmit = (finalMsg, skipNotif) => {
    if (onConfirmReject) {
      onConfirmReject(fullRejectionReason, skipNotif, finalMsg);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-rose-800 via-rose-700 to-red-600 p-5 text-white flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner">
                <ShieldAlert className="w-5 h-5 text-rose-100" />
              </div>
              <div>
                <h3 className="font-bold text-lg leading-tight">Reject Case Registration</h3>
                <p className="text-xs text-rose-100/90 mt-0.5">
                  Case #{caseData.case_number || caseData.case_id}
                </p>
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

          {/* Form Content */}
          <form onSubmit={handleOpenReview} className="p-5 space-y-4">
            {/* Case Info Banner */}
            <div className="bg-rose-50 border border-rose-200/80 rounded-xl p-3.5 text-xs text-rose-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Rejection Warning:</span> Rejecting this case will mark its status as <span className="font-semibold text-rose-700">Rejected</span> in the court database and prompt a formal notification to the filing parties.
              </div>
            </div>

            {/* Template Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Primary Reason for Rejection
              </label>
              <select
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                className="w-full p-3 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500 transition shadow-sm"
              >
                {REJECTION_TEMPLATES.map((tmpl, idx) => (
                  <option key={idx} value={tmpl}>{tmpl}</option>
                ))}
              </select>
            </div>

            {/* Custom Notes Textarea */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Additional Comments & Required Corrections
              </label>
              <textarea
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                rows={3}
                placeholder="Specific instructions for the citizen (e.g. Please re-scan citizenship card with clear seal)..."
                className="w-full p-3 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500 transition shadow-sm resize-none"
              />
            </div>

            {/* Submit Action */}
            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={actionLoading}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading || !fullRejectionReason.trim()}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-600/20 hover:shadow-lg transition flex items-center gap-1.5 disabled:opacity-50"
              >
                Review WhatsApp & Reject
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Embedded WhatsApp Message Confirmation Modal */}
      {showConfirmMsgModal && (
        <MessageConfirmationModal
          isOpen={showConfirmMsgModal}
          onClose={() => setShowConfirmMsgModal(false)}
          title="Confirm Case Rejection Notice"
          subtitle={`Review the rejection notice for Case #${caseData.case_number || caseData.case_id}`}
          recipients={caseData.parties || []}
          defaultMessage={defaultWaNotice}
          onConfirm={(finalMsg, skipNotif) => {
            setShowConfirmMsgModal(false);
            handleFinalSubmit(finalMsg, skipNotif);
          }}
          actionLoading={actionLoading}
        />
      )}
    </>
  );
}
