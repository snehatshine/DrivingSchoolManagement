# FirstGear Drive — 3-Minute Backup Demo Video Script & Checklist

## Recording Setup Checklist

- [ ] Resolution: **1080p, 30fps** (OBS Studio, Windows Game Bar `Win+G`, or phone screen recording)
- [ ] Show both **laptop** and **phone** views (picture-in-picture or separate clips) over Wi-Fi LAN
- [ ] Backend running on `http://0.0.0.0:5000` (`npm run dev` in `firstgear-backend`)
- [ ] Frontend running on `http://0.0.0.0:5173` (`npm run dev -- --host` in `frontend`)
- [ ] Keep transitions brisk — **no pauses longer than 3 seconds** (narrate while pages load)
- [ ] Save recording as **`FirstGear_Drive_Demo_Backup.mp4`**
- [ ] Test playback on a second device before hackathon submission

---

## 3-Minute Script

| Time | Action | Narration |
| :--- | :--- | :--- |
| **0:00–0:15** | Open landing page (`/`) → scroll through feature cards | *"FirstGear Drive — a unified platform for driving schools. From enquiry to licence, everything in one system."* |
| **0:15–0:35** | Click **Start Enrolment** (`/enrolment`) → fill a new learner (e.g. fresh phone number) → submit | *"Enrolment takes 30 seconds. Digital form, document upload, instant course matching. GST bill auto-generated."* |
| **0:35–0:55** | Go to **Learners** (`/learners`) → search learner name → show enrolled badge & modal details | *"Searchable history. Any staff member sees the full picture instantly."* |
| **0:55–1:20** | Go to **Bookings** (`/bookings`) → book lesson → attempt duplicate instructor/vehicle slot → show red conflict banner | *"Smart scheduling prevents double-booking. Try to book the same instructor at the same time — blocked automatically."* |
| **1:20–1:45** | Show vehicle breakdown / Smart Reschedule workflow | *"Car breaks down at 6:15 AM? One click — Smart Reschedule Engine finds new slots for all affected learners."* |
| **1:45–2:10** | Open **Dashboard** (`/dashboard`) → show KPI cards, Income by Course chart, Vehicle Running Costs, Pending Dues | *"Owner sees everything: revenue by course, pass rates, conversion, per-vehicle costs."* |
| **2:10–2:30** | Briefly highlight DriveSense & roadmap | *"Coming next: DriveSense AI — phone sensors give real-time driving feedback. Road sign AR quiz. WhatsApp bot. Parent live tracking."* |
| **2:30–3:00** | Return to Home hero or closing pitch slide | *"FirstGear Drive — from WhatsApp chaos to streamlined operations. Ready for Pune's driving schools today."* |

> **Tip for the enrolment demo:** Seed data already includes **Aarav Patil** with phone `9876543210` (UNIQUE in SQLite). If you want to live-enrol "Aarav Patil", either delete the seeded record first or use a fresh phone number like `9876543299` so you don't hit a `409 Phone number already exists` error on camera.
