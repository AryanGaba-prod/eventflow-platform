# EventFlow — Event Management & Registration Platform

EventFlow is a full-stack web application where organizations can sign up, create and customize events with a no-code landing page builder, design dynamic registration forms, manage free ticket categories with seat limits, publish shareable public event links, and track/export participant registrations from a dedicated dashboard.

- **Live Frontend (Vercel):** [https://eventflow-platform-red.vercel.app](https://eventflow-platform-red.vercel.app)
- **Live Backend API (Render):** [https://eventflow-platform-8mmz.onrender.com](https://eventflow-platform-8mmz.onrender.com)
- **Demo Video (5-Min Walkthrough):** [Watch on YouTube](https://youtu.be/q2iDMmkrRPk?si=okaHSeDj3wtV21hC) *(Unlisted)*


> **Note on Cold Starts:** The backend is hosted on Render's free tier, which spins down after 15 minutes of inactivity. The first API request after an idle period may take ~45–60 seconds to wake up.

---

## Tech Stack & Architectural Choices

| Layer | Technology | Why It Was Chosen |
| :--- | :--- | :--- |
| **Frontend** | React (Vite), React Router, Tailwind CSS | Fast SPA development, component reusability for the landing page & form builders, and responsive utility-first styling. |
| **Backend** | Node.js, Express.js | Lightweight REST API with strong middleware support for authentication, file uploads, and server-side access control. |
| **Database** | MongoDB + Mongoose (MongoDB Atlas) | **Document-oriented NoSQL fits this domain naturally:** each event has a flexible, user-defined landing page layout (dynamic sections, FAQs, speakers, sponsors), a custom registration form schema, and participant submissions with arbitrary key-value answers. Storing these nested structures as JSON documents avoids complex EAV joins while still supporting indexed queries and atomic seat-count updates. |
| **Authentication** | JWT (HTTP-only cookies) + bcrypt | Secure password hashing and stateless session management with strict server-side tenant isolation per organization. |
| **File Storage** | Cloudinary + Multer | Persistent cloud storage for organization logos, event banners, participant file uploads, and hosted QR code images (avoids ephemeral local disk loss on cloud hosts like Render). |
| **Email Delivery** | Brevo Transactional HTTP API | Reliable confirmation email delivery with QR ticket attachments over HTTPS (port 443), avoiding free-tier SMTP port blocks. |

---

## Local Setup Instructions

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas connection string (or local MongoDB instance)
- Cloudinary account (for image & file uploads)
- Brevo account (for transactional confirmation emails)

### 1. Clone the Repository
```bash
git clone https://github.com/AryanGaba-prod/eventflow-platform.git
cd eventflow-platform
```

### 2. Backend Setup (`server/`)
```bash
cd server
npm install
```

Create a `server/.env` file using `server/.env.example` as a reference:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_super_secret_jwt_key
CLIENT_URL=http://localhost:5173

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Brevo Transactional Email API
BREVO_API_KEY=your_brevo_api_key
EMAIL_FROM=your_verified_sender_email@gmail.com

# Platform Admin Seed Credentials (optional)
ADMIN_EMAIL=admin@eventflow.app
ADMIN_PASSWORD=your_admin_password
```

Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup (`client/`)
Open a new terminal:
```bash
cd client
npm install
```

Create a `client/.env` file using `client/.env.example` as a reference:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the Vite dev server:
```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## Database Schema & ER Overview

```text
+-----------------------+          +----------------------------------+
|     Organization      | 1      * |              Event               |
+-----------------------+----------+----------------------------------+
| _id (ObjectId)        |          | _id (ObjectId)                   |
| name, email (unique)  |          | organization (Ref: Organization) |
| phone, passwordHash   |          | title, slug (unique), category   |
| logo, description     |          | date, startTime, endTime         |
| isActive (Boolean)    |          | mode (online/offline), venue     |
| createdAt             |          | banner, logo, contactInfo        |
+-----------------------+          | status (draft/published/closed)  |
                                   | maxCapacity, regStart, regEnd    |
                                   | landingPage { theme, sections[] }|
                                   | formFields [ { id, label, type,  |
                                   |   required, options[], ... } ]   |
                                   | ticketCategories [ { _id, name,  |
                                   |   quantity, registeredCount } ]  |
                                   +----------------------------------+
                                                    | 1
                                                    |
                                                    | *
                                   +----------------------------------+
                                   |           Registration           |
                                   +----------------------------------+
                                   | _id (ObjectId)                   |
                                   | registrationId (unique, e.g.     |
                                   |   EVT-2026-XXXXXX)               |
                                   | event (Ref: Event)               |
                                   | ticketCategoryId, ticketName     |
                                   | participantName, email, phone    |
                                   | responses (Map/Object of custom  |
                                   |   form field values & file URLs) |
                                   | qrCodeDataUrl                    |
                                   | createdAt                        |
                                   +----------------------------------+

+-----------------------+
|         Admin         |
+-----------------------+
| _id (ObjectId)        |
| email (unique)        |
| passwordHash          |
| role ('admin')        |
+-----------------------+
```

---

## Test Credentials

### Organization Account
- **Login URL:** `https://eventflow-platform-red.vercel.app/login`
- **Guest / Demo Account:**
  - **Email:** `test@gmail.com` 
  - **Password:** `123456` 
- **Create Your Own Account:** You are welcome to create your own organization account directly on the platform using any email and password of your choice to test the complete onboarding and event management flow.

### Guest / Public Event URL (No Login Required)
- **Sample Live Event:** `https://eventflow-platform-red.vercel.app/event/devsummit-india-2027`

### Platform Admin Account
- For security reasons, the admin credentials have not been included in this public repository. They have been shared privately via email for your review.

---

## Features Completed, Skipped & Known Issues

### Completed (Core Modules 1–9 & 11)
- **Organization Auth & Isolation:** Sign-up (with logo & description), login/logout via HTTP-only JWT cookies, and strict server-side ownership checks so organizations can only view/edit their own events and registrations.
- **Organization Dashboard:** Summary metrics (total events, active events, total registrations), upcoming/past event lists, recent registrations, and quick event creation.
- **Event Creation:** Full event metadata, online/offline mode, banner & logo uploads via Cloudinary.
- **Landing Page Builder:** No-code editor with customizable sections (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact), section add/remove/reorder, color/font customization, and live preview before publishing.
- **Dynamic Registration Form Builder:** Add/remove custom fields, required/optional toggles, all core field types (short text, long text, email, phone, number, dropdown, radio, checkbox, date) + **file upload**, custom options, and client/server validation.
- **Ticket Categories & Capacity:** Multiple free ticket tiers, per-tier and overall capacity tracking, registration start/end dates, live remaining seat display, and automatic cutoff when full or expired.
- **Publishing & Public Link:** Unique slug-based public URLs (`/event/:slug`), publish/unpublish/close controls, and unauthenticated public viewing and registration.
- **Participant Registration:** Saves all dynamic responses, generates unique Registration IDs (`EVT-YYYY-XXXXXX`), displays a confirmation screen, and sends confirmation emails via Brevo.
- **Event Management Dashboard:** Per-event stats, participant search (name/email/phone), filters (ticket category & date), full participant detail view, CSV export, and event edit/cancel/delete actions.
- **UI/UX:** Responsive layout across mobile, tablet, and desktop with loading, empty, and error states.

### Completed (Bonus Features)
- **Platform Admin Panel:** Separate admin authentication to view all organizations, events, and platform-wide registration counts; activate/deactivate organizations; and take down events.
- **Downloadable QR Code Tickets:** Unique QR pass generated per registration, displayed on the confirmation page, downloadable as PNG, and included in the confirmation email.
- **File Upload Field in Form Builder:** Participants can upload documents/images (e.g., Resume / ID Proof) directly during registration, stored securely on Cloudinary.

### Skipped / Not Implemented
- Automated unit/integration test suite (manual end-to-end testing was performed across local and production environments).
- Promotional video embed in event media.

### Known Issues
- **Render Free-Tier Cold Start:** Initial requests after 15 minutes of inactivity experience a ~45–60s delay while the backend container wakes up.
- **Freemail Sender Deliverability:** Because Brevo is configured with a `@gmail.com` sender rather than a custom authenticated domain (DKIM/DMARC), confirmation emails may occasionally land in the recipient's Spam folder.

---

## Assumptions Made
1. **Free Events Only:** No payment gateway or refund logic is included, as all registrations are free.
2. **Duplicate Registration Prevention:** A participant email is restricted from registering multiple times for the same event to prevent duplicate seat consumption.
3. **Cross-Domain Cookies in Production:** Since the frontend (Vercel) and backend (Render) run on different domains, auth cookies are configured with `SameSite=None; Secure=true` and `trust proxy: 1` in production.
4. **Timezone Handling:** Event dates and registration windows are stored in UTC in MongoDB and formatted for display in the user's locale (`en-IN` for confirmation emails).