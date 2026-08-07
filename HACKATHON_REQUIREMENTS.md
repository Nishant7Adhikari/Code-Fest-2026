# Nyaya Sathi — Hackathon Requirements & Task Allocation

This document outlines the pending features, UI/UX improvements, and workflow corrections required to polish the product for the hackathon pitch. The workload has been divided among the 4 team members (Anup, Aryan, Nishant, and Pahichan).

---

## 👨‍💻 Task Allocation

### 1. Admin Portal: Full CRUD & Audit Logging
**Assignee:** Anup (or Team Member 1)
**Description:** The current dashboard only allows case creation and viewing. It needs full management capabilities while maintaining a strict legal audit trail.
**Requirements:**
- **Full Case Editing:** Allow admins to update case details (change judge, update summary, fix party names).
- **Audit Logs Table:** Create a new database table `audit_logs` (id, case_id, admin_id, action, previous_state, new_state, timestamp).
- **Log UI:** Add an "Audit History" tab in the Case Details drawer showing a timeline of who changed what and when.
- **Status Management:** Allow admins to manually change case statuses (e.g., Active, Closed, Appealed).
- **Soft Deletes:** Implement case archiving/soft-deletes rather than permanently dropping rows from the database.

### 2. Document Upload System & Form Validation
**Assignee:** Aryan (or Team Member 2)
**Description:** The registration form currently lacks physical file uploading and has weak validation, which is a critical flaw for a court management system.
**Requirements:**
- **Dynamic File Dropzones:** Based on the comma-separated `required_documents`, render a distinct upload zone for *each* document type.
- **Multi-file Support:** Allow multiple files per requirement (e.g., front and back photos for a Citizenship Certificate).
- **Format Support:** Accept `.pdf`, `.docx`, `.jpeg`, `.jpg`, and `.png`.
- **Robust Validation:**
  - Enforce file size limits (e.g., max 5MB per file).
  - Ensure all required fields (type, judge, dates) are filled before submission.
  - Validate phone number formats (10 digits starting with 9).
- **Backend Integration:** Update the backend `POST /api/cases` endpoint to handle `multipart/form-data` with multiple files using `multer`, saving file paths to the `documents` table.

### 3. Messaging Modals & Case Rejection Workflow
**Assignee:** Pahichan (or Team Member 3)
**Description:** Automated WhatsApp messaging is great, but court clerks need final review authority before messages are dispatched to citizens.
**Requirements:**
- **Message Confirmation Modal:** Before any WhatsApp message is fired (during initial filing or rescheduling), pop up a modal containing the drafted message.
- **Editable Drafts:** Allow the admin to edit the text inside the modal. Provide "Send WhatsApp" and "Skip Notification" buttons.
- **Case Rejection Workflow:**
  - Add a "Reject Case" button in the dashboard (used when uploaded documents are invalid or forged).
  - Create a modal prompting the admin to input the *Reason for Rejection*.
  - Trigger a specific WhatsApp notification to the plaintiff informing them of the rejection and the required corrections.

### 4. Theme & UI/UX Polish (The "Wow" Factor)
**Assignee:** Nishant (or Team Member 4)
**Description:** Hackathons are heavily judged on user experience and visual polish. The current UI needs to be elevated to a premium, modern standard.
**Requirements:**
- **Premium Theming:** Implement a cohesive color palette. Move away from generic Tailwind colors to a curated aesthetic (e.g., deep navy blues for authority, gold accents, glassmorphism for overlays).
- **Dark Mode Support:** Implement a seamless dark mode toggle.
- **Micro-interactions:** Add hover effects, smooth page transitions, and toast notifications (replace generic alerts).
- **Progressive Registration:** Break the long case registration form into a step-by-step wizard (Step 1: AI Parse -> Step 2: Party Details -> Step 3: Document Uploads -> Step 4: Notification Review).
- **Skeleton Loaders:** Replace spinning loaders with modern skeleton loading states for tables and dashboards.

---

## 🚀 Missing Features to Implement for Maximum Hackathon Points

If you want to secure a winning spot, the following workflows are highly recommended to implement alongside the core requirements:

> [!TIP]
> **Dashboard Analytics (Data Visualization)**
> Add a top-level dashboard view with interactive charts (using `Recharts` or `Chart.js`). Show:
> - Donut chart of Civil vs. Criminal cases.
> - Bar chart of cases registered per month.
> - Metric for "Average time to initial hearing".
> Judges and government officials love data dashboards.

> [!IMPORTANT]
> **Localization (English / Nepali Toggle)**
> Since this is a system for Nepali District Courts, adding a simple i18n toggle that translates the UI labels between English and Nepali (Devanagari) will massively impress the judges by showing local context awareness.

> [!NOTE]
> **Document Watermarking / Security**
> For extra points, implement a backend script that automatically adds a "Nyaya Sathi Verified" watermark to any PDF or image uploaded during the case registration process.
