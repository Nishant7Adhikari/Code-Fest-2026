const express = require('express');
const db = require('../db');

const router = express.Router();

/**
 * POST /api/hearings/reschedule
 * Updates previous hearing status, inserts new hearing, and dispatches notifications
 */
router.post('/hearings/reschedule', (req, res) => {
  const { case_id, new_date, reason, skip_notification = false, custom_message = null } = req.body;

  if (!case_id || !new_date || !reason) {
    return res.status(400).json({ error: 'Missing required parameters: case_id, new_date, or reason' });
  }

  try {
    // 1. Get case details
    const caseRow = db.prepare('SELECT case_id, case_number FROM cases WHERE case_id = ?').get(case_id);
    if (!caseRow) {
      return res.status(404).json({ error: `Case with id ${case_id} not found` });
    }

    // 2. Perform reschedule transaction
    let notificationCount = 0;
    let partiesToNotify = [];

    const rescheduleTransaction = db.transaction(() => {
      // Update old scheduled hearing status to 'rescheduled'
      db.prepare(`
        UPDATE hearings
        SET status = 'rescheduled'
        WHERE case_id = ? AND status = 'scheduled'
      `).run(case_id);

      // Insert new scheduled hearing
      db.prepare(`
        INSERT INTO hearings (case_id, date, status, reason)
        VALUES (?, ?, 'scheduled', ?)
      `).run(case_id, new_date, reason);

      // Fetch linked parties for notification dispatch
      partiesToNotify = db.prepare('SELECT party_id, name, phone, role FROM parties WHERE case_id = ?').all(case_id);

      if (!skip_notification) {
        const notifStmt = db.prepare(`
          INSERT INTO notifications (case_id, recipient_phone, message, channel)
          VALUES (?, ?, ?, 'WhatsApp')
        `);

        for (const party of partiesToNotify) {
          const phone = party.phone || '9841234567';
          const defaultMsg = `Hearing for case ${caseRow.case_number} rescheduled to ${new_date}. Reason: ${reason}`;
          const message = custom_message || defaultMsg;
          notifStmt.run(case_id, phone, message);
          notificationCount++;
        }
      }
    });

    rescheduleTransaction();

    // 3. Asynchronously dispatch real WhatsApp messages via OpenWA API (if not skipped)
    if (!skip_notification) {
      (async () => {
        const apiKey = process.env.OPENWA_API_KEY;
        const sessionId = process.env.OPENWA_SESSION_ID || 'default';
        const openwaUrl = process.env.OPENWA_URL || 'http://localhost:2785';

        if (!apiKey) {
          console.warn('OPENWA_API_KEY not set. Skipping real WhatsApp dispatch.');
          return;
        }

        for (const party of partiesToNotify) {
          const phone = party.phone || '9841234567';
          const waPhone = phone.startsWith('977') ? phone : `977${phone}`;
          const chatId = `${waPhone}@c.us`;
          
          const defaultWaMsg = `🏛️ *Nyaya Sathi — Court Notice*\n\nDear ${party.name},\n\nThe hearing for Case *${caseRow.case_number}* has been rescheduled.\n\n📅 *New Date:* ${new_date}\n📋 *Reason:* ${reason}\n\nPlease ensure your presence on the new date.\n\n— District Court Registry`;
          const waMessage = custom_message || defaultWaMsg;

          try {
            const res = await fetch(`${openwaUrl}/api/sessions/${sessionId}/messages/send-text`, {
              method: 'POST',
              headers: {
                'X-API-Key': apiKey,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                chatId: chatId,
                text: waMessage
              })
            });
            
            if (!res.ok) {
              console.error(`Failed to send WhatsApp to ${chatId}: ${res.status} ${res.statusText}`);
            } else {
              console.log(`Successfully dispatched WhatsApp notice to ${chatId}`);
            }
          } catch (err) {
            console.error(`Network error dispatching WhatsApp to ${chatId}:`, err.message);
          }
        }
      })();
    }

    return res.json({
      success: true,
      case_id,
      case_number: caseRow.case_number,
      new_date,
      reason,
      notifications_sent: notificationCount
    });
  } catch (error) {
    console.error('Error rescheduling hearing:', error);
    return res.status(500).json({ error: 'Internal server error while rescheduling hearing' });
  }
});

/**
 * GET /api/notifications
 * Optional query parameter: ?phone=
 */
router.get('/notifications', (req, res) => {
  const { phone } = req.query;

  try {
    let notifications;
    if (phone) {
      notifications = db.prepare(`
        SELECT n.*, c.case_number
        FROM notifications n
        JOIN cases c ON n.case_id = c.case_id
        WHERE n.recipient_phone = ?
        ORDER BY n.sent_at DESC
      `).all(phone);
    } else {
      notifications = db.prepare(`
        SELECT n.*, c.case_number
        FROM notifications n
        JOIN cases c ON n.case_id = c.case_id
        ORDER BY n.sent_at DESC
      `).all();
    }

    return res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return res.status(500).json({ error: 'Internal server error fetching notifications' });
  }
});


module.exports = router;
