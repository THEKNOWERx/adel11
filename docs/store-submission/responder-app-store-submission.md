# App Store & Google Play Submission Specification: MED-RESCUE Responder

**Document ID**: `STORE-RESPONDER-SPEC-002`  
**Application Name**: MED-RESCUE Responder (مسعف - كوادر الاستجابة الطارئة)  
**Package / Bundle ID**: `jo.medrescue.responder`  
**Version**: `1.0.0` (Build 1)  
**Category**: Medical (Apple) / Medical & Business (Google Play)  
**Target Audience**: Hashemite Kingdom of Jordan (Certified Volunteer Responders & Healthcare Personnel)  
**Sovereign Partner**: Ministry of Health (MoH) Jordan & Jordan Red Crescent Society (JRCS)

---

## 1. Application Metadata Summary

| Parameter                         | Apple App Store                         | Google Play Store                       |
| :-------------------------------- | :-------------------------------------- | :-------------------------------------- |
| **App Title (English)**           | MED-RESCUE Responder                    | MED-RESCUE: Responder Dispatch & Triage |
| **App Title (Arabic)**            | مسعف: كوادر الاستجابة الميدانية         | مسعف: تطبيق كوادر الاستجابة الميدانية   |
| **Subtitle (English - 30 chars)** | Field Triage & Proximity Tool           | Emergency Field Coordination            |
| **Subtitle (Arabic - 30 chars)**  | الاستجابة الميدانية المعتمدة            | التنسيق الميداني المعتمد                |
| **Bundle ID / Package**           | `jo.medrescue.responder`                | `jo.medrescue.responder`                |
| **Primary Category**              | Medical                                 | Medical                                 |
| **Secondary Category**            | Business / Productivity                 | Business                                |
| **Content Rating**                | 17+ (Medical Procedures / Field Triage) | Everyone / Mature (IARC Certificate)    |
| **Default Language**              | Arabic (ar)                             | Arabic (ar)                             |
| **Secondary Language**            | English (en-US)                         | English (en-US)                         |

---

## 2. Store Descriptions & Copywriting

### 2.1 Arabic Store Copy (Primary)

#### Short Description (Max 80 Characters):

> منصة التنسيق الميداني والاستجابة للكوادر الطبية المعتمدة ومتطوعي الهلال الأحمر.

#### Full Description (Max 4,000 Characters):

```text
تطبيق "مسعف" (MED-RESCUE Responder) هو أداة العمل الميداني المخصصة حصرياً للكوادر الطبية المعتمدة ومتطوعي الإسعاف الأولي المرخصين من الهلال الأحمر الأردني ونقابة الأطباء في المملكة الأردنية الهاشمية.

⚠️ تنبيه تنظيمي وأمني:
- هذا التطبيق مخصص للكوادر المسجلة والمرخصة مسبقاً ولا يتاح للاستخدام العام غير المصرّح به.
- كافة سيناريوهات التنبيه الحالية تجري في إطار التمارين الميدانية المعتمدة (Simulation Exercises) ولا تحل محل سيارات إسعاف الدفاع المدني الرسمي (911).

الميزات والوظائف الميدانية:
1. إدارة جلسات العمل الميداني (Duty Sessions):
- تسجيل الحضور وبدء نوبة العمل الميداني بموافقة صريحة وموثقة.
- تتبع الموقع الجغرافي المشفر حصرياً أثناء النوبة النشطة لحساب المسافة الزمنية لحوادث التمارين.
- إيقاف تتبع الموقع تماماً فور إنهاء النوبة لحماية خصوصية المسعف.

2. استقبال بلاغات التمارين الميدانية:
- تلقي إشعارات الحوادث المحاكاة القريبة ضمن نطاق جغرافي محدد (Geofenced).
- عرض تفاصيل الحالة التقديرية، الفئة، والموقع الجغرافي الدقيق للوصول.

3. تحديث مراحل الاستجابة (Status Lifecycle):
- توثيق مراحل التحرك بنقرة واحدة: (تم القبول، في الطريق، تم الوصول إلى الموقع، تم إنجاز الإسعاف).
- مزامنة فورية مع لوحة تحكم المشرفين عبر قنوات اتصال آمنة ومحمية (WebSockets).

4. أدوات التقييم الميداني والفرز:
- بروتوكولات الفرز الأولي المعتمدة من وزارة الصحة الأردنية.
- إرشادات سريرية موثقة لحالات السكتات الدماغية، النزيف الحاد، والصدمات.

5. الأمان والامتثال لقانون حماية البيانات الشخصية الأردني (PDPL 2023):
- تشفير كامل لكافة البيانات المتبادلة بين التطبيق والخادم (TLS 1.3).
- قفل بيومتري (بصمة الإصبع أو الوجه) لحماية التطبيق عند فتحه.
- ميزة حماية الشاشة (Screen Shield) لمنع التقاط الشاشة أثناء عرض بيانات الحالات.
```

---

### 2.2 English Store Copy (Secondary)

#### Short Description (Max 80 Characters):

> Field coordination and drill response tool for certified Jordanian medical responders.

#### Full Description (Max 4,000 Characters):

```text
MED-RESCUE Responder is the dedicated field application engineered for certified healthcare professionals and volunteer first-aiders operating under the Jordan Red Crescent Society (JRCS) and participating health authorities in Jordan.

⚠️ REGULATORY & OPERATIONAL DISCLOSURE:
- Access to this application requires pre-authorized institutional verification (Syndicate license and verified organization membership).
- Operating in controlled simulation drill mode; this application does not replace Jordan Civil Defense Directorate (CDD / 911) ambulance dispatch.

Key Capabilities:
1. Authorized Duty Session Management:
- Explicit duty check-in with transparent tracking consent.
- Encrypted geolocation telemetry active solely during approved operational shifts to evaluate travel proximity.
- Automatic location shutdown upon shift conclusion to protect responder privacy.

2. Drill Alert Reception & Proximity Routing:
- High-priority push notifications and real-time alerts for synthetic simulation incidents within designated pilot perimeters.
- Turn-by-turn navigation routing to staging locations and simulation mannequins.

3. Incident Lifecycle Tracking:
- Single-tap status progression: Assigned -> En-Route -> On-Scene -> Incident Completed.
- Real-time telematic synchronization with the central supervisor operations dashboard.

4. Clinical Field Guidance:
- Ministry of Health Jordan validated triage references and standardized emergency stabilization protocols.
- Fast access to specialized trauma center operating statuses and emergency desk telephone lines.

5. Security & Privacy Safeguards:
- Strict compliance with Jordan's Personal Data Protection Law (PDPL) No. 24 of 2023.
- Biometric authentication (Face ID / Fingerprint) required upon application foregrounding.
- Screen capture protection (Screen Shield) active to prevent unauthorized recording of field notes.
```

---

## 3. Review of Permissions & Background Location Justifications

### 3.1 Google Play Background Location Declaration

- **Permission**: `ACCESS_BACKGROUND_LOCATION` & `FOREGROUND_SERVICE_LOCATION`
- **Core App Feature**: Emergency responder dispatch proximity calculation.
- **Justification Copy for Google Play Review**:
  > _"MED-RESCUE Responder is an emergency response coordination application used by certified medical volunteers in Jordan. When a responder begins an active duty shift, the application requires background location to allow dispatch coordinators to assign the closest available responder to time-critical emergency simulation drills even if the responder's screen is locked or another navigation app is active. Location tracking is strictly duty-bound: it commences only after explicit in-app user consent and automatically terminates when the responder ends their duty shift."_
- **Video Demonstration Link**: `https://medrescue.jo/review/responder-background-location-demo.mp4`

### 3.2 Apple App Store Multitasking Declaration

- **Info.plist Keys**:
  - `NSLocationWhenInUseUsageDescription`:
    - _"MED-RESCUE Responder uses your location while on active duty to calculate proximity and routing to assigned emergency drill scenes."_
  - `NSLocationAlwaysAndWhenInUseUsageDescription`:
    - _"While on an authorized duty session, background location informs dispatchers of nearby emergency drills. Location is never collected when off-duty."_
  - `UIBackgroundModes`: `["location", "fetch", "remote-notification"]`
- **Apple Guideline 2.5.4 Adherence**: Location updates run only while the responder is in an explicit `ON_DUTY` state backed by a persistent notification banner.

---

## 4. Account Deletion Workflow (Store Policy Compliance)

1. **In-App Deletion Path**:
   - Navigate: `Profile` $\longrightarrow$ `Security Settings` $\longrightarrow$ `Terminate Account & Scrub Identifiers`.
   - Displays modal detailing that professional credentials and device tokens are scrubbed immediately.
2. **Web Portal Deletion**:
   - Direct submission via `https://medrescue.jo/account/delete-responder` with 2-factor OTP verification.

---

## 5. App Reviewer Testing Instructions & Demo Setup

- **Two-Tier Authentication Bypass for Reviewers**:
  - The application includes a sandbox review profile enabled on the staging backend.
  - **Reviewer Credentials**:
    - Provided in the private App Store Connect Review Notes:
      - _Role_: `CERTIFIED_RESPONDER_DEMO`
      - _Syndicate License_: `JMA-DEMO-2026-REVIEW`
      - _SMS Verification_: Reviewer phone number configured with static review OTP.
- **Review Demonstration Flow**:
  1. Login with demo credentials; review biometric and consent prompt.
  2. Tap "Start Simulation Duty Session" to observe location tracking indicator.
  3. Review pre-staged simulated drill: `[DRILL #SIM-101] - Simulated Allergic Reaction in Abdali`.
  4. Tap "Accept Drill" $\longrightarrow$ "Mark On Scene" $\longrightarrow$ "Complete Simulation".
  5. Tap "End Duty Session" to confirm tracking shutdown.

---

## 6. Version 1.0.0 Release Notes

### Arabic:

> الإطلاق الميداني لتطبيق "مسعف" (MED-RESCUE Responder) الإصدار 1.0.0:
>
> - إدارة نوبات العمل الميداني مع تتبع مشفر للموقع أثناء النوبة فقط.
> - استقبال إشعارات بلاغات التمارين الميدانية وتحديث مراحل الاستجابة.
> - أدلة الفرز الأولي وبروتوكولات الإسعاف المعتمدة من وزارة الصحة.
> - دعم الحماية البيومترية ومنع التقاط الشاشة لحماية الخصوصية.

### English:

> Official release of MED-RESCUE Responder v1.0.0:
>
> - Duty session management with encrypted geolocation active strictly while on-duty.
> - Real-time drill notification reception and single-tap lifecycle status progression.
> - Ministry of Health-certified field triage references and emergency guides.
> - Biometric app locking and screen-capture privacy protection.
