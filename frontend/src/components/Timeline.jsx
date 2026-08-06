import React from 'react';
import { Calendar, CheckCircle2, Clock, AlertTriangle, FileText, Scale, ArrowRight, Bell } from 'lucide-react';

export default function Timeline({ hearings = [], caseData = null, notifications = [] }) {
  // Build a unified chronological timeline array
  const events = [];

  // 1. Case Registration Event
  if (caseData) {
    events.push({
      id: 'case-created',
      type: 'registration',
      title: 'Case Formally Registered',
      description: `Case #${caseData.case_number || caseData.case_id} registered under ${
        caseData.type ? caseData.type.toUpperCase() : 'District Court'
      } jurisdiction. Assigned to Judge ${caseData.judge_name || 'Unassigned'}.`,
      date: caseData.created_at || new Date().toISOString(),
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
          ? 'bg-amber-100 text-amber-800 border-amber-300'
          : 'bg-blue-100 text-blue-800 border-blue-300',
        icon: isRescheduled ? AlertTriangle : Calendar,
        iconBg: isRescheduled ? 'bg-amber-500 text-white' : 'bg-blue-600 text-white',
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
        badgeColor: 'bg-slate-100 text-slate-700 border-slate-300',
        icon: Bell,
        iconBg: 'bg-slate-700 text-white',
      });
    });
  }

  // Sort events by date chronologically (oldest first or newest first)
  // Let's sort oldest first for chronological journey (or newest first with clear dates)
  events.sort((a, b) => new Date(a.date) - new Date(b.date));

  if (events.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
        <Calendar className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h4 className="text-lg font-semibold text-slate-700">No Timeline Events Recorded</h4>
        <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
          Chronological court event history will update as hearings are scheduled and notices are issued.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Scale className="w-5 h-5 text-amber-600" />
          <h3 className="text-lg font-bold text-slate-800">Chronological Case Timeline</h3>
        </div>
        <span className="text-xs bg-slate-100 text-slate-600 font-medium px-2.5 py-1 rounded-full border border-slate-200">
          {events.length} Events Recorded
        </span>
      </div>

      {/* Vertical Timeline */}
      <div className="relative pl-6 sm:pl-8 border-l-2 border-slate-200 space-y-6 ml-3 my-4">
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
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition">
                <div className="flex items-start justify-between gap-3 mb-1.5">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    {event.title}
                  </h4>
                  <span
                    className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${event.badgeColor}`}
                  >
                    {event.badgeText}
                  </span>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed mb-2">
                  {event.description}
                </p>

                {/* Hearing specific detail box */}
                {event.hearingDate && (
                  <div className="mt-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <Calendar className="w-4 h-4 text-amber-600" />
                    <span>Scheduled Hearing Date:</span>
                    <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-mono">
                      {event.hearingDate}
                    </span>
                    {event.reason && (
                      <span className="text-slate-500 font-normal ml-auto italic">
                        Reason: {event.reason}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(event.date).toLocaleDateString('en-US', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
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
