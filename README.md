# SafeHer — Women Safety & Emergency Response System
> **Tagline:** Your Safety. One Shake Away.  
> **Design System:** Odysseus AI Light Cream (#faf8f5 Warm Cream, #ffffff Pure White, #cb4b39 Terracotta Accent, Space Grotesk & Space Mono typography)

SafeHer is a production-grade, installable Progressive Web Application (PWA) designed to provide rapid personal emergency response, guardian communication, hardware shake gesture detection, and live GPS telemetry.

---

## 🚀 Live Localhost Server

Your local development server is running and ready:

```text
http://127.0.0.1:5173/
```

Open this URL in Google Chrome, Microsoft Edge, Safari, or on your mobile device browser to test the full experience.

---

## 🎨 Odysseus AI Light Cream Design System

SafeHer adheres strictly to the **Odysseus AI Light Cream** aesthetic tokens across all components:

- **Background:** `#faf8f5` (warm cream paper)
- **Cards & Surfaces:** `#ffffff` (pure white, with `1px solid #f3e8e6` delicate blush border & `16px` border radius)
- **Accents:** `#cb4b39` (terracotta)
- **Accent Tints:** `#fcedeb` (pale terracotta for badges and icon containers)
- **Typography:**
  - **Headings & Body:** Google Font `Space Grotesk`
  - **Badges, Coordinates & Telemetry:** Google Font `Space Mono` (`0.12em` letter spacing, uppercase)
- **Primary Buttons:** `#0f172a` (dark charcoal with white text, `12px` border radius)
- **Secondary Buttons:** `#ffffff` with `#e4e4e7` border

---

## ⚡ Core Features

### 1. 🛡️ Emergency SOS & Shake Detection
- **One-Tap Manual SOS:** Prominent beacon trigger in both desktop header/sidebar and mobile viewports.
- **Physical Shake Sensor:** Real-time accelerometer listener using the W3C `DeviceMotionEvent` API with custom sensitivity thresholds (12 to 28 m/s²) and an anti-spam cooldown buffer.
- **5-Second Cancel Countdown:** Reversible buffer with visual countdown, haptic vibration, and acoustic siren beacon before alert dispatch.
- **Safe Test Sandbox Mode:** Toggleable mode that executes simulated workflows without contacting real numbers.
- **Desktop Simulation:** One-click "Simulate Shake" button to test on laptops without motion hardware.

### 2. 👥 Trusted Emergency Guardians
- **Full Contact CRUD:** Add, edit, remove, and manage family, friends, doctors, and national helplines.
- **Primary Guardian:** Direct voice call link (`tel:`) routed to your designated primary guardian.
- **Broadcast Selection:** Easily toggle which contacts receive emergency broadcasts.
- **JSON Backup & Restore:** Export encrypted offline backup files and import them onto any device.

### 3. 📍 Live Location & OpenStreetMap
- **Real-Time Coordinates:** High-accuracy GPS telemetry with precision radius (`~12m`) and last-updated timestamp.
- **Leaflet & OpenStreetMap:** Embedded interactive map featuring terracotta marker pin and live accuracy circle.
- **Google Maps Integration:** Direct one-click shareable Google Maps links (`https://www.google.com/maps?q=lat,lng`).
- **Continuous Watch Mode:** Dynamic location tracking as you move.

### 4. 🚨 SOS Alert Workflow & Dispatch Hub
- **Payload Formatting:** Real-time message interpolation with coordinates and incident notes.
- **Mobile SMS Link Generator:** Automatic generation of standard cross-platform `sms:` links (supporting comma and semicolon multi-recipient standards for iOS & Android).
- **Web Share API:** Native system share sheet with automatic clipboard fallback.
- **Status Auditing:** Distinguishes between prepared payload, client app opened, and server relay confirmation.
- **Optional Cloud Relay:** Ready-to-connect webhook URL field for Twilio / backend SMS dispatch.

### 5. ⏱️ Safety Journey Timer
- **Outing Countdown:** Set an estimated travel time (e.g. 15-minute walk from metro or cab ride).
- **"I Have Arrived Safely" Check-In:** Clears journey timer with single click.
- **Expiration Alarm:** Triggers synthetic Web Audio alarm siren and haptic motor upon reaching 0:00.
- **Browser Lifecycle Guidance:** Transparent notification policy explaining background limitations.

### 6. 📜 Incident Activity Logs
- **Audit Timeline:** Chronologically sorted local log of all test runs and emergency alerts.
- **Metadata Inspection:** Coordinates, accuracy, timestamp, message payload, and delivery channel status.
- **Filter & Export:** Filter by incident type and download JSON audit records.

### 7. ⚙️ Settings & Privacy
- **Zero Cloud Tracking:** Local-first by default. No background telemetry or silent location tracking.
- **Diagnostics:** Real-time hardware check for Geolocation, Accelerometer, Haptics, and Web Audio.
- **Purge All Data:** One-click instant wipe of all local data and contacts.

---

## 🛠️ Tech Stack

- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS + Custom CSS Variables
- **Icons:** Lucide React
- **Motion:** Framer Motion
- **Map:** Leaflet + OpenStreetMap
- **Testing:** Vitest + React Testing Library + JSDOM
- **Backend (Optional):** Supabase (PostgreSQL schema with Row-Level Security in `supabase/migrations/`)
- **PWA:** Web App Manifest + Service Worker shell caching

---

## 📋 Quick Start Commands

```bash
# Install dependencies
npm install

# Start local dev server (http://127.0.0.1:5173/)
npm run dev

# Run automated Vitest test suite
npm test

# Build production bundle
npm run build
```

---

## 🔒 Security & Privacy Notice

SafeHer operates strictly within modern web browser security models:
- Location is only acquired upon explicit user interaction or SOS trigger.
- Outbound SMS and phone calls leverage native OS intent protocols (`sms:` and `tel:`).
- For automated background SMS dispatch without opening native apps, configure the optional Cloud Relay webhook in Settings.
