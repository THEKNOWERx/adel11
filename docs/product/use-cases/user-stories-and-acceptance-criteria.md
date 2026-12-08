# MED-RESCUE: User Stories & Acceptance Criteria

This document defines the primary user stories and rigorous Given/When/Then acceptance criteria across all system capabilities.

---

## Epic 1: Immediate Emergency Access & Facility Discovery (Citizen)

### Story US-101: Instant 911 Direct Emergency Dialing

> **As a** citizen or bystander facing a life-threatening crisis  
> **I want to** tap a single persistent button on my screen  
> **So that** I immediately connect by phone to Jordan's National Emergency Center (911) without typing numbers or navigating menus.

#### Acceptance Criteria

- **Scenario 1: Happy Path from Home Screen**
  - **Given** the citizen launches the mobile app in guest or registered mode
  - **When** the app renders the home view
  - **Then** a prominent red emergency bar with label _"اتصال فوري بالدفاع المدني (911)"_ is visible at the top of the viewport
  - **And** the touch target height is at least 72 dp
  - **When** the citizen taps the emergency bar
  - **Then** the native mobile dialer initiates an outbound call to `tel:911` within 200 milliseconds.

- **Scenario 2: Offline / Airplane Mode State**
  - **Given** the mobile device has zero cellular data or WiFi connectivity
  - **When** the citizen taps the 911 emergency bar
  - **Then** the native phone dialer opens with `911` pre-filled (cellular voice network functions independently of data).

---

### Story US-102: Geolocation-Based Emergency Hospital & Pharmacy Discovery

> **As a** resident in Jordan  
> **I want to** discover the closest verified emergency departments and 24/7 on-call pharmacies  
> **So that** I can reach open medical care rapidly without traveling to a closed clinic.

#### Acceptance Criteria

- **Scenario 1: GPS Within Jordan Bounds**
  - **Given** the citizen is physically located in Amman (Latitude: 31.95, Longitude: 35.91)
  - **And** location permission is granted
  - **When** the citizen selects _"أقرب طوارئ وصيدلية"_ (Nearest ER & Pharmacy)
  - **Then** the system queries PostGIS using `ST_DWithin` and returns verified facilities within 15 km
  - **And** facilities are ordered by road distance
  - **And** each card displays facility name in Arabic, operating status, direct phone link, and distance in kilometers.

- **Scenario 2: Device Outside Jordan Borders**
  - **Given** the device reports coordinates outside the Hashemite Kingdom of Jordan (e.g. Latitude: 45.0, Longitude: 12.0)
  - **When** the facility query executes
  - **Then** the system rejects the coordinates with error code `OUT_OF_BOUNDS`
  - **And** displays an Arabic advisory: _"هذه الخدمة متاحة داخل حدود المملكة الأردنية الهاشمية فقط"_ with a fallback prompt to select a Jordanian governorate manually.

- **Scenario 3: Offline Cached Directory**
  - **Given** the device has no Internet connectivity
  - **When** the citizen searches for nearby facilities
  - **Then** the app queries the local SQLite/AsyncStorage cached directory
  - **And** displays the results with an amber badge: _"بيانات مخزنة بدون إنترنت - يرجى الاتصال بالمنشأة للتأكيد"_.

---

## Epic 2: Non-Diagnostic Protocolized Guidance (Citizen)

### Story US-201: Offline First-Aid Protocol Guidance

> **As a** bystander assisting an injured person  
> **I want to** follow step-by-step first-aid protocols in Arabic  
> **So that** I can perform correct initial life support without causing clinical harm before the ambulance arrives.

#### Acceptance Criteria

- **Scenario 1: Choking Protocol Access**
  - **Given** a citizen encounters a choking adult
  - **When** they select _"إسعاف الغصة واختناق مجرى التنفس"_ from the first-aid menu
  - **Then** the guide renders in Arabic with high-contrast diagrams showing the Heimlich maneuver
  - **And** a persistent floating button _"اتصل بـ 911"_ remains visible at the bottom of the screen
  - **And** the text contains explicit clinical disclaimers approved by the Jordan Ministry of Health: _"دليل إسعافي استرشادي - لا يغني عن الإسعاف المتقدم"_.

- **Scenario 2: Strict Prohibition of Drug Dosage / Diagnosis**
  - **Given** any first-aid content screen
  - **When** the page renders
  - **Then** zero prescription medication names, dosage calculators, or definitive diagnostic claims are present
  - **And** automated algorithmic diagnosis is completely absent from the UI.

---

## Epic 3: Emergency Assistance Request & Coordination (Citizen)

### Story US-301: Idempotent Assistance Request Submission

> **As a** citizen in an acute medical emergency  
> **I want to** submit a request for nearby accredited volunteer assistance  
> **So that** a certified first responder near me can initiate life support while CDD is on the way.

#### Acceptance Criteria

- **Scenario 1: Happy Path Submission**
  - **Given** the citizen is located in Irbid with valid GPS coordinates
  - **When** they tap _"طلب مساعدة مسعف قريب"_ and select emergency category _"إصابة بليغة / نزيف"_
  - **Then** the app generates a UUIDv4 `Idempotency-Key`
  - **And** transmits `POST /api/v1/incidents`
  - **Then** the backend acquires a Redis distributed lock (`SET incident:lock:{key} NX EX 60`)
  - **And** creates a record with status `SUBMITTED`
  - **And** responds within 250 milliseconds with HTTP 201 Created
  - **And** citizen screen transitions to: _"جاري البحث عن مسعف قريب... يرجى الاتصال بـ 911 فوراً في الحالات الحرجة"_.

- **Scenario 2: Panic Multi-Tap Idempotency**
  - **Given** an agitated citizen taps the submit button 5 times within 2 seconds
  - **When** requests arrive at the backend with the identical `Idempotency-Key`
  - **Then** the first request creates the incident
  - **And** the subsequent 4 requests return the existing incident record without creating duplicates or secondary dispatch locks.

---

## Epic 4: Proximity Alerting & Field Response (Verified Responder)

### Story US-401: Proximity Incident Notification

> **As a** verified, on-duty first responder  
> **I want to** receive immediate high-priority alerts for nearby emergencies within my governorate  
> **So that** I can decide within 30 seconds whether I am able to provide on-scene life support.

#### Acceptance Criteria

- **Scenario 1: Proximity Alert Triggered**
  - **Given** Dr. Tariq is set to `status: "AVAILABLE"` with radius `5 km` in Amman
  - **When** an incident is submitted 1.2 km away
  - **Then** the backend PostGIS query matches Dr. Tariq as a candidate
  - **And** a high-priority push notification arrives with sound bypassing mute
  - **And** the responder app displays a 30-second countdown with:
    - Emergency category: _"اشتباه جلطة / ألم صدر حاد"_
    - Distance: _"1.2 كم"_
    - Estimated driving/walking time: _"4 دقائق"_
  - **And** zero citizen personal health history or national ID is displayed.

- **Scenario 2: Responder Accepts Incident**
  - **Given** the countdown is active
  - **When** the responder taps _"قبول النداء"_ (Accept Alert)
  - **Then** the client sends `POST /api/v1/incidents/{id}/accept`
  - **And** incident transitions to `RESPONDER_ASSIGNED`
  - **And** native road routing initiates immediately with the victim coordinates.

---

### Story US-501: On-Scene Arrival & Official CDD Handover

> **As a** responding first responder  
> **I want to** confirm my physical arrival and record my handover to the official Civil Defense crew  
> **So that** the incident timeline is auditable and my duty status resets to available.

#### Acceptance Criteria

- **Scenario 1: Physical Arrival**
  - **Given** the responder arrives at the victim's location
  - **When** they tap _"وصلت إلى الموقع"_
  - **Then** incident transitions to `ON_SCENE`
  - **And** citizen app displays: _"المسعف المعتمد وصل إلى موقعك الآن"_.

- **Scenario 2: Handover to Civil Defense (911)**
  - **Given** the CDD ambulance crew arrives on scene
  - **When** the responder taps _"تسليم لطواقم الدفاع المدني"_
  - **And** enters the CDD vehicle number or crew leader name
  - **Then** the incident transitions to `RESOLVED`
  - **And** citizen coordinates are immediately purged from Redis
  - **And** responder duty status resets to `AVAILABLE`.

---

## Epic 6: Central Dispatch Queue & 911 Escalation (Dispatcher)

### Story US-601: Protocolized Telephone Escalation to 911

> **As an** operations dispatcher  
> **I want to** see incidents that have remained unassigned for more than 90 seconds  
> **So that** I can immediately telephone Jordan Civil Defense (911) with precise coordinates.

#### Acceptance Criteria

- **Scenario 1: Automated Escalation Flag**
  - **Given** an incident in Karak remains in `SEARCHING_RESPONDERS` for 91 seconds
  - **When** the background task evaluates the queue
  - **Then** the incident row flashes red on the central dispatcher console
  - **And** displays an alert: _"تجاوز وقت الانتظار - يتطلب تصعيد فوري"_
  - **When** the dispatcher clicks _"تصعيد هاتفي لـ 911"_
  - **Then** the modal displays formatted coordinates (`31.1824 N, 35.7032 E`), nearest town landmark, and category
  - **And** provides a single-click _"نسخ الإحداثيات"_ (Copy Coordinates) button
  - **When** dispatcher confirms phone call completed and enters the CDD call reference
  - **Then** incident transitions to `ESCALATED_TO_CDD`.

---

## Epic 7: Facility Capacity & On-Call Pharmacy Schedules (Facility Admin)

### Story US-701: Emergency Room Intake Capacity Toggle

> **As a** hospital emergency department administrator  
> **I want to** update our intake capacity status in real time  
> **So that** citizens and responders are aware if our trauma unit is on critical diversion.

#### Acceptance Criteria

- **Scenario 1: Updating Capacity to Critical Divert**
  - **Given** a verified administrator of King Abdullah University Hospital in Irbid
  - **When** they log into the portal and toggle status to _"تحويل الحالات الحرجة / ضغط شديد"_ (Critical Divert)
  - **Then** the database updates `current_operating_status`
  - **And** the citizen app displays an amber warning badge on the hospital card
  - **And** displays advisory: _"الرجاء الاتصال بالطوارئ قبل التوجه نظراً للضغط الشديد"_.

---

## Epic 8: Clinical Governance & Medical Protocol Approval (Medical Reviewer)

### Story US-801: First-Aid Content Sign-Off

> **As a** licensed medical content reviewer registered with the Jordan Medical Association  
> **I want to** review and digitally approve revisions to first-aid instructions  
> **So that** no clinical guidance reaches citizens without formal verification.

#### Acceptance Criteria

- **Scenario 1: Approving a Revised Burn Care Protocol**
  - **Given** a draft revision of the _"First-Aid for Second-Degree Burns"_ protocol in Arabic
  - **When** the reviewer audits the text and verifies it adheres strictly to Jordan MoH protocols
  - **And** enters their digital verification PIN
  - **Then** the protocol status updates to `APPROVED`
  - **And** the build pipeline increments the content manifest ETag
  - **And** client devices download the verified protocol on their next background sync.
