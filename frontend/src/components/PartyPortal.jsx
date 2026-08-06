import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Search,
  ShieldAlert,
  CheckCircle2,
  FileText,
  Phone,
  Scale,
  UserCheck,
  UserX,
  Briefcase,
  AlertTriangle,
  Clock,
  Calendar,
  Layers,
  Bell,
  ChevronRight,
  Info
} from 'lucide-react';
import Timeline from './Timeline';
import DocumentChecklist from './DocumentChecklist';
import NotificationFeed from './NotificationFeed';

// Pre-packaged Mock Fallback Data for Hackathon Demo Resilience
const MOCK_CASES = {
  'KTM-2026-0891': {
    case_id: 1,
    case_number: 'KTM-2026-0891',
    type: 'civil',
    status: 'rescheduled',
    judge_name: 'Hon. Justice Ram Prasad Adhikari',
    summary: 'Land boundary dispute involving property plot #402 in Kathmandu Ward No. 4. Plaintiff claims encroachment of 3.5 Aana land area by defendant construction.',
    created_at: '2026-06-15T09:30:00Z',
    parties: [
      { party_id: 1, name: 'Sita Devi Sharma', role: 'plaintiff', phone: '9841234567', email: 'sita.sharma@gmail.com' },
      { party_id: 2, name: 'Ramesh Bahadur Thapa', role: 'defendant', phone: '9851098765', email: 'r.thapa@yahoo.com' },
      { party_id: 3, name: 'Adv. Bikram Shrestha', role: 'lawyer', phone: '9801122334', email: 'bikram.law@nepalnet.np' }
    ],
    hearings: [
      { hearing_id: 101, case_id: 1, date: '2026-07-05', status: 'completed', reason: null, created_at: '2026-06-16T10:00:00Z' },
      { hearing_id: 102, case_id: 1, date: '2026-08-20', status: 'rescheduled', reason: 'Judge Unavailable (On Judicial Bench Duty)', created_at: '2026-07-28T14:15:00Z' },
      { hearing_id: 103, case_id: 1, date: '2026-09-10', status: 'scheduled', reason: null, created_at: '2026-07-28T14:15:00Z' }
    ],
    documents: [
      { doc_id: 201, case_id: 1, doc_name: 'Original Land Ownership Certificate (Lal Purja)', status: 'submitted' },
      { doc_id: 202, case_id: 1, doc_name: 'Cadastral Survey Map (Napi Naksa)', status: 'submitted' },
      { doc_id: 203, case_id: 1, doc_name: 'Ward Office Citizenship Verification Certificate', status: 'missing' },
      { doc_id: 204, case_id: 1, doc_name: 'Defendant Written Response (Warisnama / Pratiuttarpatra)', status: 'missing' }
    ],
    notifications: [
      { notif_id: 301, case_id: 1, recipient_phone: '9841234567', message: 'Welcome to Nyaya Sathi. Case KTM-2026-0891 registered successfully.', channel: 'SMS', sent_at: '2026-06-15T09:35:00Z' },
      { notif_id: 302, case_id: 1, recipient_phone: '9841234567', message: 'NOTICE: Hearing scheduled for 2026-08-20 at District Court Room #3.', channel: 'SMS', sent_at: '2026-07-06T08:00:00Z' },
      { notif_id: 303, case_id: 1, recipient_phone: '9841234567', message: 'URGENT: Hearing for case KTM-2026-0891 rescheduled to 2026-09-10. Reason: Judge Unavailable.', channel: 'SMS', sent_at: '2026-07-28T14:20:00Z' }
    ]
  },
  'PAT-2026-0412': {
    case_id: 2,
    case_number: 'PAT-2026-0412',
    type: 'criminal',
    status: 'active',
    judge_name: 'Hon. Justice Laxmi Narayan Joshi',
    summary: 'Check bounce & financial fraud complaint filed under Banking Offence and Punishment Act, 2064.',
    created_at: '2026-07-01T11:00:00Z',
    parties: [
      { party_id: 4, name: 'Himalayan Traders Pvt Ltd', role: 'plaintiff', phone: '9841998877', email: 'info@himalayantraders.com' },
      { party_id: 5, name: 'Rajesh Kumar Giri', role: 'defendant', phone: '9860112233', email: 'rajesh.giri@gmail.com' },
      { party_id: 6, name: 'Adv. Saraswati Khadka', role: 'lawyer', phone: '9812334455', email: 'saraswati.adv@law.np' }
    ],
    hearings: [
      { hearing_id: 104, case_id: 2, date: '2026-08-15', status: 'scheduled', reason: null, created_at: '2026-07-02T09:00:00Z' }
    ],
    documents: [
      { doc_id: 205, case_id: 2, doc_name: 'Dishonored Cheque Original Copy & Bank Deposit Slip', status: 'submitted' },
      { doc_id: 206, case_id: 2, doc_name: 'Bank Return Advice Statement', status: 'submitted' },
      { doc_id: 207, case_id: 2, doc_name: 'Legal Demand Notice Dispatch Proof', status: 'missing' }
    ],
    notifications: [
      { notif_id: 304, case_id: 2, recipient_phone: '9841998877', message: 'Case PAT-2026-0412 registered at Patan District Court.', channel: 'In-App', sent_at: '2026-07-01T11:05:00Z' }
    ]
  }
};

export default function PartyPortal() {
  const [query, setQuery] = useState('KTM-2026-0891');
  const [caseDetails, setCaseDetails] = useState(MOCK_CASES['KTM-2026-0891']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('timeline'); // 'timeline' | 'checklist' | 'notifications'

  const handleSearch = async (searchTerm = query) => {
    const trimmed = searchTerm.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);

    try {
      // 1. Try direct lookup by case ID or case number
      const res = await axios.get(`/api/cases/${encodeURIComponent(trimmed)}`);
      if (res.data && res.data.case_id) {
        setCaseDetails(res.data);
      } else {
        throw new Error('Case not found');
      }
    } catch (err) {
      // 2. Try phone search or search parameter query
      try {
        const searchRes = await axios.get(`/api/cases?search=${encodeURIComponent(trimmed)}`);
        if (searchRes.data && Array.isArray(searchRes.data) && searchRes.data.length > 0) {
          const firstCaseId = searchRes.data[0].case_id || searchRes.data[0].case_number;
          const fullRes = await axios.get(`/api/cases/${firstCaseId}`);
          setCaseDetails(fullRes.data);
        } else {
          // Fallback to mock dictionary for offline / hackathon demo resilience
          const uppercaseTerm = trimmed.toUpperCase();
          if (MOCK_CASES[uppercaseTerm]) {
            setCaseDetails(MOCK_CASES[uppercaseTerm]);
          } else if (trimmed === '9841234567') {
            setCaseDetails(MOCK_CASES['KTM-2026-0891']);
          } else {
            setError('No court case found for the provided Case ID or phone number.');
            setCaseDetails(null);
          }
        }
      } catch (e) {
        // Fallback check in mock cases
        const uppercaseTerm = trimmed.toUpperCase();
        if (MOCK_CASES[uppercaseTerm]) {
          setCaseDetails(MOCK_CASES[uppercaseTerm]);
        } else if (trimmed === '9841234567') {
          setCaseDetails(MOCK_CASES['KTM-2026-0891']);
        } else {
          setError('Case lookup failed. Please check the Case ID or phone number.');
          setCaseDetails(null);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch for default mock case
    handleSearch('KTM-2026-0891');
  }, []);

  const handleDocumentStatusChange = (docId, newStatus) => {
    if (!caseDetails || !caseDetails.documents) return;
    const updatedDocs = caseDetails.documents.map(d =>
      d.doc_id === docId ? { ...d, status: newStatus } : d
    );
    setCaseDetails({
      ...caseDetails,
      documents: updatedDocs
    });
  };

  const missingDocsCount = caseDetails?.documents?.filter(d => d.status === 'missing')?.length || 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Search Hero Box */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-lg border border-slate-800">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-semibold uppercase tracking-wider mb-3">
            <Scale className="w-4 h-4" /> District Court Citizen Portal
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Track Case Status & Hearing Schedule
          </h2>
          <p className="text-slate-300 text-sm mt-2 leading-relaxed">
            Enter your District Court Case Number (e.g., <code className="text-amber-300">KTM-2026-0891</code>) or registered mobile phone number to view real-time timeline, missing document alerts, and hearing notices.
          </p>

          {/* Search Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch(query);
            }}
            className="mt-6 flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3.5 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Case ID (e.g. KTM-2026-0891) or Phone Number..."
                className="w-full pl-11 pr-4 py-3 bg-slate-800/90 text-white placeholder-slate-400 border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium text-sm transition"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-sm transition flex items-center justify-center gap-2 shadow-md shrink-0 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" /> Searching...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" /> Search Case
                </>
              )}
            </button>
          </form>

          {/* Quick Search Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1">
              <Info className="w-3.5 h-3.5" /> Quick Demos:
            </span>
            <button
              onClick={() => {
                setQuery('KTM-2026-0891');
                handleSearch('KTM-2026-0891');
              }}
              className="bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 px-2.5 py-1 rounded-lg transition"
            >
              Case KTM-2026-0891
            </button>
            <button
              onClick={() => {
                setQuery('9841234567');
                handleSearch('9841234567');
              }}
              className="bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 px-2.5 py-1 rounded-lg transition"
            >
              Phone: 9841234567
            </button>
            <button
              onClick={() => {
                setQuery('PAT-2026-0412');
                handleSearch('PAT-2026-0412');
              }}
              className="bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 px-2.5 py-1 rounded-lg transition"
            >
              Case PAT-2026-0412
            </button>
          </div>
        </div>
      </div>

      {/* Error Message Display */}
      {error && (
        <div className="bg-red-50 border-2 border-red-300 rounded-xl p-4 flex items-center gap-3 text-red-800 text-sm">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
          <p className="font-medium">{error}</p>
        </div>
      )}

      {/* Case Details Dashboard Section */}
      {caseDetails && (
        <div className="space-y-6">
          {/* Header Case Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md border border-slate-300">
                    {caseDetails.type || 'Civil'} Case
                  </span>
                  <span
                    className={`text-xs font-bold uppercase px-3 py-0.5 rounded-full border ${
                      caseDetails.status === 'rescheduled'
                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                        : caseDetails.status === 'active'
                        ? 'bg-blue-100 text-blue-800 border-blue-300'
                        : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    }`}
                  >
                    Status: {caseDetails.status || 'Registered'}
                  </span>
                </div>

                <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <Scale className="w-6 h-6 text-amber-600" />
                  Case #{caseDetails.case_number || caseDetails.case_id}
                </h3>
              </div>

              <div className="flex items-center gap-2 text-sm text-slate-600 bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl">
                <Briefcase className="w-4 h-4 text-slate-500" />
                <span>Presiding Judge:</span>
                <span className="font-bold text-slate-900">
                  {caseDetails.judge_name || 'Hon. District Judge'}
                </span>
              </div>
            </div>

            {/* Case Summary */}
            <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5" /> Case Summary
              </h4>
              <p className="text-slate-800 text-sm leading-relaxed">
                {caseDetails.summary || 'No summary registered for this case.'}
              </p>
            </div>

            {/* Linked Parties Cards */}
            <div className="mt-6">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Registered Case Parties ({caseDetails.parties?.length || 0})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {caseDetails.parties && caseDetails.parties.length > 0 ? (
                  caseDetails.parties.map((party, idx) => {
                    const role = (party.role || 'party').toLowerCase();
                    const isPlaintiff = role === 'plaintiff';
                    const isLawyer = role === 'lawyer';

                    return (
                      <div
                        key={party.party_id || idx}
                        className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 hover:border-slate-300 transition"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                              isPlaintiff
                                ? 'bg-emerald-100 text-emerald-800'
                                : isLawyer
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {party.role}
                          </span>
                          <UserCheck className="w-4 h-4 text-slate-400" />
                        </div>
                        <h5 className="font-bold text-slate-900 text-sm">
                          {party.name}
                        </h5>
                        {party.phone && (
                          <p className="text-xs text-slate-600 flex items-center gap-1 mt-1">
                            <Phone className="w-3 h-3 text-slate-400" /> {party.phone}
                          </p>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-400 italic col-span-full">
                    No party contacts linked to this case record yet.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Sub-Sections Navigation Tabs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex border-b border-slate-200 mb-6 overflow-x-auto scrollbar-none gap-2">
              <button
                onClick={() => setActiveTab('timeline')}
                className={`pb-3 px-4 text-sm font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                  activeTab === 'timeline'
                    ? 'border-amber-600 text-amber-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Layers className="w-4 h-4" />
                Case Timeline
                <span className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full font-normal">
                  {caseDetails.hearings?.length || 0}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('checklist')}
                className={`pb-3 px-4 text-sm font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                  activeTab === 'checklist'
                    ? 'border-amber-600 text-amber-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileText className="w-4 h-4" />
                Document Checklist
                {missingDocsCount > 0 ? (
                  <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-bold animate-pulse">
                    {missingDocsCount} Missing
                  </span>
                ) : (
                  <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-0.5 rounded-full font-normal">
                    {caseDetails.documents?.length || 0}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('notifications')}
                className={`pb-3 px-4 text-sm font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                  activeTab === 'notifications'
                    ? 'border-amber-600 text-amber-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Bell className="w-4 h-4" />
                Notifications & SMS Log
                <span className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full font-normal">
                  {caseDetails.notifications?.length || 0}
                </span>
              </button>
            </div>

            {/* Active Tab View Rendering */}
            {activeTab === 'timeline' && (
              <Timeline
                hearings={caseDetails.hearings || []}
                caseData={caseDetails}
                notifications={caseDetails.notifications || []}
              />
            )}

            {activeTab === 'checklist' && (
              <DocumentChecklist
                documents={caseDetails.documents || []}
                caseId={caseDetails.case_id}
                onStatusChange={handleDocumentStatusChange}
              />
            )}

            {activeTab === 'notifications' && (
              <NotificationFeed
                notifications={caseDetails.notifications || []}
                recipientPhone={caseDetails.parties?.[0]?.phone || ''}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
