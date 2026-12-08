# MED-RESCUE Jordan: UAT Test Scenarios & Scripts

**Structured Field Test Scenarios Across All Five Stakeholder Personas**

> **Environment**: Staging Pilot Cluster (`is_simulated = True`)  
> **Simulation Policy**: All emergency incidents are simulated test fixtures. Zero live emergency communications.  
> **Privacy Invariant**: No real patient health records or personal identification numbers are used during testing.

---

## Part 1: Citizen Mobile Application Scenarios (المواطنون)

```mermaid
journey
    title Citizen Emergency Journey: From Distress to Resolution
    section Emergency Access
      Spot Emergency: 5: Citizen
      Tap SOS Shortcut: 5: Citizen
      Instant 911 Dial: 5: Citizen
    section Reporting & Guidance
      Submit Location: 4: Citizen
      Select Category: 4: Citizen
      Open CPR Protocol: 5: Citizen
    section Reassurance & Limits
      View Simulated Queue: 4: Citizen
      Understand Limitations: 5: Citizen
```

### Scenario CIT-01: Rapid Emergency 911 Direct Calling (الاتصال المباشر برقم الطوارئ 911)

- **Target Persona**: Elderly citizen or stressed bystander encountering an unconscious individual in Amman.
- **Context**: High stress, zero patience for navigation or account creation.
- **Pre-conditions**: Citizen has installed MED-RESCUE, opened app for the first time, not logged in.
- **Task Steps**:
  1. Open the MED-RESCUE mobile application on smartphone.
  2. Locate the primary emergency action without logging in or entering a phone number.
  3. Tap the red emergency 911 call button.
  4. Verify the native phone dialer opens with `911` pre-populated.
- **Success Criteria**:
  - Time-to-Call: $\le 3.0\text{ seconds}$ from application launch.
  - Zero registration or login prompts required prior to emergency dialing.
  - Button meets touch target requirement ($\ge 88\text{px}$ diameter, Alert Red `#DC2626`).
  - Screen reader announces: `"اتصال فوري برقم الطوارئ 911 - زر كبير"` / `"Call 911 Emergency Immediately - Large Button"`.

---

### Scenario CIT-02: Submitting an In-App Incident with Live GPS Accuracy (إرسال بلاغ طوارئ مع تحديد الموقع بدقة)

- **Target Persona**: Citizen witnessing a severe road traffic incident near University of Jordan (Queen Rania Street).
- **Context**: Urgent, but user wants to provide exact location to aid response coordinates.
- **Pre-conditions**: Device GPS enabled, user granted location permission.
- **Task Steps**:
  1. From Home screen, tap **"إبلاغ عن حالة طوارئ" (Report Emergency Incident)**.
  2. Observe automatic GPS capture; verify coordinate accuracy indicator (e.g., "الدقة: 8 أمتار").
  3. Select category **"حادث سير / تصادم" (Road Traffic Accident)**.
  4. Type minimal optional description: `"تصادم مركبتين قرب إشارة الجامعة"` (or leave blank).
  5. Tap **"إرسال البلاغ التجريبي" (Submit Simulated Incident)**.
- **Success Criteria**:
  - Time-to-Submit: $\le 20.0\text{ seconds}$.
  - System captures coordinates within Jordan bounding box without manual map entry.
  - Confirmation screen explicitly displays: `"تم استلام البلاغ في بيئة المحاكاة التجريبية - رقم البلاغ: INC-XXXX"` with disclaimer that this is a simulated pilot.
  - No confusing technical errors or unnecessary medical questions asked.

---

### Scenario CIT-03: Finding Nearest 24/7 Hospital with Emergency Room (البحث عن أقرب مستشفى طوارئ)

- **Target Persona**: Mother seeking nearest emergency department with pediatric and burn capability in Irbid.
- **Context**: Urgent medical need, needs immediate driving directions and contact phone.
- **Pre-conditions**: User located in Irbid; network connectivity active.
- **Task Steps**:
  1. Open **"الخريطة الطبية والمنشآت" (Medical Map & Facilities)**.
  2. Toggle filter **"طوارئ 24/7" (24/7 Emergency Room)**.
  3. Observe list and map pins sorted by driving distance in kilometers.
  4. Select the top facility card (e.g., King Abdullah University Hospital or Princess Basma Hospital).
  5. Review emergency room operational status, available phone numbers, and tap **"الاتصال بالطوارئ"**.
- **Success Criteria**:
  - Top facility clearly displays `طوارئ 24/7` badge in affirmative teal `#0D9488`.
  - Distance displayed accurately in kilometers with estimated transit time.
  - Address description provided in clear Jordanian Arabic (e.g., "شارع اليرموك - مقابل البوابة الشمالية").
  - Map markers distinguish open emergency hospitals from non-emergency clinics.

---

### Scenario CIT-04: Offline CPR & Choking Guidance in Arabic/English (الإسعافات الأولية بدون إنترنت)

- **Target Persona**: University student at home assisting a choking family member while mobile data is disconnected.
- **Context**: High adrenaline, smartphone in airplane mode (zero internet).
- **Pre-conditions**: Application cached on phone; airplane mode enabled.
- **Task Steps**:
  1. Open MED-RESCUE with mobile data and Wi-Fi disabled.
  2. Tap **"دليل الإسعافات الأولية" (First-Aid Protocols)**.
  3. Select **"الغصة والانسداد التنفسي" (Choking - Adult & Child)**.
  4. Switch language toggle from Arabic to English, then back to Arabic.
  5. Follow step-by-step illustrations (Heimlich maneuver / back blows).
- **Success Criteria**:
  - Zero loading spinners or network failure modals appear.
  - Content renders instantaneously ($< 100\text{ ms}$).
  - Arabic typography uses high-legibility `IBM Plex Sans Arabic` with clear numbered steps.
  - Emergency disclaimer clearly visible at top: `"اتصل برقم 911 فوراً قبل بدء المناورة إذا كان المصاب فاقداً للوعي"`.

---

### Scenario CIT-05: Incident Cancellation Workflow (إلغاء البلاغ عند زوال الخطر)

- **Target Persona**: Citizen who submitted a simulated incident by accident or situation resolved before dispatch.
- **Context**: Needs to cancel safely without causing administrative confusion.
- **Pre-conditions**: Incident in `SUBMITTED` or `PENDING_REVIEW` state.
- **Task Steps**:
  1. Open active incident status card from Home screen.
  2. Tap **"إلغاء البلاغ" (Cancel Incident)**.
  3. Select reason from localized drop-down: `"تم التعامل مع الحالة / زال الخطر"` (Situation resolved).
  4. Confirm cancellation.
- **Success Criteria**:
  - Cancellation dialog warns clearly: `"هل أنت متأكد من رغبتك في إلغاء البلاغ؟"`.
  - State transitions immediately to `CANCELLED` and locks further updates.
  - Audit log records citizen cancellation reason without error.

---

## Part 2: Certified Responder Scenarios (المسعفون الميدانيون)

```mermaid
sequenceDiagram
    participant R as Certified Responder
    participant App as Responder App
    participant Hub as Central Engine
    participant D as Dispatcher

    R->>App: Clock-in Duty Shift (PDPL Consent)
    App->>Hub: Start Duty Session & Stream GPS
    Hub-->>App: Duty Active (Green Badge)
    D->>Hub: Assign ESI-1 Incident
    Hub->>App: High-Priority Push Alert
    App->>R: Play Critical Sound & Show Address
    R->>App: Accept Dispatch
    App->>Hub: Update Status -> ACCEPTED
    R->>App: Progress -> EN_ROUTE -> ARRIVED
    App->>Hub: Telemetry Stream (every 5-10s)
    R->>App: Handover to Hospital -> COMPLETED
    App->>Hub: Finalize Case & Clock Off-Duty
    App->>R: Telemetry Cut-off Verified
```

### Scenario RESP-01: Verification & Duty Shift Activation with Consent (تسجيل الدخول وبدء الوردية الميدانية)

- **Target Persona**: Certified paramedic affiliated with Jordan Red Crescent Amman Branch.
- **Context**: Starting a scheduled 8-hour field response shift.
- **Pre-conditions**: Paramedic account verified; Syndicate license `JMA-XXXXXX` active.
- **Task Steps**:
  1. Open MED-RESCUE Responder application.
  2. Authenticate with registered mobile phone and OTP.
  3. On Availability screen, tap **"بدء الوردية الميدانية" (Start Active Duty)**.
  4. Read the mandatory statutory tracking consent modal under Jordan PDPL Law No. 24 of 2023.
  5. Check **"أوافق صراحة على مشاركة موقعي الجغرافي أثناء ساعات الوردية الرسمية فقط"**.
  6. Confirm activation.
- **Success Criteria**:
  - App displays prominent persistent green status banner: `"الوردية نشطة - تتبع الموقع مفعّل للمهمات الطارئة فقط"`.
  - Backend verifies organization membership and clinical Syndicate status.
  - GPS stream starts transmitting coordinates within Jordan borders.

---

### Scenario RESP-02: Incident Dispatch Notification & Acceptance (استلام إشعار التعيين وقبول المهمة)

- **Target Persona**: Paramedic on duty in ambulance vehicle stationed near 7th Circle Amman.
- **Context**: High-urgency alert arrives while vehicle is moving.
- **Pre-conditions**: Responder is `ON_DUTY`; incident assigned by central dispatch.
- **Task Steps**:
  1. Receive high-priority push notification and in-app sound: `"مهمة طوارئ جديدة - حالة قلبية حرجة (ESI-1)"`.
  2. Tap notification to open Incident Details screen.
  3. Review non-sensitive incident summary: Category, governorate landmark, distance ($2.3\text{ km}$), time since reported.
  4. Tap large affirmative button: **"قبول المهمة والتحرك" (Accept Dispatch)**.
- **Success Criteria**:
  - Zero sensitive patient personal medical history shown in notification banner.
  - Single-tap acceptance transitions incident to `ACCEPTED` with immediate UI confirmation.
  - Version concurrency lock prevents conflicting assignments.

---

### Scenario RESP-03: Real-Time Lifecycle Progression (تحديثات مراحل الاستجابة الميدانية)

- **Target Persona**: Responder navigating and treating patient on scene.
- **Context**: Field paramedic must update dispatch with one hand while managing clinical equipment.
- **Pre-conditions**: Incident in `ACCEPTED` state.
- **Task Steps**:
  1. Tap **"في الطريق إلى الموقع" (En Route)** $\to$ Status becomes `EN_ROUTE`.
  2. Upon arrival at Abdoun Circle, tap **"وصلنا الموقع" (Arrived on Scene)** $\to$ Status becomes `ARRIVED`.
  3. After patient contact and starting CPR/AED, tap **"بدء تقديم الإسعاف" (Treatment In Progress)** $\to$ Status becomes `IN_PROGRESS`.
  4. After patient transport to Jordan University Hospital ED, tap **"اكتمال المهمة والتسليم" (Completed & Handed Over)** $\to$ Status becomes `COMPLETED`.
- **Success Criteria**:
  - Buttons are large ($\ge 56\text{px}$ height), high-contrast, and require confirmation only for completion.
  - State machine strictly enforces sequential order; invalid transitions are physically prevented by UI.
  - Audit log captures exact UTC timestamp and caller ID for every transition.

---

### Scenario RESP-04: Intermittent Cellular Network Outage on Desert Highway (التعامل مع انقطاع الإنترنت)

- **Target Persona**: Responder transporting a patient on the Amman-Aqaba Desert Highway through cellular dead zones.
- **Context**: Cellular network drops for 8 minutes during transit.
- **Pre-conditions**: Responder actively `EN_ROUTE`; device network toggled off.
- **Task Steps**:
  1. Continue driving while smartphone loses connectivity.
  2. Observe network banner: `"لا يوجد اتصال بالإنترنت - يتم حفظ مسار الموقع محلياً"`.
  3. Tap next status update **"وصلنا مستشفى الكرك الحكومي"**.
  4. Restore network connectivity after 3 minutes.
- **Success Criteria**:
  - Application does NOT crash, freeze, or display unhandled exception stack traces.
  - Buffered telemetry points and pending status transition replay automatically upon signal restoration.
  - Zero duplicate incident status records created in database.

---

### Scenario RESP-05: Off-Duty Telemetry Termination Verification (إنهاء الوردية ووقف التتبع فوراً)

- **Target Persona**: Responder concluding work shift at 16:00.
- **Context**: Strict privacy mandate under Jordan PDPL: zero off-duty tracking permitted.
- **Pre-conditions**: All assigned incidents are in terminal state (`COMPLETED`).
- **Task Steps**:
  1. Open Availability tab in Responder app.
  2. Tap **"إنهاء الوردية الميدانية" (End Duty Shift)**.
  3. Confirm dialog: `"هل ترغب في تسجيل الخروج من الخدمة؟ سيتم إيقاف مشاركة الموقع الجغرافي نهائياً"`.
  4. Verify UI switches to grey `OFF_DUTY` state.
- **Success Criteria**:
  - Location telemetry immediately ceases; zero background GPS coordinates sent.
  - Backend marks duty session `COMPLETED` and rejects any subsequent telemetry submission with HTTP 403.
  - Audit log records legal duty conclusion timestamp.

---

## Part 3: Operations Dispatcher Scenarios (مأمورو العمليات والتوجيه)

```mermaid
graph TD
    D1["1. Intake & Triage"] -->|Assign ESI Severity| D2["2. Nearest Responder Match"]
    D2 -->|Concurrency Lock| D3["3. Dispatch Assignment"]
    D3 -->|Monitor Telemetry| D4["4. Live Operations Map"]
    D4 -->|Filter Stale Signals| D5["5. Hospital Handoff Coordination"]
    D5 -->|Audit Review| D6["6. Daily Operational Export"]
```

### Scenario DISP-01: Incident Intake, Review & ESI Triage (استلام البلاغ وفرز درجة الخطورة)

- **Target Persona**: Emergency Operations Dispatcher in Central Amman Command Center.
- **Context**: Monitoring incoming queue of citizen in-app reports and telephone dispatches.
- **Pre-conditions**: Dispatcher authenticated in Operations Dashboard.
- **Task Steps**:
  1. Open **"إدارة البلاغات" (Incident Management)** on dashboard.
  2. Filter by status **"قيد المراجعة" (Submitted / Pending Review)**.
  3. Open newest incident: `"سقوط رجل مسن مع فقدان وعي - عبدون"`.
  4. Click **"بدء التدقيق" (Start Review)** $\to$ State changes to `UNDER_REVIEW`.
  5. Assign Emergency Severity Index priority: **`ESI_1` (حرجة جداً - تهديد مباشر للحياة)**.
  6. Click **"اعتماد البلاغ وتفعيل الاستجابة" (Approve Incident)**.
- **Success Criteria**:
  - Incident transitions to `APPROVED` with incremented version.
  - ESI badge updates to bold Alert Red (`#DC2626`).
  - Dispatcher name and triage notes recorded in audit log.

---

### Scenario DISP-02: Responder Proximity Matching & Assignment (مطابقة المسعف الأقرب وتكليف الوحدة)

- **Target Persona**: Dispatcher matching nearest ambulance unit to approved incident.
- **Context**: Urgency to minimize response latency in Amman traffic.
- **Pre-conditions**: Incident in `APPROVED` status; at least two responder units active on map.
- **Task Steps**:
  1. On Incident Details view, open **"مطابقة المسعفين المتاحين" (Available Responders)**.
  2. System displays ranked list of qualified active responders within $10\text{ km}$ radius.
  3. Select Paramedic Unit 104 (Jordan Red Crescent, $1.8\text{ km}$ away).
  4. Click **"تكليف الوحدة الميدانية" (Assign Incident)** with expected version lock.
- **Success Criteria**:
  - System verifies responder is `ON_DUTY` and certified.
  - State transitions to `ASSIGNED`.
  - Simultaneous conflicting assignment attempt by another dispatcher triggers clear optimistic concurrency warning: `"تنبيه: تم تعيين هذا البلاغ بواسطة مأمور آخر"`.

---

### Scenario DISP-03: Live GIS Map Telemetry & Stale Detection (مراقبة الخريطة الحية واكتشاف الإشارات المتعطلة)

- **Target Persona**: Dispatcher monitoring field units across Greater Amman.
- **Context**: Needs reliable situational awareness; must never mistake frozen GPS for live location.
- **Pre-conditions**: Multiple responders broadcasting coordinates; one responder offline $> 5\text{ minutes}$.
- **Task Steps**:
  1. Open **"الخريطة الميدانية المباشرة" (Live Operations Map)**.
  2. Apply governorate filter: **"العاصمة - عمان"**.
  3. Observe responder marker icons and colors:
     - Active responder with telemetry $< 60\text{s}$ old $\to$ Green pulsed icon (`LIVE`).
     - Responder with telemetry $> 300\text{s}$ old $\to$ Amber static icon (`STALE`).
  4. Click a stale marker; view tooltip displaying exact last reported time (e.g., "آخر تحديث: قبل 7 دقائق").
- **Success Criteria**:
  - Zero false "LIVE" status claimed for stale or disconnected devices.
  - Tooltip displays unambiguous timestamp and distance.
  - Map pans and zooms smoothly without UI stuttering.

---

### Scenario DISP-04: Multi-Tenant Organization Data Isolation (عزل البيانات بين المنظمات المختلفة)

- **Target Persona**: Regional Supervisor for Jordan Red Crescent (Irbid Branch).
- **Context**: Multi-tenant security check; must NOT see other hospitals' private records.
- **Pre-conditions**: Supervisor logged in with `org_admin` role for Jordan Red Crescent.
- **Task Steps**:
  1. Open Incidents list.
  2. Verify all listed incidents belong exclusively to Jordan Red Crescent.
  3. Attempt to access an incident URL belonging to Royal Medical Services or Ministry of Health.
- **Success Criteria**:
  - Dashboard strictly returns HTTP 403 Forbidden with clear localized explanation: `"غير مصرح لك بالوصول إلى بلاغات جهات أخرى"`.
  - Zero leakage of cross-tenant patient or responder details.

---

### Scenario DISP-05: Exporting Authorized Daily Operational Report (تصدير التقارير التشغيلية المعتمدة)

- **Target Persona**: Operations Director compiling daily emergency volume.
- **Context**: Generating statistical report for Ministry of Health liaison without leaking citizen PII.
- **Pre-conditions**: Authorized with `reports:export` permission.
- **Task Steps**:
  1. Open **"التقارير والإحصاءات التشغيلية" (Operational Reports)**.
  2. Select date range: Today; Governorate: **"All"**.
  3. Review 8 core operational metrics (Volume, Category, ESI, Completion Rate, Data Freshness).
  4. Click **"تصدير تقرير معتمد (CSV / PDF)"**.
- **Success Criteria**:
  - Exported dataset contains strictly aggregated statistics.
  - Zero names, phone numbers, national IDs, or street addresses present in export.
  - Mandatory baseline disclaimer printed at top: `"بيانات استجابة أولية - لا يتم ادعاء تحسين أوقات الاستجابة دون اعتماد خط الأساس الرسمي"`.

---

## Part 4: Healthcare Facility Administrator Scenarios (مدراء المنشآت الطبية)

```mermaid
graph LR
    H1["1. Login & Facility Profile"] --> H2["2. Toggle ED Capacity Status"]
    H2 --> H3["3. Update 24/7 Specialty Services"]
    H3 --> H4["4. Inbound Ambulance Triage"]
    H4 --> H5["5. Submit Registry Correction"]
```

### Scenario HOSP-01: Updating Emergency Room Capacity & Divert Status (تحديث حالة استيعاب قسم الطوارئ)

- **Target Persona**: Emergency Department Operations Manager at Jordan University Hospital.
- **Context**: Mass trauma intake in Amman; ED reaching capacity; needs to signal high demand.
- **Pre-conditions**: Facility Administrator authenticated for assigned hospital.
- **Task Steps**:
  1. Open **"إدارة المنشأة الطبية" (Healthcare Facility Management)**.
  2. Under Operating Status, select **"طلب تحويل جزئي / ضغط شديد" (Critical Divert / High Demand)**.
  3. Enter reason: `"امتلاء أسرّة العناية الحثيثة وقسم الطوارئ - استقبال الحالات الحرجة فقط"`.
  4. Click **"تحديث الحالة التشغيلية"**.
- **Success Criteria**:
  - Facility operational status updates immediately across all dispatcher map screens.
  - Dispatchers receive warning pill when considering routing ambulances to this facility.
  - Audit log timestamps the operational status change with administrator user ID.

---

### Scenario HOSP-02: Updating 24/7 Specialty Medical Services (تحديث الخدمات التخصصية المتاحة)

- **Target Persona**: Hospital Medical Director updating specialized department availability.
- **Context**: Cardiac catheterization lab (قسطرة قلبية) open 24/7; Burn unit temporarily closed for maintenance.
- **Pre-conditions**: Hospital profile in registry.
- **Task Steps**:
  1. Open Facility Services sub-tab.
  2. Toggle `Cardiac Catheterization (قسطرة قلبية 24/7)` $\to$ `ACTIVE`.
  3. Toggle `Burn Unit (وحدة الحروق)` $\to$ `TEMPORARILY_UNAVAILABLE`.
  4. Save changes.
- **Success Criteria**:
  - Facility search engine immediately reflects service changes in search filters.
  - Bystanders filtering for "وحدة حروق" no longer receive this facility as an active option.

---

### Scenario HOSP-03: Inbound Ambulance Handover Verification (استقبال الحالة والتأكيد من الإسعاف)

- **Target Persona**: ED Triage Nurse receiving inbound patient from Jordan Red Crescent ambulance.
- **Context**: Ambulance arriving with acute stroke patient.
- **Pre-conditions**: Incident in `IN_PROGRESS` state with destination facility set.
- **Task Steps**:
  1. On Facility Dashboard, observe Inbound Dispatches table.
  2. View arriving unit (Ambulance Unit 104, ETA 3 mins, Category: STROKE, Severity: ESI-2).
  3. Once patient enters trauma bay, click **"تأكيد استلام المريض في الطوارئ" (Confirm Patient Handover)**.
- **Success Criteria**:
  - Patient arrival recorded; ambulance unit freed up for subsequent dispatches.
  - Handover confirmation timestamp recorded in central audit trail.

---

### Scenario HOSP-04: Submitting Facility Registry Corrections (تقديم تصحيح بيانات المنشأة)

- **Target Persona**: Clinic administrator submitting updated emergency landline and GPS entrance coordinates.
- **Context**: Hospital opened a new dedicated emergency room entrance on Queen Rania Street.
- **Pre-conditions**: Administrator logged in.
- **Task Steps**:
  1. Click **"طلب تصحيح بيانات المنشأة" (Submit Registry Correction)**.
  2. Update emergency telephone number to dedicated landline `+96265355000`.
  3. Adjust entrance GPS coordinate pin on map.
  4. Submit correction request.
- **Success Criteria**:
  - System flags correction with `PENDING_VERIFICATION` status.
  - Existing live public records remain unaltered until approved by Ministry of Health administrator.
  - Audit trail tracks change request.

---

## Part 5: Medical Content Reviewer Scenarios (مراجِعو المحتوى الطبي والحوكمة السريرية)

```mermaid
graph LR
    M1["1. Clinical Review Inbox"] --> M2["2. Validate Evidence Base (ILCOR/AHA)"]
    M2 --> M3["3. Check Jordanian Arabic Phrasing"]
    M3 --> M4["4. Sign-off Clinical Protocol"]
    M4 --> M5["5. Audit Stale Medical Content"]
```

### Scenario MED-01: Reviewing Evidence-Based CPR Protocol (مراجعة بروتوكول الإنعاش القلبي الرئوي)

- **Target Persona**: Emergency Medicine Consultant / Jordan Resuscitation Council Reviewer.
- **Context**: Reviewing updated bystander CPR guide against 2020-2025 ILCOR/AHA resuscitation guidelines.
- **Pre-conditions**: Reviewer logged in with `medical_supervisor` role.
- **Task Steps**:
  1. Open **"مراجعة المحتوى الطبي" (Medical Content Governance)**.
  2. Select guideline draft: `"الإنعاش القلبي الرئوي للبالغين - الإصدار 2.1"` (Adult CPR v2.1).
  3. Verify clinical parameters:
     - Compression rate: $100\text{--}120\text{ compressions/min}$.
     - Compression depth: $5\text{--}6\text{ cm}$.
     - Full chest recoil between compressions.
     - Hands-only CPR promoted for untrained bystanders.
  4. Verify clear visual disclaimers for pediatric vs adult anatomy.
- **Success Criteria**:
  - Guideline satisfies international resuscitation consensus standards.
  - References citing official clinical sources are attached and readable.

---

### Scenario MED-02: Jordanian Arabic Terminology Verification (التحقق من المواءمة اللغوية والمصطلحات الدارجة)

- **Target Persona**: Jordanian physician checking medical terminology for public clarity.
- **Context**: Medical instructions must be instantly understood by citizens across Amman, rural governorates, and refugee communities.
- **Pre-conditions**: Draft guide open in editor.
- **Task Steps**:
  1. Review Arabic terminology for acute conditions:
     - Verify `"الغصة / الاختناق باللقمة"` is used alongside formal `"انسداد مجرى الهواء"`.
     - Verify `"جلطة دماغية"` is used alongside formal `"سكتة دماغية"`.
     - Verify `"توقف القلب المفاجئ"` is used alongside `"أزمة قلبية"`.
  2. Verify instructions avoid overly complex classical Arabic or untranslated Latin medical jargon.
- **Success Criteria**:
  - Language is dignified, simple, and culturally resonant.
  - Tested with 5 citizen laypersons; $100\%$ comprehension achieved without dictionary lookup.

---

### Scenario MED-03: Clinical Approval & Digital Sign-off (الاعتماد الطبي الرسمي للبروتوكول)

- **Target Persona**: Medical Reviewer approving first-aid guide for public app publication.
- **Context**: Formal clinical sign-off required before content is pushed to citizen mobile devices.
- **Pre-conditions**: Clinical review complete.
- **Task Steps**:
  1. In the review drawer, select action **"اعتماد البروتوكول للنشر" (Approve Protocol for Release)**.
  2. Enter clinical registration number (e.g., `JMS-MD-88412`).
  3. Enter sign-off notes: `"تمت مراجعة خطوات الإنعاش وتوافقها التام مع إرشادات مجلس الإنعاش الأردني وجمعية القلب الأمريكية"`.
  4. Submit approval.
- **Success Criteria**:
  - Protocol status updates to `PUBLISHED`.
  - Content version increments; publication date and physician hash recorded in audit log.
  - Mobile applications refresh cached guide on next network sync.

---

### Scenario MED-04: Detecting Stale Clinical Content (اكتشاف ومراجعة المحتوى الطبي المنتهي)

- **Target Persona**: Clinical Governance Officer auditing guidelines older than 180 days.
- **Context**: Ensuring no outdated emergency advice remains live on citizen mobile devices.
- **Pre-conditions**: At least one medical guide published $> 180\text{ days}$ ago.
- **Task Steps**:
  1. Open Content Audit screen on Dashboard.
  2. Filter by status: **"بحاجة إلى إعادة تدقيق" (Review Required / Stale)**.
  3. System highlights guide: `"لسعات العقارب والأفاعي في الأردن"` (Scorpion and Snake Bites in Jordan).
  4. Schedule re-validation or initiate revision draft.
- **Success Criteria**:
  - System visually flags guides $> 180\text{ days}$ old with amber indicator.
  - Prohibits auto-renewal without physician sign-off.
