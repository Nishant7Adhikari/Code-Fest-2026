const express = require('express');
const router = express.Router();
const db = require('../db');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// Configure upload storage directory for physical case file uploads
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const safeName = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${safeName}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 } // Enforce 5MB max file size
});

/**
 * POST /api/cases
 * Registers a new case with parties, initial hearing, document requirements (with file uploads), and notifications.
 */
router.post('/', upload.any(), (req, res) => {
  try {
    const { case_number, type, judge_name, summary, hearing_date, custom_message } = req.body;
    const skip_notification = req.body.skip_notification === 'true' || req.body.skip_notification === true;
    let parties = req.body.parties || [];
    let documents = req.body.documents || [];

    // Parse stringified JSON fields if received from FormData
    if (typeof parties === 'string') {
      try {
        parties = JSON.parse(parties);
      } catch (e) {
        parties = [];
      }
    }

    if (typeof documents === 'string') {
      try {
        documents = JSON.parse(documents);
      } catch (e) {
        documents = documents.split(',').map(d => d.trim()).filter(Boolean);
      }
    }

    if (!case_number || !type) {
      return res.status(400).json({ error: 'case_number and type are required fields.' });
    }

    const insertCaseStmt = db.prepare(`
      INSERT INTO cases (case_number, type, judge_name, summary)
      VALUES (?, ?, ?, ?)
    `);

    const insertPartyStmt = db.prepare(`
      INSERT INTO parties (case_id, name, role, phone, email)
      VALUES (?, ?, ?, ?, ?)
    `);

    const insertHearingStmt = db.prepare(`
      INSERT INTO hearings (case_id, date, status, reason)
      VALUES (?, ?, ?, ?)
    `);

    const insertDocStmt = db.prepare(`
      INSERT INTO documents (case_id, doc_name, file_path, status)
      VALUES (?, ?, ?, ?)
    `);

    const insertNotifStmt = db.prepare(`
      INSERT INTO notifications (case_id, recipient_phone, message, channel)
      VALUES (?, ?, ?, ?)
    `);

    let newCaseId;

    const createTransaction = db.transaction(() => {
      const caseResult = insertCaseStmt.run(
        case_number,
        type,
        judge_name || null,
        summary || null
      );
      newCaseId = caseResult.lastInsertRowid;

      // 2. Insert parties
      for (const party of parties) {
        insertPartyStmt.run(
          newCaseId,
          party.name,
          party.role || 'plaintiff',
          party.phone || null,
          party.email || null
        );
      }

      // 3. Insert initial hearing
      const hDate = hearing_date || new Date().toISOString().split('T')[0];
      insertHearingStmt.run(newCaseId, hDate, 'scheduled', 'Initial Hearing');

      // 4. Insert documents and match uploaded files
      const uploadedFiles = req.files || [];

      for (let i = 0; i < documents.length; i++) {
        const docItem = documents[i];
        const docName = typeof docItem === 'string' ? docItem : (docItem.doc_name || docItem.name);
        if (!docName) continue;

        // Match uploaded files targeting this requirement index (doc_files_i or doc_files_docName)
        const matchingFiles = uploadedFiles.filter(
          f => f.fieldname === `doc_files_${i}` || f.fieldname === `doc_files_${docName}`
        );

        if (matchingFiles.length > 0) {
          // Join file paths if multiple files uploaded for a single document requirement
          const filePaths = matchingFiles.map(f => `/uploads/${f.filename}`).join(',');
          insertDocStmt.run(newCaseId, docName, filePaths, 'submitted');
        } else {
          const docStatus = typeof docItem === 'object' && docItem.status ? docItem.status : 'missing';
          const defaultPath = typeof docItem === 'object' && docItem.file_path ? docItem.file_path : null;
          insertDocStmt.run(newCaseId, docName, defaultPath, docStatus);
        }
      }

      // 5. Insert welcome notifications (if not skipped)
      if (!skip_notification) {
        const defaultMsg = `Case ${case_number} registered. Initial hearing scheduled for ${hDate}.`;
        const notifMsg = custom_message || defaultMsg;
        if (parties.length > 0) {
          for (const party of parties) {
            if (party.phone) {
              insertNotifStmt.run(newCaseId, party.phone, notifMsg, 'WhatsApp');
            }
          }
        } else {
          insertNotifStmt.run(newCaseId, null, notifMsg, 'in-app');
        }
      }
    });

    createTransaction();

    // 6. Asynchronously dispatch real WhatsApp messages via OpenWA API (if not skipped)
    if (!skip_notification) {
      const partiesToNotify = parties.filter(p => p.phone);
      if (partiesToNotify.length > 0) {
        (async () => {
          const apiKey = process.env.OPENWA_API_KEY;
          const sessionId = process.env.OPENWA_SESSION_ID || 'default';
          const openwaUrl = process.env.OPENWA_URL || 'http://localhost:2785';

          if (!apiKey) {
            console.warn('OPENWA_API_KEY not set. Skipping real WhatsApp dispatch for case filing.');
            return;
          }

          for (const party of partiesToNotify) {
            // Normalize to E.164 without '+': always 977 + 10-digit local number
            let rawPhone = String(party.phone).trim().replace(/[\s\-().]/g, '');
            if (rawPhone.startsWith('+977')) rawPhone = rawPhone.slice(1);   // +977... → 977...
            else if (!rawPhone.startsWith('977')) rawPhone = `977${rawPhone}`; // bare local → 977local
            const waPhone = rawPhone; // e.g. "9779841234567"
            const chatId = `${waPhone}@c.us`;

            const waMessage = custom_message || `🏛️ *Nyaya Sathi — Court Notice*\n\nDear ${party.name},\n\nYour case *${case_number}* has been registered successfully.\n\n📅 *Initial Hearing Date:* ${hearing_date || new Date().toISOString().split('T')[0]}\n\nPlease ensure your presence on the scheduled date.\n\n— District Court Registry`;

            try {
              const waRes = await fetch(`${openwaUrl}/api/sessions/${sessionId}/messages/send-text`, {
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

              if (!waRes.ok) {
                console.error(`Failed to send WhatsApp to ${chatId}: ${waRes.status} ${waRes.statusText}`);
              } else {
                console.log(`Successfully dispatched WhatsApp case-filing notice to ${chatId}`);
              }
            } catch (err) {
              console.error(`Network error dispatching WhatsApp to ${chatId}:`, err.message);
            }
          }
        })();
      }
    }

    return res.status(201).json({
      success: true,
      case_id: newCaseId,
      case_number: case_number
    });

  } catch (error) {
    console.error('Error creating case:', error);
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE' || error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: `Case number '${req.body.case_number}' already exists.` });
    }
    return res.status(500).json({ error: 'Failed to create case', details: error.message });
  }
});

/**
 * GET /api/cases
 * List all cases or search by case_number, party name, or phone.
 */
router.get('/', (req, res) => {
  try {
    const search = req.query.search ? req.query.search.trim() : '';

    let casesQuery = `
      SELECT DISTINCT c.*
      FROM cases c
      LEFT JOIN parties p ON c.case_id = p.case_id
      WHERE c.is_archived = 0
    `;
    const params = [];

    if (search) {
      casesQuery += `
        AND (c.case_number LIKE ?
           OR p.name LIKE ?
           OR p.phone LIKE ?)
      `;
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    casesQuery += ` ORDER BY c.created_at DESC`;

    const cases = db.prepare(casesQuery).all(...params);

    const getPartiesStmt = db.prepare('SELECT party_id, name, role, phone, email FROM parties WHERE case_id = ?');
    const getLatestHearingStmt = db.prepare('SELECT date, status FROM hearings WHERE case_id = ? ORDER BY hearing_id DESC LIMIT 1');
    const countMissingDocsStmt = db.prepare("SELECT COUNT(*) as count FROM documents WHERE case_id = ? AND status = 'missing'");

    const result = cases.map(c => {
      const parties = getPartiesStmt.all(c.case_id);
      const latestHearing = getLatestHearingStmt.get(c.case_id);
      const missingCount = countMissingDocsStmt.get(c.case_id);

      return {
        ...c,
        next_hearing: latestHearing ? latestHearing.date : null,
        hearing_status: latestHearing ? latestHearing.status : null,
        missing_docs_count: missingCount ? missingCount.count : 0,
        parties: parties
      };
    });

    return res.json(result);
  } catch (error) {
    console.error('Error fetching cases:', error);
    return res.status(500).json({ error: 'Failed to fetch cases', details: error.message });
  }
});

/**
 * GET /api/cases/:id
 * Retrieve full details, history, parties, documents, and notifications by numeric case_id or string case_number.
 */
router.get('/:id', (req, res) => {
  try {
    const param = req.params.id;
    const isNumeric = /^\d+$/.test(param);

    let caseRecord;
    if (isNumeric) {
      caseRecord = db.prepare('SELECT * FROM cases WHERE case_id = ?').get(parseInt(param, 10));
    } else {
      caseRecord = db.prepare('SELECT * FROM cases WHERE case_number = ?').get(param);
    }

    if (!caseRecord) {
      return res.status(404).json({ error: `Case not found with ID/Number '${param}'` });
    }

    const caseId = caseRecord.case_id;

    const parties = db.prepare('SELECT * FROM parties WHERE case_id = ? ORDER BY party_id ASC').all(caseId);
    const hearings = db.prepare('SELECT * FROM hearings WHERE case_id = ? ORDER BY hearing_id ASC').all(caseId);
    const documents = db.prepare('SELECT * FROM documents WHERE case_id = ? ORDER BY doc_id ASC').all(caseId);
    const notifications = db.prepare('SELECT * FROM notifications WHERE case_id = ? ORDER BY sent_at DESC').all(caseId);
    const audit_logs = db.prepare('SELECT * FROM audit_logs WHERE case_id = ? ORDER BY timestamp DESC').all(caseId);

    return res.json({
      case: caseRecord,
      parties: parties,
      hearings: hearings,
      documents: documents,
      notifications: notifications,
      audit_logs: audit_logs
    });
  } catch (error) {
    console.error('Error fetching case detail:', error);
    return res.status(500).json({ error: 'Failed to fetch case detail', details: error.message });
  }
});

/**
 * PATCH /api/cases/:id
 * Update case details (judge, summary, status) and maintain an audit log.
 */
router.patch('/:id', (req, res) => {
  try {
    const caseId = req.params.id;
    const { judge_name, summary, status } = req.body;

    const caseRecord = db.prepare('SELECT * FROM cases WHERE case_id = ?').get(caseId);
    if (!caseRecord) {
      return res.status(404).json({ error: `Case with ID ${caseId} not found.` });
    }

    const previousState = JSON.stringify({
      judge_name: caseRecord.judge_name,
      summary: caseRecord.summary,
      status: caseRecord.status
    });

    const newState = JSON.stringify({
      judge_name: judge_name !== undefined ? judge_name : caseRecord.judge_name,
      summary: summary !== undefined ? summary : caseRecord.summary,
      status: status !== undefined ? status : caseRecord.status
    });

    const updateTransaction = db.transaction(() => {
      db.prepare(`
        UPDATE cases
        SET judge_name = COALESCE(?, judge_name),
            summary = COALESCE(?, summary),
            status = COALESCE(?, status)
        WHERE case_id = ?
      `).run(judge_name, summary, status, caseId);

      db.prepare(`
        INSERT INTO audit_logs (case_id, action, previous_state, new_state)
        VALUES (?, ?, ?, ?)
      `).run(caseId, 'UPDATE_CASE_DETAILS', previousState, newState);
    });

    updateTransaction();

    return res.json({ success: true, case_id: parseInt(caseId, 10) });
  } catch (error) {
    console.error('Error updating case details:', error);
    return res.status(500).json({ error: 'Failed to update case details', details: error.message });
  }
});

/**
 * DELETE /api/cases/:id
 * Soft delete a case (archive) and maintain an audit log.
 */
router.delete('/:id', (req, res) => {
  try {
    const caseId = req.params.id;

    const caseRecord = db.prepare('SELECT * FROM cases WHERE case_id = ?').get(caseId);
    if (!caseRecord) {
      return res.status(404).json({ error: `Case with ID ${caseId} not found.` });
    }

    const previousState = JSON.stringify({ is_archived: caseRecord.is_archived });
    const newState = JSON.stringify({ is_archived: 1 });

    const archiveTransaction = db.transaction(() => {
      db.prepare('UPDATE cases SET is_archived = 1 WHERE case_id = ?').run(caseId);

      db.prepare(`
        INSERT INTO audit_logs (case_id, action, previous_state, new_state)
        VALUES (?, ?, ?, ?)
      `).run(caseId, 'ARCHIVE_CASE', previousState, newState);
    });

    archiveTransaction();

    return res.json({ success: true, case_id: parseInt(caseId, 10), archived: true });
  } catch (error) {
    console.error('Error archiving case:', error);
    return res.status(500).json({ error: 'Failed to archive case', details: error.message });
  }
});

/**
 * PATCH /api/cases/:id/documents/:docId
 * Update a document's status ('submitted' | 'required' | 'missing')
 */
router.patch('/:id/documents/:docId', (req, res) => {
  try {
    const { docId } = req.params;
    const { status } = req.body;

    const validStatuses = ['submitted', 'required', 'missing'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const docRecord = db.prepare('SELECT * FROM documents WHERE doc_id = ?').get(docId);
    if (!docRecord) {
      return res.status(404).json({ error: `Document with ID ${docId} not found.` });
    }

    db.prepare('UPDATE documents SET status = ? WHERE doc_id = ?').run(status, docId);

    return res.json({
      success: true,
      doc_id: parseInt(docId, 10),
      status: status
    });
  } catch (error) {
    console.error('Error updating document status:', error);
    return res.status(500).json({ error: 'Failed to update document status', details: error.message });
  }
});

/**
 * PATCH /api/cases/:id/reject
 * Rejects a case with a specified reason and dispatches WhatsApp notification if not skipped.
 */
router.patch('/:id/reject', (req, res) => {
  try {
    const { id } = req.params;
    const { rejection_reason, skip_notification = false, custom_message = null } = req.body;

    if (!rejection_reason) {
      return res.status(400).json({ error: 'rejection_reason is required.' });
    }

    const isNumeric = /^\d+$/.test(id);
    const caseRecord = isNumeric
      ? db.prepare('SELECT * FROM cases WHERE case_id = ?').get(parseInt(id, 10))
      : db.prepare('SELECT * FROM cases WHERE case_number = ?').get(id);

    if (!caseRecord) {
      return res.status(404).json({ error: `Case not found with ID/Number '${id}'` });
    }

    const caseId = caseRecord.case_id;

    // Update case status to 'rejected'
    db.prepare(`
      UPDATE cases
      SET status = 'rejected'
      WHERE case_id = ?
    `).run(caseId);

    const parties = db.prepare('SELECT party_id, name, role, phone FROM parties WHERE case_id = ?').all(caseId);

    // Insert notification record if not skipped
    if (!skip_notification) {
      const defaultNotif = `Case ${caseRecord.case_number} rejected. Reason: ${rejection_reason}`;
      const notifMsg = custom_message || defaultNotif;
      const insertNotifStmt = db.prepare(`
        INSERT INTO notifications (case_id, recipient_phone, message, channel)
        VALUES (?, ?, ?, 'WhatsApp')
      `);

      for (const party of parties) {
        if (party.phone) {
          insertNotifStmt.run(caseId, party.phone, notifMsg);
        }
      }

      // Async OpenWA WhatsApp dispatch
      const partiesToNotify = parties.filter(p => p.phone);
      if (partiesToNotify.length > 0) {
        (async () => {
          const apiKey = process.env.OPENWA_API_KEY;
          const sessionId = process.env.OPENWA_SESSION_ID || 'default';
          const openwaUrl = process.env.OPENWA_URL || 'http://localhost:2785';

          if (!apiKey) {
            console.warn('OPENWA_API_KEY not set. Skipping real WhatsApp dispatch for case rejection.');
            return;
          }

          for (const party of partiesToNotify) {
            const phone = party.phone;
            const waPhone = phone.startsWith('977') ? phone : `977${phone}`;
            const chatId = `${waPhone}@c.us`;

            const waMessage = custom_message || `🏛️ *Nyaya Sathi — Case Filing Update*\n\nDear ${party.name},\n\nYour case *${caseRecord.case_number}* has been *REJECTED* by the District Court Registry.\n\n❌ *Reason for Rejection:* ${rejection_reason}\n\nPlease visit the court registry or re-submit with the necessary corrections.\n\n— District Court Registry`;

            try {
              const waRes = await fetch(`${openwaUrl}/api/sessions/${sessionId}/messages/send-text`, {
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
              if (!waRes.ok) {
                console.error(`Failed to send WhatsApp rejection to ${chatId}: ${waRes.status}`);
              } else {
                console.log(`Successfully dispatched WhatsApp rejection notice to ${chatId}`);
              }
            } catch (err) {
              console.error(`Network error dispatching WhatsApp rejection to ${chatId}:`, err.message);
            }
          }
        })();
      }
    }

    return res.json({
      success: true,
      case_id: caseId,
      case_number: caseRecord.case_number,
      status: 'rejected',
      rejection_reason: rejection_reason,
      notification_sent: !skip_notification
    });

  } catch (error) {
    console.error('Error rejecting case:', error);
    return res.status(500).json({ error: 'Failed to reject case', details: error.message });
  }
});

module.exports = router;
