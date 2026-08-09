import React from 'react';
import { Bell, MessageSquare, Phone, Clock, AlertCircle } from 'lucide-react';

export default function NotificationFeed({ notifications = [], recipientPhone = '' }) {
  if (!notifications || notifications.length === 0) {
    return (
      <div className="bg-legal-50 dark:bg-legal-900 border border-legal-200 dark:border-legal-700 rounded-xl p-8 text-center">
        <Bell className="w-12 h-12 text-legal-400 mx-auto mb-3" />
        <h4 className="text-lg font-semibold text-legal-700 dark:text-legal-200">No Notifications Sent Yet</h4>
        <p className="text-sm text-legal-500 dark:text-legal-400 max-w-md mx-auto mt-1">
          Automated SMS and in-app status notifications regarding hearing dates or document requests will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-legal-200 dark:border-legal-700">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-gold-600" />
          <h3 className="text-lg font-bold text-legal-800 dark:text-legal-100">Notification Feed</h3>
        </div>
        <span className="text-xs bg-legal-100 text-legal-600 dark:text-legal-300 font-medium px-2.5 py-1 rounded-full border border-legal-200 dark:border-legal-700">
          {notifications.length} {notifications.length === 1 ? 'Message' : 'Messages'}
        </span>
      </div>

      <div className="space-y-3">
        {notifications.map((notif, idx) => {
          const channel = (notif.channel || 'in-app').toLowerCase();
          const isSms = channel.includes('sms');
          
          return (
            <div
              key={notif.notif_id || idx}
              className="bg-white dark:bg-legal-800 border border-legal-200 dark:border-legal-700 rounded-xl p-4 shadow-sm hover:border-legal-300 transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg mt-0.5 ${isSms ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                    {isSms ? <MessageSquare className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-semibold uppercase px-2 py-0.5 rounded-full ${
                        isSms 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {notif.channel || 'In-App'}
                      </span>
                      {notif.recipient_phone && (
                        <span className="text-xs text-legal-500 dark:text-legal-400 flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {notif.recipient_phone}
                        </span>
                      )}
                    </div>
                    
                    <p className="text-legal-800 dark:text-legal-100 text-sm font-medium leading-relaxed">
                      {notif.message}
                    </p>
                  </div>
                </div>

                {notif.sent_at && (
                  <span className="text-xs text-legal-400 flex items-center gap-1 whitespace-nowrap">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(notif.sent_at).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
