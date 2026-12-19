# FirstGear Drive — Driving School Management System

**Hackathon Abstract & Project Proposal**

---

## 1. Problem Statement

FirstGear Driving School in Pune trains about 120 new learners every month with 12 dual-control cars, 6 scooters, and 10 instructors. It offers four courses: Two-Wheeler (₹3,500), Car Learner (₹7,500), Car + Licence (₹10,500), and Refresher (₹700/lesson). Today the school runs on WhatsApp chats, a whiteboard timetable, paper files, and instructor memory. This causes forgotten enquiries, double-booked lessons, lost learner progress, missed licence dates, untracked vehicle costs, and scattered revenue.

---

## 2. Problems and Solutions

| # | Problem from Problem Statement | Solution |
|---|-------------------------------|----------|
| 1 | Learner enquiries on calls, walk-ins, and WhatsApp get forgotten | Learner Enrolment & CRM — capture every lead, collect ID/address proof and photos once, digital enrolment form signed on the learner's phone, searchable history for any staff member |
| 2 | Lesson timetable on a whiteboard, changed by phone every morning | Smart Lesson Scheduling — book, reschedule, or cancel lessons online; automatic conflict detection (no two lessons with same instructor or car at the same time); day-before reminders; course lesson countdown |
| 3 | Instructor has sick leave or car is at garage during the 7 AM rush | Smart Reschedule Engine — automatically finds alternative slots for affected learners based on availability, instructor shifts, and vehicle availability; sends reschedule confirmations with zero conflicts |
| 4 | Learner progress kept in instructor's head; lost when instructor changes | Progress Tracking — instructors log skills practised and performance after every lesson on their phone; any instructor or parent can view progress at a glance |
| 5 | Learner's licence and RTO test dates written on paper files; easily missed | Licence Lifecycle Management — track learner's licence issue and expiry dates, mandatory 30-day wait before RTO driving test, RTO test bookings, re-tests after failure, alerts before any licence lapses |
| 6 | Learner joins without licence; theory classes and simulator sessions part of Car Learner course | Study Material & Daily Quizzes — road sign pictures and meanings, daily short quizzes, score tracker, ready-for-test indicator; track theory classes and simulator sessions per course |
| 7 | Some learners want home pick-up; some ask for a woman instructor | Learner profile preferences — store home pick-up, woman instructor preference, age verification (e.g., learner just turned 18), vehicle type (scooter or car) |
| 8 | No driving practice feedback; clutch, braking, hill start judged subjectively | DriveSense — AI driving companion using phone sensors (accelerometer, gyroscope, GPS); live voice feedback (e.g., "Easy on the clutch!"); auto Driving Score (0–100) with skill breakdown |
| 9 | Traffic fine arrives but nobody knows who was driving the car | Automatic Fine Attribution — link the fine to the booking schedule and flag the learner driving that car at that time |
| 10 | Vehicle service, insurance, fuel, and fines tracked nowhere | Vehicle & Operations — centralised records for papers, service due dates, insurance expiry, fuel costs, breakdown log; instant breakdown alert to the right person; move lessons to another vehicle and inform learners |
| 11 | Parents paying for the course have no visibility into lessons | Live Lesson Tracking for Parents — real-time car location on a map during the lesson; push notification after the lesson with score and instructor notes |
| 12 | Road sign and traffic rules test for learner's licence has no practice tool | Road Sign AR Quiz — point phone camera at a road sign; app identifies it, explains the rule, and quizzes the learner |
| 13 | Fees: half on joining, rest before test; cash/card/UPI; GST bills needed; government licence fees separate from school fees | Billing & Payments — GST-compliant bills, school vs government fee split, track half-payment and balance due, accept cash/card/UPI, instructor payouts by hours taught |
| 14 | Owner wants monthly, weekly, daily reports: income per course, cost per car, first-attempt pass rate, enquiry-to-learner conversion; share numbers when needed | Owner Dashboard — real-time reports on income per course, cost per vehicle, pass rates, conversion rate; export/share reports |
| 15 | After passing, learner should be asked for a review and offered the next course | Post-Test Follow-Up — review request after passing, offer next course or refresher lessons |

---

## 3. Main Innovations

- **DriveSense:** Smartphone sensors give live driving feedback and an objective Driving Score — no extra hardware needed.
- **Smart Reschedule Engine:** Automatically reshuffles lessons when an instructor is absent or a vehicle breaks down.
- **WhatsApp Concierge Bot:** Handles enquiries over WhatsApp, suggests courses, and sends enrolment forms without manual typing.
- **Road Sign AR Quiz:** Camera-based road sign identification and explanation for learner's licence test prep.
- **Live Parent Tracking:** Map view of the car during a lesson with post-lesson summary sent to parents.

---

## 4. Technology Stack

- **Frontend:** React with Tailwind CSS — responsive dashboard for phones and desktops (`frontend/`)
- **Backend:** Node.js (Express 5) — REST API for scheduling, conflict detection, payments, and reports (`firstgear-backend/`)
- **Database:** SQLite (`better-sqlite3` with built-in `node:sqlite` fallback for Node 24/26) for the local MVP; PostgreSQL-ready schema for cloud scale
- **Integrations:** WhatsApp/SMS API for reminders, Razorpay/UPI for payments, email for GST invoices, browser sensor APIs (DeviceMotion/Geolocation) for DriveSense
- **Deployment:** Local-first LAN server today; Vercel/Netlify + Render/Railway + managed PostgreSQL for SaaS

---

## 5. Implementation Roadmap

**Phase 1:** Learner enrolment, smart scheduling with conflict detection, progress logging, DriveSense AI companion, Smart Reschedule Engine, basic owner dashboard.

**Phase 2:** Licence lifecycle tracking, vehicle breakdown management, GST billing and online payments, instructor payouts, WhatsApp bot, parent live tracking.

**Phase 3:** Multi-school support, RTO portal integration, predictive analytics, AR quiz for road signs.

---

## 6. Why This Wins

- Solves a real, relatable problem faced by driving schools in every city.
- Live demo narrative: one learner's journey from first call to licence in under 3 minutes.
- Memorable innovations: DriveSense sensor coaching and Smart Reschedule Engine are not common in other hackathon projects.
- Immediately deployable; driving schools can start using it tomorrow.
- Revenue potential: SaaS subscription plus transaction fees on payments.

---

## 7. Quick Start (Local Network / LAN)

```powershell
# Terminal 1 — Backend (http://0.0.0.0:5000)
cd firstgear-backend
npm install
npm run init-db   # optional: auto-runs on first server start
npm run dev

# Terminal 2 — Frontend (http://0.0.0.0:5173)
cd frontend
npm install
npm run dev -- --host
```

`frontend/src/services/api.js` connects directly to the real backend at `http://<window.location.hostname>:5000/api` (or `VITE_API_BASE` if set in `frontend/.env`; see `frontend/.env.example`).

Find your laptop's Wi-Fi IPv4 address via `ipconfig` (Windows) and open on phones on the same Wi-Fi:
- **App:** `http://<LAN_IP>:5173`
- **API Health:** `http://<LAN_IP>:5000/api/health`

### Integration & Demo Documentation

- [Local Network Setup & QA Guide](docs/LAN_SETUP_GUIDE.md)
- [3-Minute Backup Demo Video Script](docs/DEMO_SCRIPT.md)
- [5-Slide Pitch Deck (Markdown)](docs/PITCH_DECK.md) · [Printable HTML Deck](docs/pitch_deck.html)

---

*Abstract based on the Driving School Management System problem statement (FirstGear Driving School, Pune). Team: Joseph · Sneha · Austin · Gayathri.*
