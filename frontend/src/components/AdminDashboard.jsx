import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Calendar,
  FileWarning,
  ShieldCheck,
  RefreshCw,
  Eye,
  Scale,
  Briefcase,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ChevronDown,
  Archive,
  Edit2,
  History,
  User,
  Ban,
  Upload
} from 'lucide-react';
import PdfUploader from './PdfUploader';
import RescheduleModal from './RescheduleModal';
import MessageConfirmationModal from './MessageConfirmationModal';
import RejectCaseModal from './RejectCaseModal';
import DocumentDropzone from './DocumentDropzone';
import DashboardAnalytics from './DashboardAnalytics';
import { useLanguage } from '../context/LanguageContext';

// Mock fallback data for demo resilience
const MOCK_CASES = [
  {
    case_id: 1,
    case_number: 'KTM-2026-0891',
    type: 'civil',
    status: 'registered',
    judge_name: 'Hon. R. Sharma',
    summary: 'Property boundary and land ownership dispute in Kathmandu',
    next_hearing: '2026-08-20',
    hearing_status: 'scheduled',
    missing_docs_count: 1,
    parties: [
      { name: 'Hari Prasad Dahal', role: 'plaintiff', phone: '9841234567' },
      { name: 'Ramesh Kumar Shrestha', role: 'defendant', phone: '9818765432' }
    ]
  },
  {
    case_id: 2,
    case_number: 'PAT-2026-0412',
    type: 'criminal',
    status: 'registered',
    judge_name: 'Hon. S. Adhikari',
    summary: 'Financial fraud and banking scam investigation',
    next_hearing: '2026-08-22',
    hearing_status: 'scheduled',
    missing_docs_count: 0,
    parties: [
      { name: 'Government of Nepal / District Attorney', role: 'prosecutor', phone: '9841234567' },
      { name: 'Bikram Thapa', role: 'defendant', phone: '9818765432' }
    ]
  },
  {
    case_id: 3,
    case_number: 'BKT-2026-0105',
    type: 'civil',
    status: 'registered',
    judge_name: 'Hon. M. Karki',
    summary: 'Commercial construction contract breach and compensation claim',
    next_hearing: '2026-08-28',
    hearing_status: 'scheduled',
    missing_docs_count: 1,
    parties: [
      { name: 'Bhaktapur Builders Pvt. Ltd.', role: 'plaintiff', phone: '9841234567' },
      { name: 'Sunshine Housing Enterprises', role: 'defendant', phone: '9818765432' }
    ]
  }
];

export default function AdminDashboard() {
  const { t } = useLanguage();
  const [cases, setCases] = useState([]);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [selectedCaseForReschedule, setSelectedCaseForReschedule] = useState(null);
  const [selectedCaseForView, setSelectedCaseForView] = useState(null);
  const [caseViewData, setCaseViewData] = useState(null);
  const [loadingCases, setLoadingCases] = useState(true);

  // Edit case state
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCaseForEdit, setSelectedCaseForEdit] = useState(null);
  const [editFormData, setEditFormData] = useState({
    judge_name: '',
    summary: '',
    status: ''
  });

  // Registration form state
  const [formData, setFormData] = useState({
    case_number: '',
    type: 'civil',
    judge_name: '',
    hearing_date: '',
    summary: '',
    parties: [],
    documents: ''
  });
  const [docFiles, setDocFiles] = useState({}); // { [docIndex]: [File, File] }
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  // Message Confirmation Modal state (Task 3 — Pahichan)
  const [showMsgConfirmModal, setShowMsgConfirmModal] = useState(false);
  const [pendingCasePayload, setPendingCasePayload] = useState(null);

  // Reject Case Modal state (Task 3 — Pahichan)
  const [selectedCaseForReject, setSelectedCaseForReject] = useState(null);
  const [rejectLoading, setRejectLoading] = useState(false);

  const fetchCases = useCallback(async () => {
    setLoadingCases(true);
    try {
      const res = await axios.get(`/api/cases?search=${encodeURIComponent(search)}`);
      setCases(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.warn('API unavailable, using mock data:', err.message);
      // Filter mock data locally if search is provided
      if (search) {
        const s = search.toLowerCase();
        setCases(MOCK_CASES.filter(c =>
          c.case_number.toLowerCase().includes(s) ||
          c.judge_name.toLowerCase().includes(s) ||
          c.parties?.some(p => p.name.toLowerCase().includes(s) || p.phone?.includes(s))
        ));
      } else {
        setCases(MOCK_CASES);
      }
    } finally {
      setLoadingCases(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => fetchCases(), 300); // debounce
    return () => clearTimeout(timer);
  }, [fetchCases]);

  // Metrics
  const totalCases = cases.length;
  const scheduledHearings = cases.filter(c => c.hearing_status === 'scheduled').length;
  const missingDocsTotal = cases.reduce((sum, c) => sum + (c.missing_docs_count || 0), 0);
  const rescheduledCases = cases.filter(c => c.hearing_status === 'rescheduled' || c.status === 'rescheduled').length;

  // Generate case number
  const generateCaseNumber = () => {
    const prefixes = ['KTM', 'PAT', 'BKT', 'BIR', 'LAL'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = String(Math.floor(Math.random() * 9000) + 1000);
    return `${prefix}-2026-${num}`;
  };

  // Auto-fill from PDF extraction
  const handlePdfExtracted = (data) => {
    setFormData(prev => ({
      ...prev,
      case_number: data.case_number || prev.case_number,
      type: data.type || prev.type,
      judge_name: data.judge_name || prev.judge_name,
      hearing_date: data.hearing_date || prev.hearing_date,
      summary: data.summary || prev.summary,
      parties: data.parties && data.parties.length > 0 ? data.parties : prev.parties,
      documents: data.required_documents
        ? data.required_documents.join(', ')
        : prev.documents
    }));
    // Auto-advance to Step 2 (Case Details) so the user can review the filled data
    setWizardStep(2);
  };

  // Step 1: Validate and show message confirmation modal
  const handleSubmitCase = (e) => {
    e.preventDefault();
    setSubmitError(null);

    // 1. Enforce strict required fields validation
    if (!formData.type) {
      setSubmitError('Case Type is required.');
      return;
    }
    if (!formData.judge_name || !formData.judge_name.trim()) {
      setSubmitError('Judge Name is a required field for case registration.');
      return;
    }
    if (!formData.hearing_date) {
      setSubmitError('Initial Hearing Date is a required field.');
      return;
    }


    // 2. Validate & normalize party phone numbers
    // Accepts: 9841234567 | 9741234567 | 977984... | +977984... | 01xxxxxxx (landlines stripped)
    const normalizeNepalPhone = (raw) => {
      let p = raw.trim().replace(/[\s\-().]/g, ''); // strip whitespace, dashes, parens
      if (p.startsWith('+977')) p = p.slice(4);      // +977... → strip prefix
      else if (p.startsWith('977') && p.length > 10) p = p.slice(3); // 977xxxx → strip country code
      return p; // Should now be a 9/10-digit local number
    };

    const nepalMobileRegex = /^9[6-9]\d{8}$/; // 10 digits: 96/97/98/99xxxxxxxx
    const nepalAltRegex    = /^9[0-5]\d{8}$/; // 10 digits: 90-95xxxxxxxx (NTC landline mobile)
    const isValidNepalPhone = (p) => nepalMobileRegex.test(p) || nepalAltRegex.test(p);

    const normalizedParties = [];
    for (let i = 0; i < formData.parties.length; i++) {
      const party = formData.parties[i];
      if (party.phone && party.phone.trim()) {
        const normalized = normalizeNepalPhone(party.phone);
        if (!isValidNepalPhone(normalized)) {
          setSubmitError(
            `Invalid phone "${party.phone}" for ${party.name || 'Party ' + (i + 1)}. ` +
            `Accepted formats: 9841234567 · +9779841234567 · 9779841234567`
          );
          return;
        }
        normalizedParties.push({ ...party, phone: normalized });
      } else {
        normalizedParties.push(party);
      }
    }

    // Don't set submitting=true here — wait until the user confirms in the WhatsApp modal
    const docList = formData.documents
      ? formData.documents.split(',').map(d => d.trim()).filter(Boolean)
      : [];

    const caseNum = formData.case_number || generateCaseNumber();
    const hDate = formData.hearing_date || new Date().toISOString().split('T')[0];

    const payload = {
      case_number: caseNum,
      type: formData.type,
      judge_name: formData.judge_name || null,
      summary: formData.summary || null,
      hearing_date: hDate,
      parties: normalizedParties,
      documents: docList
    };

    setPendingCasePayload(payload);
    setShowMsgConfirmModal(true);
  };

  // Step 2: Actually submit after message review
  const handleFinalCaseSubmit = async (customMessage, skipNotification) => {
    setSubmitting(true);
    setSubmitError(null);

    try {
      // Build FormData payload to support file uploads via Multer
      const bodyFormData = new FormData();
      bodyFormData.append('case_number', pendingCasePayload.case_number);
      bodyFormData.append('type', pendingCasePayload.type);
      bodyFormData.append('judge_name', pendingCasePayload.judge_name || '');
      bodyFormData.append('summary', pendingCasePayload.summary || '');
      bodyFormData.append('hearing_date', pendingCasePayload.hearing_date);
      bodyFormData.append('parties', JSON.stringify(pendingCasePayload.parties));
      bodyFormData.append('documents', JSON.stringify(pendingCasePayload.documents));
      
      bodyFormData.append('skip_notification', skipNotification);
      if (customMessage) {
        bodyFormData.append('custom_message', customMessage);
      }

      // Append attached files per document requirement
      pendingCasePayload.documents.forEach((_, idx) => {
        const filesForDoc = docFiles[idx] || [];
        filesForDoc.forEach(file => {
          bodyFormData.append(`doc_files_${idx}`, file);
        });
      });

      await axios.post('/api/cases', bodyFormData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setShowMsgConfirmModal(false);
      setSubmitSuccess(true);
      setTimeout(() => {
        setSubmitSuccess(false);
        setShowCreateModal(false);
        setPendingCasePayload(null);
        setFormData({
          case_number: '',
          type: 'civil',
          judge_name: '',
          hearing_date: '',
          summary: '',
          parties: [],
          documents: ''
        });
        setDocFiles({});
        fetchCases();
      }, 1500);
    } catch (err) {
      setSubmitError(
        err.response?.data?.error || 'Failed to register case. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Case Rejection handler (Task 3 — Pahichan)
  const handleRejectCase = async (rejectionReason, skipNotification, customMessage) => {
    if (!selectedCaseForReject) return;
    setRejectLoading(true);
    try {
      await axios.patch(`/api/cases/${selectedCaseForReject.case_id}/reject`, {
        rejection_reason: rejectionReason,
        skip_notification: skipNotification,
        custom_message: customMessage
      });
      setSelectedCaseForReject(null);
      fetchCases();
    } catch (err) {
      console.error('Reject case error:', err);
      // Still close modal for demo resilience
      setSelectedCaseForReject(null);
    } finally {
      setRejectLoading(false);
    }
  };

  // View full case details
  const handleViewCase = async (caseItem) => {
    if (!caseItem) return;
    setSelectedCaseForView(caseItem);
    
    // Set immediate state from available caseItem data so drawer opens instantly
    setCaseViewData({
      case: caseItem,
      parties: caseItem.parties || [],
      hearings: caseItem.hearings || [],
      documents: caseItem.documents || [],
      notifications: caseItem.notifications || [],
      audit_logs: caseItem.audit_logs || []
    });

    const caseIdentifier = caseItem.case_id || caseItem.case_number;
    if (caseIdentifier) {
      try {
        const res = await axios.get(`/api/cases/${caseIdentifier}`);
        if (res.data) {
          setCaseViewData(res.data);
        }
      } catch (err) {
        console.warn('Could not fetch full case detail from backend, using preloaded data:', err);
      }
    }
  };

  const handleArchiveCase = async (caseId) => {
    if (!window.confirm('Are you sure you want to archive this case?')) return;
    try {
      await axios.delete(`/api/cases/${caseId}`);
      fetchCases();
    } catch (err) {
      alert('Failed to archive case');
    }
  };

  const handleEditCaseSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.patch(`/api/cases/${selectedCaseForEdit.case_id}`, editFormData);
      setShowEditModal(false);
      fetchCases();
    } catch (err) {
      alert('Failed to update case details');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <DashboardAnalytics cases={cases} />
      
      {/* Metrics Header Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricCard
          icon={<Layers className="w-5 h-5" />}
          label="Total Cases"
          value={totalCases}
          color="blue"
        />
        <MetricCard
          icon={<Calendar className="w-5 h-5" />}
          label="Scheduled Hearings"
          value={scheduledHearings}
          color="emerald"
        />
        <MetricCard
          icon={<FileWarning className="w-5 h-5" />}
          label="Missing Documents"
          value={missingDocsTotal}
          color="red"
          alert={missingDocsTotal > 0}
        />
        <MetricCard
          icon={<RefreshCw className="w-5 h-5" />}
          label="Rescheduled"
          value={rescheduledCases}
          color="amber"
        />
      </div>

      {/* Search & Actions Bar */}
      <div className="bg-white dark:bg-legal-800 border border-legal-200 dark:border-legal-700 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-legal-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by case number, party name, or phone..."
            className="w-full pl-10 pr-4 py-2.5 bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 focus:border-transparent transition"
          />
        </div>
        <button
          onClick={() => {
            setFormData(prev => ({ ...prev, case_number: generateCaseNumber() }));
            setShowCreateModal(true);
          }}
          className="px-5 py-2.5 bg-gold-600 hover:bg-gold-500 text-white font-bold rounded-xl text-sm transition flex items-center gap-2 shadow-md shadow-gold-600/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          {t('register_new_case')}
        </button>
      </div>

      {/* Case List Table */}
      <div className="bg-white dark:bg-legal-800 border border-legal-200 dark:border-legal-700 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-legal-50 dark:bg-legal-900 border-b border-legal-200 dark:border-legal-700">
                <th className="text-left px-4 py-3 font-bold text-legal-600 dark:text-legal-300 text-xs uppercase tracking-wider">Case Number</th>
                <th className="text-left px-4 py-3 font-bold text-legal-600 dark:text-legal-300 text-xs uppercase tracking-wider">Type</th>
                <th className="text-left px-4 py-3 font-bold text-legal-600 dark:text-legal-300 text-xs uppercase tracking-wider hidden md:table-cell">Judge</th>
                <th className="text-left px-4 py-3 font-bold text-legal-600 dark:text-legal-300 text-xs uppercase tracking-wider">Next Hearing</th>
                <th className="text-left px-4 py-3 font-bold text-legal-600 dark:text-legal-300 text-xs uppercase tracking-wider">Docs</th>
                <th className="text-left px-4 py-3 font-bold text-legal-600 dark:text-legal-300 text-xs uppercase tracking-wider">Status</th>
                <th className="text-right px-4 py-3 font-bold text-legal-600 dark:text-legal-300 text-xs uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-legal-100">
              {loadingCases ? (
                <>
                  {[...Array(5)].map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="px-4 py-4"><div className="h-4 bg-legal-200 dark:bg-legal-700 rounded w-24"></div></td>
                      <td className="px-4 py-4"><div className="h-4 bg-legal-200 dark:bg-legal-700 rounded w-16"></div></td>
                      <td className="px-4 py-4 hidden md:table-cell"><div className="h-4 bg-legal-200 dark:bg-legal-700 rounded w-32"></div></td>
                      <td className="px-4 py-4"><div className="h-4 bg-legal-200 dark:bg-legal-700 rounded w-20"></div></td>
                      <td className="px-4 py-4"><div className="h-4 bg-legal-200 dark:bg-legal-700 rounded w-16"></div></td>
                      <td className="px-4 py-4"><div className="h-4 bg-legal-200 dark:bg-legal-700 rounded w-16"></div></td>
                      <td className="px-4 py-4 text-right"><div className="h-6 bg-legal-200 dark:bg-legal-700 rounded w-32 ml-auto"></div></td>
                    </tr>
                  ))}
                </>
              ) : cases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <Scale className="w-8 h-8 text-legal-300 mx-auto" />
                    <p className="text-legal-500 dark:text-legal-400 text-sm mt-2">No cases found</p>
                  </td>
                </tr>
              ) : (
                cases.map((c) => (
                  <tr key={c.case_id} className="hover:bg-legal-50/50 transition">
                    <td className="px-4 py-3">
                      <span className="font-bold text-legal-900 dark:text-white">{c.case_number}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          c.type === 'criminal'
                            ? 'bg-rose-100 text-rose-700 border-rose-200'
                            : 'bg-blue-100 text-blue-700 border-blue-200'
                        }`}
                      >
                        {c.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-legal-600 dark:text-legal-300 hidden md:table-cell">
                      {c.judge_name || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-legal-900 dark:text-white font-medium">{c.next_hearing || '—'}</span>
                        {c.hearing_status && (
                          <span
                            className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              c.hearing_status === 'rescheduled'
                                ? 'bg-gold-100 text-gold-700'
                                : c.hearing_status === 'scheduled'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-legal-100 text-legal-600 dark:text-legal-300'
                            }`}
                          >
                            {c.hearing_status}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {(c.missing_docs_count || 0) > 0 ? (
                        <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                          {c.missing_docs_count} Missing
                        </span>
                      ) : (
                        <span className="text-emerald-600 flex items-center gap-1 text-xs font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {c.status === 'rejected' ? (
                        <span className="bg-red-100 text-red-700 border border-red-200 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                          Rejected
                        </span>
                      ) : (
                        <span className="bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                          {c.status || 'Active'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleViewCase(c)}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-legal-100 hover:bg-legal-200 text-legal-700 dark:text-legal-200 rounded-lg transition flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                        <button
                          onClick={() => {
                            setSelectedCaseForEdit(c);
                            setEditFormData({
                              judge_name: c.judge_name || '',
                              summary: c.summary || '',
                              status: c.status || 'registered'
                            });
                            setShowEditModal(true);
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition flex items-center gap-1"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleArchiveCase(c.case_id)}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-lg transition flex items-center gap-1"
                        >
                          <Archive className="w-3.5 h-3.5" /> Archive
                        </button>
                        {c.status !== 'rejected' && (
                          <>
                            <button
                              onClick={() => setSelectedCaseForReschedule(c)}
                              className="px-2.5 py-1.5 text-xs font-semibold bg-gold-100 hover:bg-gold-200 text-gold-700 rounded-lg transition flex items-center gap-1"
                            >
                              <RefreshCw className="w-3.5 h-3.5" /> Reschedule
                            </button>
                            <button
                              onClick={() => setSelectedCaseForReject(c)}
                              className="px-2.5 py-1.5 text-xs font-semibold bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition flex items-center gap-1"
                            >
                              <Ban className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reschedule Modal */}
      <RescheduleModal
        caseData={selectedCaseForReschedule}
        isOpen={!!selectedCaseForReschedule}
        onClose={() => setSelectedCaseForReschedule(null)}
        onSuccess={fetchCases}
      />

      {/* Edit Case Modal */}
      {showEditModal && selectedCaseForEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-legal-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-legal-900 px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-white flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-blue-400" />
                Edit Case {selectedCaseForEdit.case_number}
              </h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-legal-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleEditCaseSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-legal-700 dark:text-legal-200 mb-1">Judge Name</label>
                <input
                  type="text"
                  value={editFormData.judge_name}
                  onChange={(e) => setEditFormData({ ...editFormData, judge_name: e.target.value })}
                  className="w-full px-3 py-2 bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 transition"
                  placeholder="Judge Name"
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-legal-700 dark:text-legal-200 mb-1">Status</label>
                <select
                  value={editFormData.status}
                  onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                  className="w-full px-3 py-2 bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 transition"
                >
                  <option value="registered">Registered</option>
                  <option value="active">Active</option>
                  <option value="closed">Closed</option>
                  <option value="appealed">Appealed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-legal-700 dark:text-legal-200 mb-1">Summary</label>
                <textarea
                  value={editFormData.summary}
                  onChange={(e) => setEditFormData({ ...editFormData, summary: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 transition resize-none"
                  placeholder="Case summary..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 py-2.5 bg-legal-100 hover:bg-legal-200 text-legal-700 dark:text-legal-200 font-bold rounded-xl text-sm transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition flex justify-center items-center gap-2 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Case Modal (Task 3 — Pahichan) */}
      <RejectCaseModal
        isOpen={!!selectedCaseForReject}
        onClose={() => setSelectedCaseForReject(null)}
        caseData={selectedCaseForReject}
        onConfirmReject={handleRejectCase}
        actionLoading={rejectLoading}
      />

      {/* Message Confirmation Modal for Case Registration (Task 3 — Pahichan) */}
      {showMsgConfirmModal && pendingCasePayload && (
        <MessageConfirmationModal
          isOpen={showMsgConfirmModal}
          onClose={() => { setShowMsgConfirmModal(false); setSubmitting(false); }}
          title="Confirm Case Filing Notification"
          subtitle={`Review WhatsApp notice for Case #${pendingCasePayload.case_number}`}
          recipients={pendingCasePayload.parties || []}
          defaultMessage={`🏛️ *Nyaya Sathi — Court Notice*\n\nDear Citizen,\n\nYour case *${pendingCasePayload.case_number}* has been registered successfully.\n\n📅 *Initial Hearing Date:* ${pendingCasePayload.hearing_date}\n\nPlease ensure your presence on the scheduled date.\n\n— District Court Registry`}
          onConfirm={handleFinalCaseSubmit}
          actionLoading={submitting}
        />
      )}

      {/* Case View Detail Drawer */}
      {selectedCaseForView && caseViewData && (
        <CaseDetailDrawer
          data={caseViewData}
          onClose={() => {
            setSelectedCaseForView(null);
            setCaseViewData(null);
          }}
        />
      )}

      {/* Create Case Slide-Over Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}
        >
          <div className="bg-white dark:bg-legal-800 w-full max-w-2xl h-full overflow-y-auto shadow-2xl animate-in">
            {/* Modal Header */}
            <div className="sticky top-0 z-10 bg-gradient-to-r from-legal-900 to-legal-800 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-gold-400" />
                <h3 className="font-bold text-base">Register New Court Case</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-legal-400 hover:text-white transition p-1 rounded-lg hover:bg-legal-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Success Toast */}
            {submitSuccess && (
              <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-3 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <p className="text-sm font-medium text-emerald-800">
                  Case registered successfully! Refreshing case list...
                </p>
              </div>
            )}

            {/* Error */}
            {submitError && (
              <div className="bg-red-50 border-b border-red-200 px-6 py-3 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <p className="text-sm font-medium text-red-800">{submitError}</p>
              </div>
            )}

            <div className="p-6 space-y-6">
              {/* Wizard Progress Header */}
              <div className="px-4">
                <div className="flex items-center justify-between mb-8 relative">
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-legal-200 dark:bg-legal-700 -z-10 rounded-full"></div>
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-gold-500 transition-all duration-500 -z-10 rounded-full" style={{ width: `${((wizardStep - 1) / 3) * 100}%` }}></div>
                  {[1, 2, 3, 4].map(step => (
                    <div key={step} className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-500 shadow-sm ${wizardStep >= step ? 'bg-gradient-to-r from-gold-500 to-gold-400 text-white shadow-gold-500/40 ring-4 ring-white dark:ring-legal-800' : 'bg-white dark:bg-legal-900 text-legal-400 border-2 border-legal-200 dark:border-legal-700'}`}>
                      {step}
                    </div>
                  ))}
                </div>
              </div>

              {/* Registration Form */}
              <form onSubmit={handleSubmitCase} className="space-y-5">
                {wizardStep === 1 && (
                  <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-4">
                    <h4 className="text-sm font-bold text-legal-700 dark:text-legal-200 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <ShieldCheck className="w-5 h-5 text-gold-500" />
                      Step 1: AI Document Extraction (Optional)
                    </h4>
                    <PdfUploader onExtracted={handlePdfExtracted} />
                  </div>
                )}

                {wizardStep === 2 && (
                  <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-5">
                    <h4 className="text-sm font-bold text-legal-700 dark:text-legal-200 uppercase tracking-wider flex items-center gap-1.5 mb-4">
                      <Briefcase className="w-5 h-5 text-gold-500" />
                      Step 2: Case Registration Details
                    </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Case Number */}
                  <div>
                    <label className="block text-xs font-bold text-legal-700 dark:text-legal-200 mb-1">
                      Case Number
                    </label>
                    <input
                      type="text"
                      value={formData.case_number}
                      onChange={(e) => setFormData(p => ({ ...p, case_number: e.target.value }))}
                      placeholder="Auto-generated"
                      className="w-full px-3 py-2.5 bg-white dark:bg-legal-800 border border-legal-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 transition"
                    />
                  </div>

                  {/* Case Type */}
                  <div>
                    <label className="block text-xs font-bold text-legal-700 dark:text-legal-200 mb-1">
                      Case Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData(p => ({ ...p, type: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-white dark:bg-legal-800 border border-legal-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 transition"
                    >
                      <option value="civil">Civil</option>
                      <option value="criminal">Criminal</option>
                    </select>
                  </div>

                  {/* Judge Name */}
                  <div>
                    <label className="block text-xs font-bold text-legal-700 dark:text-legal-200 mb-1">
                      Judge Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.judge_name}
                      onChange={(e) => setFormData(p => ({ ...p, judge_name: e.target.value }))}
                      placeholder="e.g. Hon. R. Sharma"
                      required
                      className="w-full px-3 py-2.5 bg-white dark:bg-legal-800 border border-legal-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 transition"
                    />
                  </div>

                  {/* Hearing Date */}
                  <div>
                    <label className="block text-xs font-bold text-legal-700 dark:text-legal-200 mb-1">
                      Initial Hearing Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={formData.hearing_date}
                      onChange={(e) => setFormData(p => ({ ...p, hearing_date: e.target.value }))}
                      required
                      className="w-full px-3 py-2.5 bg-white dark:bg-legal-800 border border-legal-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 transition"
                    />
                  </div>
                </div>

                {/* Summary */}
                <div>
                  <label className="block text-xs font-bold text-legal-700 dark:text-legal-200 mb-1">
                    Case Summary
                  </label>
                  <textarea
                    value={formData.summary}
                    onChange={(e) => setFormData(p => ({ ...p, summary: e.target.value }))}
                    rows={3}
                    placeholder="Brief description of the case..."
                    className="w-full px-3 py-2.5 bg-white dark:bg-legal-800 border border-legal-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 transition resize-none"
                  />
                </div>

                {/* Dynamic Parties Section */}
                <div className="bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-bold text-legal-500 dark:text-legal-400 uppercase tracking-wider flex items-center gap-1.5">
                      <User className="w-4 h-4" /> Parties Involved
                    </h5>
                    <button
                      type="button"
                      onClick={() => setFormData(p => ({ ...p, parties: [...p.parties, { name: '', role: 'plaintiff', phone: '', email: '' }] }))}
                      className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200 transition"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Party
                    </button>
                  </div>

                  {formData.parties.length === 0 ? (
                    <div className="text-center p-6 border-2 border-dashed border-legal-300 rounded-xl bg-white dark:bg-legal-800 text-legal-500 dark:text-legal-400 text-sm">
                      No parties added yet. Click "Add Party" or use AI Extraction.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {formData.parties.map((party, index) => (
                        <div key={index} className="bg-white dark:bg-legal-800 border border-legal-200 dark:border-legal-700 rounded-lg p-3 relative shadow-sm">
                          <button
                            type="button"
                            onClick={() => setFormData(p => ({ ...p, parties: p.parties.filter((_, i) => i !== index) }))}
                            className="absolute top-2 right-2 p-1 text-legal-400 hover:text-red-500 hover:bg-red-50 rounded transition"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-2">
                            <div>
                              <label className="block text-[10px] font-bold text-legal-500 dark:text-legal-400 uppercase mb-1">Role</label>
                              <select
                                value={party.role}
                                onChange={(e) => {
                                  const newParties = [...formData.parties];
                                  newParties[index].role = e.target.value;
                                  setFormData(p => ({ ...p, parties: newParties }));
                                }}
                                className="w-full px-2.5 py-2 bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 transition"
                              >
                                <option value="plaintiff">Plaintiff (Vadi)</option>
                                <option value="defendant">Defendant (Prativadi)</option>
                                <option value="prosecutor">Prosecutor</option>
                                <option value="lawyer">Lawyer</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-legal-500 dark:text-legal-400 uppercase mb-1">Full Name</label>
                              <input
                                type="text"
                                value={party.name}
                                onChange={(e) => {
                                  const newParties = [...formData.parties];
                                  newParties[index].name = e.target.value;
                                  setFormData(p => ({ ...p, parties: newParties }));
                                }}
                                placeholder="Name"
                                className="w-full px-2.5 py-2 bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 transition"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-legal-500 dark:text-legal-400 uppercase mb-1">Phone Number</label>
                              <input
                                type="text"
                                value={party.phone || ''}
                                onChange={(e) => {
                                  const newParties = [...formData.parties];
                                  newParties[index].phone = e.target.value;
                                  setFormData(p => ({ ...p, parties: newParties }));
                                }}
                                placeholder="Phone (Optional)"
                                className="w-full px-2.5 py-2 bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 transition"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-legal-500 dark:text-legal-400 uppercase mb-1">Email</label>
                              <input
                                type="email"
                                value={party.email || ''}
                                onChange={(e) => {
                                  const newParties = [...formData.parties];
                                  newParties[index].email = e.target.value;
                                  setFormData(p => ({ ...p, parties: newParties }));
                                }}
                                placeholder="Email (Optional)"
                                className="w-full px-2.5 py-2 bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 transition"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                  </div>
                )}

                {/* Step 3: Required Documents List & Dynamic Dropzones */}
                {wizardStep === 3 && (
                  <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-legal-700 dark:text-legal-200 mb-1">
                      Required Documents (comma-separated list)
                    </label>
                    <input
                      type="text"
                      value={formData.documents}
                      onChange={(e) => setFormData(p => ({ ...p, documents: e.target.value }))}
                      placeholder="e.g. Citizenship Certificate Copy, Land Ownership Certificate (Lalpurja), Court Fee Receipt"
                      className="w-full px-3 py-2.5 bg-white dark:bg-legal-800 border border-legal-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 transition"
                    />
                  </div>

                  {/* Render Dynamic File Dropzones per Document Requirement */}
                  {formData.documents && (
                    <div className="space-y-3 pt-2">
                      <h5 className="text-xs font-bold text-legal-500 dark:text-legal-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Upload className="w-4 h-4 text-gold-600" />
                        Step 3: Document Upload Dropzones
                      </h5>
                      {formData.documents
                        .split(',')
                        .map(d => d.trim())
                        .filter(Boolean)
                        .map((docName, idx) => (
                          <DocumentDropzone
                            key={idx}
                            docName={docName}
                            docIndex={idx}
                            files={docFiles[idx] || []}
                            onFilesAdd={(newFiles) => {
                              setDocFiles(prev => ({
                                ...prev,
                                [idx]: [...(prev[idx] || []), ...newFiles]
                              }));
                            }}
                            onFileRemove={(fileIdxToRemove) => {
                              setDocFiles(prev => ({
                                ...prev,
                                [idx]: (prev[idx] || []).filter((_, i) => i !== fileIdxToRemove)
                              }));
                            }}
                          />
                        ))}
                    </div>
                  )}
                  </div>
                )}

                {wizardStep === 4 && (
                  <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-5">
                    <h4 className="text-sm font-bold text-legal-700 dark:text-legal-200 uppercase tracking-wider flex items-center gap-1.5 mb-4">
                      <CheckCircle2 className="w-5 h-5 text-gold-500" />
                      Step 4: Final Review
                    </h4>
                    <div className="bg-legal-50 dark:bg-legal-900 rounded-xl p-6 border border-legal-200 dark:border-legal-700">
                      <p className="text-sm text-legal-600 dark:text-legal-300 mb-4">
                        Please confirm all details are correct. A WhatsApp notification will be drafted for the registered parties.
                      </p>
                      <div className="space-y-2 text-sm text-legal-700 dark:text-legal-200">
                        <p><strong className="text-legal-900 dark:text-white">Case Type:</strong> {formData.type}</p>
                        <p><strong className="text-legal-900 dark:text-white">Judge:</strong> {formData.judge_name}</p>
                        <p><strong className="text-legal-900 dark:text-white">Hearing Date:</strong> {formData.hearing_date}</p>
                        <p><strong className="text-legal-900 dark:text-white">Total Parties:</strong> {formData.parties.length}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="sticky bottom-0 bg-white dark:bg-legal-800 p-4 border-t border-legal-200 dark:border-legal-700 mt-8 z-10 flex items-center justify-between shadow-[0_-4px_10px_-2px_rgba(0,0,0,0.1)] -mx-6 -mb-6 px-6">
                  <button
                    type="button"
                    onClick={() => setWizardStep(p => Math.max(1, p - 1))}
                    disabled={wizardStep === 1}
                    className="px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all disabled:opacity-0 bg-legal-100 hover:bg-legal-200 dark:bg-legal-700 dark:hover:bg-legal-600 text-legal-700 dark:text-legal-200"
                  >
                    Back
                  </button>
                  
                  {wizardStep < 4 ? (
                    <button
                      type="button"
                      onClick={() => setWizardStep(p => Math.min(4, p + 1))}
                      className="px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all bg-gold-500 hover:bg-gold-600 text-white shadow-md shadow-gold-500/20"
                    >
                      Next Step
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting || !formData.type}
                      className="px-6 py-2.5 bg-gradient-to-r from-gold-600 to-gold-500 hover:from-gold-500 hover:to-gold-400 text-white font-bold rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-gold-600/20 disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Registering Case...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          Confirm & Register
                        </>
                      )}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Sub-Components ---

function MetricCard({ icon, label, value, color, alert }) {
  const colorMap = {
    blue: 'from-blue-500 to-blue-600 text-blue-50',
    emerald: 'from-emerald-500 to-emerald-600 text-emerald-50',
    red: 'from-red-500 to-red-600 text-red-50',
    amber: 'from-gold-500 to-gold-600 text-gold-50'
  };

  const bgMap = {
    blue: 'bg-blue-500/10 text-blue-600',
    emerald: 'bg-emerald-500/10 text-emerald-600',
    red: 'bg-red-500/10 text-red-600',
    amber: 'bg-gold-500/10 text-gold-600'
  };

  return (
    <div className="bg-white dark:bg-legal-800 border border-legal-200 dark:border-legal-700 rounded-2xl p-4 shadow-sm hover:shadow-md transition">
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2 rounded-xl ${bgMap[color]}`}>
          {icon}
        </div>
        {alert && (
          <span className="bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full animate-pulse">
            ALERT
          </span>
        )}
      </div>
      <p className="text-3xl font-black text-legal-900 dark:text-white">{value}</p>
      <p className="text-xs font-medium text-legal-500 dark:text-legal-400 mt-0.5">{label}</p>
    </div>
  );
}

function CaseDetailDrawer({ data, onClose }) {
  const caseInfo = data.case || data;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-legal-800 w-full max-w-xl h-full overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-legal-900 to-legal-800 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base flex items-center gap-2">
              <Eye className="w-5 h-5 text-gold-400" />
              Case #{caseInfo.case_number || caseInfo.case_id}
            </h3>
            <p className="text-xs text-legal-400 mt-0.5">Full case details & history</p>
          </div>
          <button
            onClick={onClose}
            className="text-legal-400 hover:text-white transition p-1 rounded-lg hover:bg-legal-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Case Summary */}
          <div className="bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                caseInfo.type === 'criminal'
                  ? 'bg-rose-100 text-rose-700 border-rose-200'
                  : 'bg-blue-100 text-blue-700 border-blue-200'
              }`}>
                {caseInfo.type}
              </span>
              <span className="text-xs text-legal-500 dark:text-legal-400">
                Judge: <strong className="text-legal-800 dark:text-legal-100">{caseInfo.judge_name || 'N/A'}</strong>
              </span>
            </div>
            <p className="text-sm text-legal-700 dark:text-legal-200 leading-relaxed">
              {caseInfo.summary || 'No summary available.'}
            </p>
          </div>

          {/* Parties */}
          {data.parties && data.parties.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-legal-500 dark:text-legal-400 uppercase tracking-wider mb-2">
                Parties ({data.parties.length})
              </h4>
              <div className="space-y-2">
                {data.parties.map((p, i) => (
                  <div key={p.party_id || i} className="bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-legal-900 dark:text-white text-sm">{p.name}</p>
                      <p className="text-xs text-legal-500 dark:text-legal-400">{p.phone || 'No phone'} • {p.email || 'No email'}</p>
                    </div>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      p.role === 'plaintiff' ? 'bg-emerald-100 text-emerald-700'
                      : p.role === 'lawyer' ? 'bg-purple-100 text-purple-700'
                      : 'bg-rose-100 text-rose-700'
                    }`}>
                      {p.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hearings */}
          {data.hearings && data.hearings.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-legal-500 dark:text-legal-400 uppercase tracking-wider mb-2">
                Hearing History ({data.hearings.length})
              </h4>
              <div className="space-y-2">
                {data.hearings.map((h, i) => (
                  <div key={h.hearing_id || i} className="bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-lg p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-legal-400" />
                      <span className="font-bold text-legal-900 dark:text-white text-sm">{h.date}</span>
                    </div>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      h.status === 'rescheduled' ? 'bg-gold-100 text-gold-700'
                      : h.status === 'scheduled' ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-legal-100 text-legal-600 dark:text-legal-300'
                    }`}>
                      {h.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Documents */}
          {data.documents && data.documents.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-legal-500 dark:text-legal-400 uppercase tracking-wider mb-2">
                Documents ({data.documents.length})
              </h4>
              <div className="space-y-2">
                {data.documents.map((d, i) => (
                  <div key={d.doc_id || i} className="bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-lg p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-legal-800 dark:text-legal-100 font-medium">{d.doc_name}</span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        d.status === 'submitted' ? 'bg-emerald-100 text-emerald-700'
                        : d.status === 'missing' ? 'bg-red-100 text-red-700'
                        : 'bg-gold-100 text-gold-700'
                      }`}>
                        {d.status}
                      </span>
                    </div>

                    {/* Physical File Paths */}
                    {d.file_path && (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-legal-200 dark:border-legal-700/60">
                        {d.file_path.split(',').map((fp, fIdx) => (
                          <a
                            key={fIdx}
                            href={fp.startsWith('http') ? fp : fp.startsWith('/') ? `http://localhost:5000${fp}` : `http://localhost:5000/${fp}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] font-medium text-gold-700 bg-gold-50 border border-gold-200 hover:bg-gold-100 px-2 py-0.5 rounded flex items-center gap-1 transition"
                          >
                            <FileText className="w-3 h-3 text-gold-600" />
                            {fp.split('-').slice(0, -1).join('-').split('/').pop() || 'Uploaded Document'}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notifications */}
          {data.notifications && data.notifications.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-legal-500 dark:text-legal-400 uppercase tracking-wider mb-2">
                Notifications ({data.notifications.length})
              </h4>
              <div className="space-y-2">
                {data.notifications.map((n, i) => (
                  <div key={n.notif_id || i} className="bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-lg p-3">
                    <p className="text-sm text-legal-800 dark:text-legal-100">{n.message}</p>
                    <p className="text-[10px] text-legal-400 mt-1">{n.sent_at} • {n.channel}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Audit History */}
          {data.audit_logs && data.audit_logs.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-legal-500 dark:text-legal-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <History className="w-4 h-4" /> Audit History ({data.audit_logs.length})
              </h4>
              <div className="space-y-3 relative before:absolute before:inset-0 before:ml-5 before:-tranlegal-x-px md:before:mx-auto md:before:tranlegal-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-legal-200 before:to-transparent">
                {data.audit_logs.map((log, i) => (
                  <div key={log.log_id || i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-legal-100 text-legal-500 dark:text-legal-400 shadow shrink-0 md:order-1 md:group-odd:-tranlegal-x-1/2 md:group-even:tranlegal-x-1/2">
                      <History className="w-4 h-4" />
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 p-3 rounded-xl shadow-sm">
                      <div className="flex items-center justify-between space-x-2 mb-1">
                        <div className="font-bold text-legal-900 dark:text-white text-xs">{log.action}</div>
                        <time className="text-[10px] text-legal-500 dark:text-legal-400">{new Date(log.timestamp).toLocaleString()}</time>
                      </div>
                      <div className="text-[10px] text-legal-600 dark:text-legal-300 font-mono bg-white dark:bg-legal-800 p-2 border border-legal-100 rounded mt-1 overflow-x-auto whitespace-pre-wrap">
                        {log.new_state && log.new_state !== '{}' ? `New: ${log.new_state}` : 'Archived'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
