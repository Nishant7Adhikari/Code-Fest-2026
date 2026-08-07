import React, { useState } from 'react';
import axios from 'axios';
import { CheckCircle2, Clock, AlertTriangle, FileText, Upload, Check } from 'lucide-react';

export default function DocumentChecklist({ documents = [], caseId = null, onStatusChange = null }) {
  const [updatingId, setUpdatingId] = useState(null);

  const handleToggleStatus = async (doc) => {
    if (!doc.doc_id || !caseId) return;
    setUpdatingId(doc.doc_id);
    const newStatus = doc.status === 'submitted' ? 'missing' : 'submitted';

    try {
      await axios.patch(`/api/cases/${caseId}/documents/${doc.doc_id}`, {
        status: newStatus
      });
      if (onStatusChange) {
        onStatusChange(doc.doc_id, newStatus);
      }
    } catch (err) {
      console.warn('Document status update failed, updating local state for demo:', err);
      if (onStatusChange) {
        onStatusChange(doc.doc_id, newStatus);
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const missingCount = documents.filter(d => d.status === 'missing').length;
  const submittedCount = documents.filter(d => d.status === 'submitted').length;

  if (!documents || documents.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
        <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h4 className="text-lg font-semibold text-slate-700">No Document Requirements Listed</h4>
        <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
          Court document compliance checklist will display here once registered by court registry staff.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Summary Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-amber-600" />
          <h3 className="text-lg font-bold text-slate-800">Document Compliance Checklist</h3>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full border border-emerald-200">
            {submittedCount} / {documents.length} Submitted
          </span>
          {missingCount > 0 && (
            <span className="bg-red-100 text-red-800 px-2.5 py-1 rounded-full border border-red-300 animate-pulse">
              {missingCount} Missing
            </span>
          )}
        </div>
      </div>

      {/* Critical Missing Banner */}
      {missingCount > 0 && (
        <div className="bg-red-50 border-2 border-red-400 rounded-xl p-4 flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-red-900">
              Attention Required: {missingCount} {missingCount === 1 ? 'Document' : 'Documents'} Missing
            </h4>
            <p className="text-xs text-red-700 mt-0.5">
              Missing documents are the primary cause of court hearing delays. Please submit the highlighted documents to the District Court registry promptly.
            </p>
          </div>
        </div>
      )}

      {/* Document Items List */}
      <div className="space-y-3">
        {documents.map((doc, idx) => {
          const status = doc.status || 'missing';

          return (
            <div
              key={doc.doc_id || idx}
              className={`border rounded-xl p-4 flex items-center justify-between gap-4 transition shadow-sm ${
                status === 'missing'
                  ? 'bg-red-50/40 border-red-300 hover:border-red-400'
                  : status === 'submitted'
                  ? 'bg-emerald-50/30 border-emerald-200 hover:border-emerald-300'
                  : 'bg-amber-50/30 border-amber-200 hover:border-amber-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-lg ${
                    status === 'missing'
                      ? 'bg-red-100 text-red-700'
                      : status === 'submitted'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {status === 'missing' ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : status === 'submitted' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Clock className="w-5 h-5" />
                  )}
                </div>

                <div>
                  <h4 className="font-semibold text-slate-800 text-sm">
                    {doc.doc_name}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {status === 'submitted'
                      ? 'Verified on record by court registry'
                      : status === 'missing'
                      ? 'Must be submitted before next hearing date'
                      : 'Court pending submission'}
                  </p>
                  {doc.file_path && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {doc.file_path.split(',').map((fp, fIdx) => (
                        <a
                          key={fIdx}
                          href={fp.startsWith('http') ? fp : `http://localhost:5000${fp}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-medium text-emerald-700 bg-emerald-100/70 border border-emerald-300 hover:bg-emerald-200 px-2 py-0.5 rounded inline-flex items-center gap-1 transition"
                        >
                          <FileText className="w-3 h-3 text-emerald-600" />
                          View Attachment ({fp.split('.').pop().toUpperCase()})
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Status Badges */}
                {status === 'submitted' && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-3 py-1.5 rounded-lg">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Submitted & Verified
                  </span>
                )}

                {status === 'required' && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-100 border border-amber-300 px-3 py-1.5 rounded-lg">
                    <Clock className="w-3.5 h-3.5" />
                    Required by Court
                  </span>
                )}

                {status === 'missing' && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 bg-red-100 border border-red-300 px-3 py-1.5 rounded-lg animate-pulse">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    CRITICAL: Document Missing (Delays Case)
                  </span>
                )}

                {/* Demo Action Button */}
                <button
                  onClick={() => handleToggleStatus(doc)}
                  disabled={updatingId === doc.doc_id}
                  className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition flex items-center gap-1 ${
                    status === 'submitted'
                      ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                      : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800 shadow-sm'
                  }`}
                  title="Toggle status for hackathon demonstration"
                >
                  {updatingId === doc.doc_id ? (
                    <Clock className="w-3.5 h-3.5 animate-spin" />
                  ) : status === 'submitted' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Mark Missing
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" /> Mark Submitted
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
