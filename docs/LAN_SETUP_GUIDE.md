# FirstGear Drive — Local Network Setup & End-to-End QA Guide

## 1. LAN Configuration

### Find Your Laptop's Wi-Fi IPv4 Address
- **Windows:**
  ```powershell
  ipconfig
  ```
  Look for **IPv4 Address** under your Wi-Fi adapter (e.g., `192.168.1.100` or `172.16.191.11`).
- **macOS / Linux:**
  ```bash
  ifconfig | grep "inet " | grep -v 127.0.0.1
  ```

### How API Base URL Resolution Works
`frontend/src/services/api.js` is wired to the real Express + SQLite backend with zero mock functions:
- If `VITE_API_BASE` is set in `frontend/.env` (see `frontend/.env.example`), it uses that URL.
- Otherwise, it automatically uses `http://${window.location.hostname}:5000/api`.
  - Laptop at `http://localhost:5173` → `http://localhost:5000/api`
  - Phone at `http://<LAN_IP>:5173` → `http://<LAN_IP>:5000/api`

### Start Both Servers
```powershell
# Terminal 1 — Backend
cd firstgear-backend
npm install
npm run dev
# Expected: "FirstGear Drive API running on http://0.0.0.0:5000"
# Note: On Node 24/26 without VS C++ Build Tools, db.js auto-falls back to built-in node:sqlite.

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev -- --host
# Expected: Network URL http://<LAN_IP>:5173/
```

### Verify From Phone (Same Wi-Fi)
- Frontend: `http://<LAN_IP>:5173`
- Backend Health: `http://<LAN_IP>:5000/api/health`
- Learners API: `http://<LAN_IP>:5000/api/learners`

---

## 2. Windows Firewall (Run PowerShell as Administrator)

```powershell
New-NetFirewallRule -DisplayName "FirstGear Frontend" -Direction Inbound -LocalPort 5173 -Protocol TCP -Action Allow
New-NetFirewallRule -DisplayName "FirstGear Backend" -Direction Inbound -LocalPort 5000 -Protocol TCP -Action Allow
```

### Troubleshooting Checklist

| Issue | Fix |
| :--- | :--- |
| Phone shows "Cannot connect" | Confirm both devices are on the same Wi-Fi (not a guest/isolated network) and Windows Firewall rules are enabled. |
| Frontend loads, API calls fail | Check backend is running on `0.0.0.0:5000` and phone can open `http://<LAN_IP>:5000/api/health`. |
| CORS errors | Backend uses `cors({ origin: true, credentials: true })` — confirm no proxy is rewriting origin. |
| Vite shows `use --host to expose` | Start with `npm run dev -- --host` (also configured in `frontend/vite.config.js`). |
| Port already in use | `npx kill-port 5173` or `npx kill-port 5000`. |

---

## 3. End-to-End QA Checklist

Test on **both** laptop browser and phone browser over LAN IP.

### 3.1 Learner Enrolment Flow (`/enrolment`)
- [ ] Open `http://<LAN_IP>:5173/enrolment`
- [ ] Fill Name, fresh 10-digit Indian phone, Email, Age, Address
- [ ] Select Vehicle: Two-Wheeler → Course: Two-Wheeler (₹3,500)
- [ ] Check "Already has Learner's Licence" → fill licence details
- [ ] Check "Home Pick-up" and "Woman Instructor"
- [ ] Attach dummy files (ID proof, address proof, photo)
- [ ] Submit → Toast shows enrolled confirmation
- [ ] Appears in `/learners` with status `enrolled`
- [ ] Payment record appears in `/dashboard` → **Pending Dues** (18% GST calculated)

### 3.2 Booking & Conflict Flow (`/bookings`)
- [ ] Open `/bookings` → click **Book Lesson**
- [ ] Select learner, instructor, vehicle, course, lesson #, date, time `07:00`
- [ ] Submit → Toast: "Lesson booked successfully" & appears on calendar
- [ ] Conflict Test: same instructor + same vehicle + overlapping time → HTTP 409 error shown
- [ ] Conflict Test: same instructor + different vehicle + overlapping time → HTTP 409 error shown
- [ ] Conflict Test: different instructor + same vehicle + overlapping time → HTTP 409 error shown

### 3.3 Cancel & Reschedule Flow (`/bookings`)
- [ ] Click an active booking → **Reschedule** → move to free slot → updates cleanly
- [ ] Click an active booking → **Cancel** → confirm → status changes to `cancelled`
- [ ] Check Network tab response includes `cancelled_within_hours` and `counts_as_paid` (< 3 hrs = `true`)

### 3.4 Learners List (`/learners`)
- [ ] Search by name `"Priya"` → filters correctly
- [ ] Filter by status `"enrolled"` → shows only enrolled learners
- [ ] Pagination controls work when > 10 learners exist
- [ ] Click eye icon → detail modal opens with full learner record
- [ ] Click delete icon → confirms → removes learner from list and SQLite DB

### 3.5 Owner Dashboard (`/dashboard`)
- [ ] Stat cards populate from SQLite: Enrolled Learners, Total Revenue, Pass Rate, Conversion Rate
- [ ] Income by Course chart & summary list populate
- [ ] Vehicle Running Costs list populates
- [ ] Pending Dues list reflects newly enrolled learners
- [ ] Quick Action links navigate to `/enrolment`, `/bookings`, `/learners`

### 3.6 Mobile Responsiveness
- [ ] Navbar hamburger menu toggles cleanly on phone
- [ ] Enrolment form stacks single-column on mobile
- [ ] Calendar & Learners tables remain usable on narrow screens
- [ ] Modals fit viewport and close on backdrop tap
