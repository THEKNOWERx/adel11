# MED-RESCUE — Experience Architecture & Screen Blueprints

**Status**: Official Specification  
**Experiences Designed**:

1. Citizen Mobile Experience
2. Responder Mobile Experience
3. Internal Operations Dashboard (Admin / Dispatcher)

---

## 1. Citizen Mobile Experience

The Citizen app is engineered around **panic reduction, zero navigation friction, and instant emergency dispatch**.

```mermaid
graph TD
  A["Home Dashboard"] --> B["Emergency SOS (1-Tap / 3s Hold)"]
  A --> C["Medical Map (Hospitals & Pharmacies)"]
  A --> D["First Aid Offline Guides"]
  A --> E["Profile & Medical ID"]
  B --> B1["Rapid Triage Selector (Optional 5s)"]
  B1 --> B2["Live Assistance & Dispatch Tracker"]
  B2 --> B3["Handover to Civil Defense (CDD 911)"]
```

### 1.1 Screen 1: Home Dashboard (`/home`)

- **Top Bar**: Platform header with Jordan Civil Defense emergency hotline shortcut (`📞 911`) and bilingual language switcher (`العربية` / `EN`).
- **Hero Emergency Card**:
  - Prominent, central **88px SOS Button** pulsating gently with label: _"طلب نجدة طارئة"_ / _"Request Emergency Help"_.
  - Secondary helper text: _"اضغط واستمر للطلب الفوري"_ / _"Press and hold for immediate dispatch"_.
- **Quick Assistance Carousel**:
  - _"ألم بالصدر واشتباه جلطة"_ (Chest Pain / Cardiac)
  - _"صعوبة شديدة في التنفس"_ (Severe Choking / Asthma)
  - _"نزيف حاد أو حادث سير"_ (Trauma / Heavy Bleeding)
  - _"حروق أو تسمم"_ (Burns / Poisoning)
- **Nearest Emergency Department Widget**:
  - Shows closest accredited hospital with 24/7 ER (e.g., _"مستشفى الأمير حمزة - على بعد 2.4 كم"_), estimated drive time, and direct phone link.
- **Offline First Aid Quick Card**:
  - Single-tap access to step-by-step CPR and choking rescue guides.

### 1.2 Screen 2: Emergency SOS Flow (`/emergency`)

- **Activation Step**:
  - Triggered via Home SOS button or dedicated hardware volume-key shortcut.
  - Generates unique client UUID idempotency key to prevent duplicate dispatch tickets.
- **Grace Cancellation Drawer**:
  - $5\text{-second}$ visual countdown ring allowing immediate cancellation if tapped by error.
  - Large red _"إلغاء الطلب (لم أقصد)"_ / _"Cancel Request (False Alarm)"_ button.
- **Micro-Triage Selector**:
  - 3 large cards: (1) Conscious, (2) Breathing normally, (3) Severe bleeding.
  - Can be skipped by user; system defaults to standard emergency severity ESI-2 if unanswered.
- **Live Dispatch Tracker**:
  - Real-time map displaying current location landmark in Arabic, responder assignment status (_"تم تعيين مسعف قريب - كابتن أحمد"_ / _"Nearby responder assigned"_), and estimated arrival time.
  - Persistent _"اتصال مباشر بـ 911"_ floating button.

### 1.3 Screen 3: Medical Map (`/map`)

- **Map View**: Interactive PostGIS-backed map centered on Jordan coordinates.
- **Filter Pills**:
  - `[ الكل | All ]`, `[ طوارئ 24/7 | 24/7 ER ]`, `[ صيدلية مناوبة | On-Call Pharmacy ]`, `[ مركز سموم | Poison Center ]`.
- **Facility Bottom Sheet**:
  - Drags up on pin selection showing facility name, emergency phone, trauma center availability, and Google Maps / Apple Maps deep link.

### 1.4 Screen 4: First Aid Library (`/first-aid`)

- **Offline Guarantee**: All vector illustrations and clinical instructions are bundled locally in the mobile binary.
- **Interactive CPR Guide**:
  - Visual beating heart animation at 110 BPM.
  - Audio metronome clicker to guide compression cadence.
  - High-contrast, large-font Arabic instructions (_"اضغط بعمق 5 سم في منتصف الصدر"_).

### 1.5 Screen 5: Profile & Optional Medical ID (`/profile`)

- **Strict Privacy Disclaimer**: Clear PDPL notice that medical data is optional and stored in AES-256 encrypted form.
- **Fields**: Blood type, emergency contact phone, known allergies, chronic conditions.
- **Emergency Access**: Medical ID lock-screen summary accessible by responders without phone unlocking.

---

## 2. Responder Mobile Experience

The Responder app is tailored for **certified paramedics, physicians, and accredited emergency volunteers**. It prioritizes clinical efficiency, duty state management, and clear navigation.

```mermaid
graph TD
  R1["Responder Dashboard"] --> R2["On-Duty Toggle"]
  R1 --> R3["Assigned Incident Alert (Sound + Haptics)"]
  R3 --> R4["Incident Clinical Overview & Landmark"]
  R4 --> R5["En-Route Navigation & ETA"]
  R5 --> R6["On-Scene Care & Handover to 911"]
  R6 --> R7["Activity History & Response Logs"]
```

### 2.1 Screen 1: Clinical Dashboard (`/responder/dashboard`)

- **On-Duty Availability Switch**:
  - Prominent Medical Teal toggle: _"جاهز للاستجابة الميدانية"_ / _"On-Duty & Ready"_.
  - When active, background geolocation sends encrypted telemetry within operating radius ($500\text{ m}$ to $25\text{ km}$).
- **Active Proximity Radar**:
  - Shows active emergency requests within operating governorate (Amman, Zarqa, Irbid, etc.).
- **Quick Readiness Metrics**:
  - Today's dispatches, average response time, current battery and GPS accuracy indicator.

### 2.2 Screen 2: Assigned Incidents Queue (`/responder/incidents`)

- **Incident Dispatch Notification**:
  - High-priority clinical tone with distinct haptic pattern.
  - $30\text{-second}$ accept window before automatically rerouting to the next nearest responder.
- **Incident List Card**:
  - Color-coded triage badge (`ESI-1`, `ESI-2`).
  - Distance in meters and estimated walking/driving duration.
  - Chief medical complaint.

### 2.3 Screen 3: Incident Details & Clinical Triage (`/responder/incidents/[id]`)

- **Landmark Address Description**:
  - Jordanian vernacular address descriptions (e.g., _"عمان، شارع مكة، بعد إشارة الحرمين بـ 200 متر، بجانب صيدلية الروابي"_).
- **Patient Vital Notes**:
  - Caller-reported symptoms, conscious status, age bracket.
- **One-Tap Actions**:
  - `[ انطلاق إلى الموقع | En Route ]`
  - `[ وصول إلى الموقع | On Scene ]`
  - `[ تسليم لكادر الدفاع المدني | Handover to CDD 911 ]`
  - `[ تسجيل ملاحظة سريرية | Add Clinical Note ]`

### 2.4 Screen 4: Real-time Navigation View (`/responder/navigation`)

- Turn-by-turn routing with traffic avoidance.
- Hospital diversion overlay: indicates if destination hospital ER is in `CRITICAL_DIVERT` status and suggests nearest alternative.

### 2.5 Screen 5: Activity History (`/responder/history`)

- Historical log of completed dispatches, clinical certificates, Jordan Medical Association Syndicate ID verification status.

---

## 3. Internal Operations Dashboard (Admin & Dispatcher)

The Web Operations Dashboard provides **comprehensive situational awareness, cross-organization fleet coordination, and governance**.

```mermaid
graph LR
  Adm["Operations Dashboard"] --> Inc["Incident Dispatch Console"]
  Adm --> Resp["Responder Fleet & Credentialing"]
  Adm --> Fac["Healthcare Facilities Directory"]
  Adm --> Rep["Reports & Response Analytics"]
  Adm --> Aud["Immutable Audit Logs"]
```

### 3.1 Screen 1: Operations Command Center (`/admin/dashboard`)

- **Interactive Jordan Map Canvas**:
  - Real-time heatmaps across 12 governorates: Amman, Zarqa, Irbid, Aqaba, Mafraq, Jerash, Ajloun, Balqa, Madaba, Karak, Tafilah, Ma'an.
  - Active incidents tagged by ESI triage level; active on-duty responders represented by moving status pins.
- **System Telemetry KPIs**:
  - Active Dispatches, Median Response Time (minutes), Available Responders, Hospital ER Capacity.

### 3.2 Screen 2: Incident Management Console (`/admin/incidents`)

- Tabular and kanban view of all incidents across lifecycle states:
  - `SUBMITTED` -> `TRIAGED` -> `SEARCHING_RESPONDERS` -> `RESPONDER_ASSIGNED` -> `ON_SCENE` -> `HANDOVER_TO_CDD` -> `RESOLVED`.
- Manual dispatcher override: assign specific accredited responder or link directly to Jordan Civil Defense ticket number (`cdd_reference_number`).

### 3.3 Screen 3: Responder Management & Accreditation (`/admin/responders`)

- Credential verification queue: review uploaded medical licenses, BLS/ACLS certificates, and syndicate memberships.
- Duty status inspector and suspension controls.

### 3.4 Screen 4: Facilities & 24/7 Pharmacy Directory (`/admin/facilities`)

- Facility operating status toggle (`NORMAL`, `HIGH_DEMAND`, `CRITICAL_DIVERT`, `CLOSED_TEMPORARY`).
- Shift schedule manager for 24/7 on-call community pharmacies.

### 3.5 Screen 5: Analytics & Performance Reports (`/admin/reports`)

- Response time compliance graphs, dispatch density by governorate, peak emergency hours analysis.

### 3.6 Screen 6: Immutable Audit Logs (`/admin/audit`)

- Searchable append-only audit trail showing timestamp, actor ID, role, action, correlation ID, and state changes (JSON diff).
