import React from 'react';
import { Calendar, CheckCircle2, Clock, AlertTriangle, FileText, Scale, ArrowRight, Bell, History } from 'lucide-react';

export default function Timeline({ hearings = [], caseData = null, notifications = [], auditLogs = [] }) {
  // Build a unified chronological timeline array
  const events = [];

  const targetCase = caseData?.case || caseData;
  const logsList = (auditLogs && auditLogs.length > 0) ? auditLogs : (caseData?.audit_logs || targetCase?.audit_logs || []);

  // 1. Case Registration Event
  if (targetCase) {
    events.push({
      id: 'case-created',
      type: 'registration',
      title: 'Case Formally Registered',
      description: `Case #${targetCase.case_number || targetCase.case_id} registered under ${
        targetCase.type ? targetCase.type.toUpperCase() : 'District Court'
      } jurisdiction. Assigned to Judge ${targetCase.judge_name || 'Unassigned'}.`,
      date: targetCase.created_at || new Date().toISOString(),
      badgeText: 'Registered',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-600 text-white',
    });
  }

  // 2. Hearing Events (Scheduled / Rescheduled)
  if (hearings && hearings.length > 0) {
    hearings.forEach((h, idx) => {
      const isRescheduled = h.status === 'rescheduled' || !!h.reason;
      events.push({
        id: `hearing-${h.hearing_id || idx}`,
        type: isRescheduled ? 'rescheduled' : 'hearing',
        title: isRescheduled ? 'Hearing Date Rescheduled' : 'Hearing Scheduled',
        description: isRescheduled
          ? `Hearing changed to ${h.date}. Delay Reason: "${h.reason || 'Administrative Reschedule'}"`
          : `Court hearing scheduled for ${h.date}.`,
        date: h.created_at || h.date || new Date().toISOString(),
        hearingDate: h.date,
        reason: h.reason,
        status: h.status,
        badgeText: isRescheduled ? 'Rescheduled' : (h.status ? h.status.toUpperCase() : 'Scheduled'),
        badgeColor: isRescheduled
          ? 'bg-gold-100 text-gold-800 border-gold-300'
          : 'bg-blue-100 text-blue-800 border-blue-300',
        icon: isRescheduled ? AlertTriangle : Calendar,
        iconBg: isRescheduled ? 'bg-gold-500 text-white' : 'bg-blue-600 text-white',
      });
    });
  }

  // 3. Notification Milestones
  if (notifications && notifications.length > 0) {
    notifications.forEach((notif, idx) => {
      events.push({
        id: `notif-event-${notif.notif_id || idx}`,
        type: 'notification',
        title: `Notice Dispatched (${notif.channel || 'SMS'})`,
        description: notif.message,
        date: notif.sent_at || new Date().toISOString(),
        badgeText: notif.channel || 'Notice',
        badgeColor: 'bg-legal-100 text-legal-700 dark:text-legal-200 border-legal-300',
        icon: Bell,
        iconBg: 'bg-legal-700 text-white',
      });
    });
  }

  // 4. Clerk Modifications & Audit Logs
  if (logsList && logsList.length > 0) {
    logsList.forEach((log, idx) => {
      let title = 'Court Administrative Update';
      let description = `Clerk action: ${log.action}`;
      let badgeText = 'Clerk Action';
      let badgeColor = 'bg-purple-100 text-purple-800 border-purple-300';
      let icon = History;
      let iconBg = 'bg-purple-600 text-white';

      if (log.action === 'UPDATE_CASE_DETAILS') {
        title = 'Court Record Modified by Clerk';
        try {
          const newSt = typeof log.new_state === 'string' ? JSON.parse(log.new_state) : log.new_state;
          const prevSt = typeof log.previous_state === 'string' ? JSON.parse(log.previous_state) : log.previous_state;
          
          const details = [];
          if (newSt?.judge_name && newSt.judge_name !== prevSt?.judge_name) {
            details.push(`Assigned Judge updated to "${newSt.judge_name}"`);
          }
          if (newSt?.status && newSt.status !== prevSt?.status) {
            details.push(`Case Status changed to "${newSt.status}"`);
          }
          if (newSt?.summary && newSt.summary !== prevSt?.summary) {
            details.push(`Case summary updated`);
          }
          description = details.length > 0 ? details.join(' • ') : 'Case details modified in court registry.';
        } catch {
          description = 'Court record updated by clerk.';
        }
      } else if (log.action === 'ARCHIVE_CASE') {
        title = 'Case Archived by Clerk';
        description = 'Case record moved to archived status by court registry.';
        badgeColor = 'bg-rose-100 text-rose-800 border-rose-300';
        iconBg = 'bg-rose-600 text-white';
      }

      events.push({
        id: `audit-event-${log.log_id || idx}`,
        type: 'audit',
        title: title,
        description: description,
        date: log.timestamp || new Date().toISOString(),
        badgeText: badgeText,
        badgeColor: badgeColor,
        icon: icon,
        iconBg: iconBg,
      });
    });
  }

  // Sort events by date chronologically (oldest first or newest first)
  // Let's sort oldest first for chronological journey (or newest first with clear dates)
  events.sort((a, b) => new Date(a.date) - new Date(b.date));

  if (events.length === 0) {
    return (
      <div className="bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-xl p-8 text-center">
        <Calendar className="w-12 h-12 text-legal-400 mx-auto mb-3" />
        <h4 className="text-lg font-semibold text-legal-700 dark:text-legal-200">No Timeline Events Recorded</h4>
        <p className="text-sm text-legal-500 dark:text-legal-400 max-w-md mx-auto mt-1">
          Chronological court event history will update as hearings are scheduled and notices are issued.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-legal-200 dark:border-legal-700">
        <div className="flex items-center gap-2">
          <Scale className="w-5 h-5 text-gold-600" />
          <h3 className="text-lg font-bold text-legal-800 dark:text-legal-100">Chronological Case Timeline</h3>
        </div>
        <span className="text-xs bg-legal-100 text-legal-600 dark:text-legal-300 font-medium px-2.5 py-1 rounded-full border border-legal-200 dark:border-legal-700">
          {events.length} Events Recorded
        </span>
      </div>

      {/* Vertical Timeline */}
      <div className="relative pl-6 sm:pl-8 border-l-2 border-legal-200 dark:border-legal-700 space-y-6 ml-3 my-4">
        {events.map((event, idx) => {
          const IconComponent = event.icon;
          
          return (
            <div key={event.id || idx} className="relative group">
              {/* Icon Node Dot */}
              <div
                className={`absolute -left-[31px] sm:-left-[39px] top-1 w-8 h-8 rounded-full flex items-center justify-center ring-4 ring-white shadow-sm ${event.iconBg}`}
              >
                <IconComponent className="w-4 h-4" />
              </div>

              {/* Event Card */}
              <div className="bg-white dark:bg-legal-800 border border-legal-200 dark:border-legal-700 rounded-xl p-4 shadow-sm hover:shadow-md transition">
                <div className="flex items-start justify-between gap-3 mb-1.5">
                  <h4 className="font-bold text-legal-900 dark:text-white text-sm flex items-center gap-2">
                    {event.title}
                  </h4>
                  <span
                    className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${event.badgeColor}`}
                  >
                    {event.badgeText}
                  </span>
                </div>

                <p className="text-sm text-legal-700 dark:text-legal-200 leading-relaxed mb-2">
                  {event.description}
                </p>

                {/* Hearing specific detail box */}
                {event.hearingDate && (
                  <div className="mt-2 bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-lg p-2.5 flex items-center gap-2 text-xs font-semibold text-legal-800 dark:text-legal-100">
                    <Calendar className="w-4 h-4 text-gold-600" />
                    <span>Scheduled Hearing Date:</span>
                    <span className="bg-gold-100 text-gold-900 px-2 py-0.5 rounded font-mono">
                      {event.hearingDate}
                    </span>
                    {event.reason && (
                      <span className="text-legal-500 dark:text-legal-400 font-normal ml-auto italic">
                        Reason: {event.reason}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-2 pt-2 border-t border-legal-100 flex items-center justify-between text-xs text-legal-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(event.date).toLocaleDateString('en-US', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <span className="font-mono text-[11px] text-legal-400">
                    ID: {event.id}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
