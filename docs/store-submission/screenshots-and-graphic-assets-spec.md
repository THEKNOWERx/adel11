# Store Screenshots & Visual Asset Specifications: MED-RESCUE

**Document ID**: `STORE-ASSETS-SPEC-003`  
**Version**: 1.0.0  
**Target Stores**: Apple App Store & Google Play Store  
**Compliance Mandate**: Strictly Synthetic Mock Data — Zero Real Patient Data or Real Civil IDs

---

## 1. Asset Dimensions & Format Standards

```
+-----------------------------------------------------------------------------------+
| STORE ASSET SPECIFICATIONS                                                        |
+-----------------------------------------------------------------------------------+
| ASSET TYPE                 | PLATFORM         | REQUIRED DIMENSIONS  | FORMAT     |
+----------------------------+------------------+----------------------+------------+
| App Icon                   | iOS App Store    | 1024 x 1024 px       | PNG (No α) |
| App Icon                   | Google Play      | 1024 x 1024 px       | PNG (32-bit)|
| Feature Graphic            | Google Play      | 1024 x 500 px        | PNG / JPEG |
| iPhone 6.7" Display        | iOS App Store    | 1290 x 2796 px       | PNG        |
| iPhone 6.5" Display        | iOS App Store    | 1242 x 2688 px       | PNG        |
| Android Phone              | Google Play      | 1080 x 2400 px       | PNG        |
| Android Tablet (10-inch)   | Google Play      | 1600 x 2560 px       | PNG        |
+-----------------------------------------------------------------------------------+
```

---

## 2. MED-RESCUE Citizen Application Screenshot Storyboard

All screenshots feature high-fidelity framed device mockups with localized Arabic (Primary) and English (Secondary) caption banners.

```mermaid
journey
    title Citizen App Store Visual Journey
    section Slide 1
      Verified ER Directory : 5: Citizen
    section Slide 2
      Specialized Triage Filters : 4: Citizen
    section Slide 3
      24/7 On-Call Pharmacies : 5: Citizen
    section Slide 4
      Offline First-Aid Guide : 5: Citizen
    section Slide 5
      Instant 911 Direct Dial : 5: Citizen
```

### Slide 1: Verified Emergency Hospital Directory

- **Device Frame**: iPhone 15 Pro Max (Deep Navy bezel)
- **Top Arabic Banner**: "دليل أقسام الطوارئ المعتمد في الأردن"
- **Top English Subtitle**: "Verified Emergency Departments in Jordan"
- **Mockup Screen Content**:
  - Map view showing Greater Amman area with hospital pins.
  - Bottom sheet displaying:
    - _Facility_: Al-Bashir Hospital Complex (Amman)
    - _Distance_: 2.4 km • Travel Time: 7 mins
    - _Status_: Open 24/7 • Emergency Desk Line: `+962 6 477 9900`
    - _Action Buttons_: "Direct Call ER" and "Navigate to Ambulance Bay"
- **Synthetic Data Verification**: Public government hospital data only; zero personal health records.

---

### Slide 2: Critical Care & Specialized Triage Filters

- **Top Arabic Banner**: "تصفية المستشفيات حسب القدرات التخصصية الحرجة"
- **Top English Subtitle**: "Filter by Specialized Trauma & Pediatric Capabilities"
- **Mockup Screen Content**:
  - Selected category chips: `[Catheterization Lab]`, `[Pediatric ICU]`, `[Burn Center]`.
  - Highlighted result: Jordan University Hospital (`Catheterization Lab Active 24/7`).
  - Safety disclaimer at bottom: _"Always dial 911 in life-threatening conditions."_

---

### Slide 3: 24/7 On-Call (_Munawib_) Pharmacies

- **Top Arabic Banner**: "الصيدليات المناوبة ليلاً وفي العطلات الرسمية"
- **Top English Subtitle**: "24/7 On-Call Pharmacies Across Jordan"
- **Mockup Screen Content**:
  - List of 3 verified on-call pharmacies in Zahran and Abdali districts.
  - Green badge: `صيدلية مناوبة معتمدة (Munawib Verified)`.
  - Display of operating hours (18:00 - 08:00 next day) and verified phone numbers.

---

### Slide 4: Offline Ministry of Health First-Aid Library

- **Top Arabic Banner**: "دليل الإسعافات الأولية المعتمد يعمل دون إنترنت"
- **Top English Subtitle**: "Certified Offline First-Aid & CPR Guidance"
- **Mockup Screen Content**:
  - Guide step: "Severe Hemorrhage / Direct Pressure Technique".
  - Clean, vector-style anatomical illustration of applying pressure.
  - Big orange indicator: `يعمل بدون إنترنت (Offline Ready)`.
  - Source seal: _"Approved by Ministry of Health Emergency Directorate"_.

---

### Slide 5: Single-Tap 911 Direct Emergency Link

- **Top Arabic Banner**: "اتصال فوري ومباشر بالدفاع المدني 911"
- **Top English Subtitle**: "Direct Single-Action Call to Jordan 911"
- **Mockup Screen Content**:
  - Emergency SOS screen with prominent red call card: "Call Civil Defense (911)".
  - Immediate display of user's current GPS address: _"Zahran Street, 4th Circle, Amman"_.
  - Helper note: _"Read your current address to the 911 dispatcher."_

---

## 3. MED-RESCUE Responder Application Screenshot Storyboard

### Slide 1: Authorized Duty Session Check-In

- **Top Arabic Banner**: "إدارة نوبات العمل الميداني للكوادر المعتمدة"
- **Top English Subtitle**: "Duty Session Management for Certified Personnel"
- **Mockup Screen Content**:
  - Duty switch: `[🟢 ON DUTY - SIMULATION EXERCISE]`.
  - Session card: "Drill Shift: 14:00 - 18:00 • Staging: Abdali Hub".
  - Clear transparency note: _"GPS is tracked strictly during active drill shifts."_

---

### Slide 2: Real-time Proximity Incident Alert

- **Top Arabic Banner**: "استقبال فوري لبلاغات التمارين الميدانية القريبة"
- **Top English Subtitle**: "Instant Field Drill Alert Reception"
- **Mockup Screen Content**:
  - Alert notification modal:
    - _Title_: `[⚠️ PILOT DRILL #SIM-204]`
    - _Type_: Simulated Fall Injury & Hemorrhage
    - _Location_: Amman Plaza Outdoor Pedestrian Zone (850m away)
    - _Actions_: `[Accept Assignment]` or `[Decline]`

---

### Slide 3: Incident Lifecycle Progression

- **Top Arabic Banner**: "متابعة مراحل الاستجابة الميدانية بنقرة واحدة"
- **Top English Subtitle**: "One-Tap Incident Status Progression"
- **Mockup Screen Content**:
  - Step stepper: `Assigned` $\longrightarrow$ `En Route` $\longrightarrow$ `On Scene` $\longrightarrow$ `Resolved`.
  - Live telematic link: `Connected to Central Dispatch (WebSocket Active)`.
  - Simulated casualty notes: `[SIMULATED - Adult Mannequin #4]`.

---

### Slide 4: Clinical Field Triage Reference

- **Top Arabic Banner**: "بروتوكولات الفرز الميداني المعتمدة سريرياً"
- **Top English Subtitle**: "MoH Certified Field Triage Protocols"
- **Mockup Screen Content**:
  - Standard triage categories: Immediate (Red), Delayed (Yellow), Minor (Green).
  - Rapid neurological scale assessment guide (FAST Stroke evaluation).

---

### Slide 5: Biometric Security & Screen Privacy Shield

- **Top Arabic Banner**: "حماية بيومترية متقدمة وتشفير لكافة البيانات"
- **Top English Subtitle**: "Biometric App Locking & Screen Privacy Shield"
- **Mockup Screen Content**:
  - Biometric lock interface: _"Face ID required to access field response records"_.
  - Privacy badge: _"Compliant with Jordan PDPL Law No. 24 of 2023"_.

---

## 4. Google Play Feature Graphic Design Specifications (1024 x 500 px)

- **Background**: Smooth gradient transition from Deep Navy (`#0A2540`) to Midnight Teal (`#004D40`).
- **Left Composition**: Large high-resolution rendering of the MED-RESCUE Medical Cross Emblem in vibrant emerald and white.
- **Center / Right Typography**:
  - _Headline (Arabic)_: **المسعف الأردني: طوارئ وإسعاف**
  - _Subheadline (English)_: **MED-RESCUE: Jordan Emergency Directory & First Aid**
  - _Badges_: "Ministry of Health Partner" & "Offline First-Aid" & "Direct 911 Dialing".
- **Safety Restraint**: No stock photos of bleeding victims, traumatic injuries, or armed personnel.
