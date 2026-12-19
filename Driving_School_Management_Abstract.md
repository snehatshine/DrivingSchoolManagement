# FirstGear Drive — Driving School Management System

**Hackathon Abstract & Project Proposal**

---

## 1. Executive Summary

FirstGear Drive is a unified web platform that digitises a driving school's operations — from learner enrolment to licence test day and billing. It replaces WhatsApp chats, whiteboard timetables, and paper files with a single system that handles scheduling, progress tracking, licence management, vehicle operations, and finance. Built for FirstGear Driving School in Pune (120 learners/month, 12 cars, 6 scooters, 10 instructors, four course types).

**Key innovation:** DriveSense — an AI driving companion using smartphone sensors (accelerometer, gyroscope, GPS) to give real-time feedback on braking, acceleration, steering, and speed during live lessons, auto-generating an objective Driving Score for the instructor's progress log.

---

## 2. Problem Statement

| Area | Pain Point |
|------|-----------|
| Enquiries | Calls, walk-ins, WhatsApp messages get forgotten |
| Timetabling | Whiteboard updated by phone every morning; double-bookings |
| Progress | Instructor memory; lost when instructor changes |
| Licence dates | Paper folders; missed RTO dates and 30-day waiting rule |
| Vehicles | No tracking of service, insurance, fuel, or fines |
| Finance | Scattered payments across cash/card/UPI; no clear income view |

---

## 3. Solution Modules

1. **Learner Enrolment & CRM** — Capture leads from any channel, collect documents once, digital enrolment signed on phone, searchable learner history.
2. **Smart Lesson Scheduling** — Book/reschedule lessons online; conflict detection (no double-booking instructor or vehicle); day-before reminders; course countdown.
3. **Progress Tracking** — Instructors log after each lesson; parents view progress; mobile practice tests for learner's licence.
4. **DriveSense — AI Driving Companion** — Live sensor-based feedback (harsh braking, sudden acceleration, sharp steering, speeding); voice alerts; auto Driving Score (0–100) with skill breakdown.
5. **Smart Reschedule Engine** — Automatically finds alternative slots when an instructor is absent or a vehicle breaks down; sends reschedule confirmations with zero conflicts.
6. **Licence Lifecycle** — Track learner's licence dates, RTO test bookings, 30-day waiting rule, re-tests after failure, expiry alerts.
7. **Vehicle & Operations** — Service/insurance/fuel/fine records per vehicle; breakdown alerts; fine traced to the driver at the wheel.
8. **Billing & Owner Dashboard** — GST bills (school vs government fee split), cash/card/UPI payments, instructor payouts by hours, real-time income and pass-rate reports.

---

## 4. Demo-Ready Scenes

| Problem Scene | Feature Demoed |
|--------------|---------------|
| First call & trial lesson | Lead capture, digital enrolment |
| 7 AM rush (sick instructor, car in garage) | Smart scheduler + Smart Reschedule Engine |
| Lesson 12: hill start, instructor on leave | DriveSense live feedback + Driving Score |
| Learner's licence to RTO test | Licence tracking, 30-day rule, test-day car |
| "Car 7 won't start!" | Breakdown alert, vehicle reassignment, fine tracing |
| Owner's month-end review | GST bills, income dashboard, conversion/pass reports |

---

## 5. Technical Stack

- **Frontend:** React, Tailwind CSS (responsive for phones and desktops)
- **Backend:** Node.js (Express) or Python (FastAPI)
- **Database:** PostgreSQL
- **Integrations:** WhatsApp/SMS reminders, Razorpay/UPI payments, GST invoices, browser sensor APIs (DeviceMotion/Geolocation) for DriveSense
- **Deployment:** Vercel/Netlify frontend, Render/Railway backend, managed PostgreSQL

---

## 6. Data Model (Key Entities)

Learner, Instructor, Vehicle, Course, Booking, Licence Record, Payment, Progress Log, DriveSense Score.

---

## 7. Implementation Roadmap

**Phase 1 (MVP — Hackathon):** Learner enrolment, smart scheduling with conflict detection, progress logging, DriveSense AI companion, Smart Reschedule Engine, basic owner dashboard.

**Phase 2:** Licence lifecycle tracking, vehicle breakdown management, GST billing and online payments, instructor payouts.

**Phase 3:** Multi-school support, RTO portal integration, predictive analytics.

---

## 8. Why This Wins

- Solves a real, relatable problem faced by driving schools in every city.
- Live demo narrative: one learner's journey from first call to licence in under 3 minutes.
- Memorable innovation: DriveSense uses everyday phone sensors for AI-powered driving coaching — nothing like it on demo day.
- Immediately deployable; FirstGear and similar schools can use it tomorrow.
- Revenue potential: SaaS subscription plus transaction fees on payments.

---

## 9. Team & Contact

| Role | Name | Responsibility |
|------|------|----------------|
| Team Lead | | Product, pitch, presentation |
| Frontend Developer | | UI/UX, responsive dashboard |
| Backend Developer | | API, scheduling logic, database |
| Designer / Documentation | | Wireframes, abstract, demo video |

**Institution:** \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_  
**City/State:** \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_  
**Contact:** \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

---

*Abstract based on the Driving School Management System problem statement (FirstGear Driving School, Pune).*
