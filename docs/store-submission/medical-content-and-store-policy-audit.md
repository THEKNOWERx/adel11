# Medical Content & Store Policy Compliance Audit: MED-RESCUE

**Document ID**: `STORE-POL-AUDIT-004`  
**Version**: 1.0.0  
**Target Jurisdictions**: Apple App Store Review Guidelines & Google Play Developer Program Policies  
**National Sovereign Alignment**: Hashemite Kingdom of Jordan (MoH, CDD 911, MoDEE)

---

## 1. Apple App Store Review Guidelines Audit

```
+-----------------------------------------------------------------------------------+
| APPLE APP STORE REVIEW GUIDELINES COMPLIANCE AUDIT                                |
+-----------------------------------------------------------------------------------+
| GUIDELINE | REQUIREMENT                       | STATUS    | AUDIT EVIDENCE       |
+-----------+-----------------------------------+-----------+----------------------+
| 1.4.1     | Medical App Safety & Accuracy     | COMPLIANT | Section 1.1 below    |
| 1.4.2     | Drug & Medication Dosages         | COMPLIANT | Zero prescription ads|
| 2.5.4     | Background Multitasking (Location)| COMPLIANT | Section 1.2 below    |
| 4.2       | Minimum Functionality & Utility   | COMPLIANT | Full offline cache   |
| 5.1.1     | Data Collection & Transparency    | COMPLIANT | Section 1.3 below    |
| 5.1.1(v)  | In-App Account Deletion           | COMPLIANT | Complete in-app flow |
+-----------------------------------------------------------------------------------+
```

### 1.1 Detailed Audit of Guideline 1.4.1 (Medical Apps)

Apple Guideline 1.4.1 mandates:

> _"Medical apps that provide inaccurate data or information, or that could be used for diagnosis or treatment, may be rejected. Apps must clearly disclose data and sources for all health data, provide disclaimers stating that the app is for informational purposes only, and remind users to consult a doctor."_

- **Platform Compliance Implementation**:
  1. **Strictly Non-Diagnostic**: MED-RESCUE contains **zero algorithmic symptom checkers**, probability calculations, or machine-learning diagnostic models.
  2. **Mandatory Source Attribution**: Every first-aid guide card includes an explicit citation:
     - _"Protocol validated by the Ministry of Health Jordan (MoH) Emergency Medicine Directorate in accordance with Jordan Red Crescent Society (JRCS) standards."_
  3. **Universal Medical Disclaimer**: Displayed during onboarding and accessible via the persistent "Legal & Medical Safety" menu:
     - _"MED-RESCUE is an informational guide and facility directory. It does not provide medical diagnosis, prescription advice, or direct clinical treatment. In life-threatening emergencies, immediately call Civil Defense at 911."_
  4. **Single-Action 911 Dialing**: Available on 100% of views to prevent delay of professional emergency intervention.

### 1.2 Detailed Audit of Guideline 2.5.4 (Background Multitasking)

- **Citizen Mobile (`jo.medrescue.citizen`)**: Uses **zero** background location modes (`UIBackgroundModes` is empty). Location is strictly foreground `WhenInUse`.
- **Responder Mobile (`jo.medrescue.responder`)**: Declares `UIBackgroundModes: ["location", "fetch", "remote-notification"]`.
  - _Compliance Justification_: Location tracking is active **only** while a responder has explicitly toggled `ON_DUTY` for an authorized emergency drill shift. The operating system displays the blue location pill in the status bar, and tracking ceases immediately upon shift exit.

### 1.3 Detailed Audit of Guideline 5.1.1(v) (Account Deletion)

- Both applications include an in-app "Request Account & Data Deletion" button located directly in settings.
- Deletion initiates an immediate purge of personal identifiers, phone numbers, and device tokens without requiring email correspondence or customer support intervention.
- Supplementary web deletion portals are maintained at `https://medrescue.jo/account/delete`.

---

## 2. Google Play Developer Program Policies Audit

```
+-----------------------------------------------------------------------------------+
| GOOGLE PLAY DEVELOPER PROGRAM POLICIES AUDIT                                      |
+-----------------------------------------------------------------------------------+
| POLICY SECTION         | REQUIREMENT                   | STATUS    | AUDIT PROOF  |
+------------------------+-------------------------------+-----------+--------------+
| Health Content & Apps  | Clinical Legitimacy & Gov Org | COMPLIANT | Section 2.1  |
| Background Location    | Prominent Disclosure & Video  | COMPLIANT | Section 2.2  |
| Foreground Services    | Android 14 Location FGS Type  | COMPLIANT | Section 2.3  |
| User Data & Privacy    | Data Safety Form Accuracy     | COMPLIANT | Section 2.4  |
| Account Deletion       | Web & In-App Deletion Path    | COMPLIANT | Section 2.5  |
+------------------------+-------------------------------+-----------+--------------+
```

### 2.1 Health Content & Government Affiliation Policy

- **Government Relationship Disclosure**: MED-RESCUE is submitted under an authorized partnership with the Ministry of Health Jordan. The formal MoU and MoH certification letter are uploaded directly to the Google Play Console "Government Apps" declaration section.
- **Health Declarations**: In the Play Console "Health Apps Declaration", MED-RESCUE is classified as:
  - _Category_: Emergency Response & Healthcare Navigation (Informational).
  - _Features_: Emergency facility directory, certified first-aid references, and volunteer drill coordination.

### 2.2 Background Location Prominent In-App Disclosure (Responder App)

Google Play requires a dedicated, full-screen disclosure before the system runtime permission dialog appears.

- **In-App Modal Implementation**:
  ```
  +---------------------------------------------------------------+
  |                 مشاركة الموقع الجغرافي أثناء النوبة               |
  |             DUTY LOCATION TRACKING DISCLOSURE                 |
  +---------------------------------------------------------------+
  | يقوم تطبيق "مسعف" بجمع بيانات الموقع الجغرافي لتمكين غرفة        |
  | العمليات من توجيه بلاغات التمارين الميدانية القريبة منك،          |
  | حتى عندما يكون التطبيق مغلقاً أو غير مستخدم.                     |
  |                                                               |
  | MED-RESCUE Responder collects location data to coordinate    |
  | dispatch to nearby simulation drills even when the app is    |
  | closed or not in use.                                         |
  |                                                               |
  | - يتم التتبع حصرياً أثناء نوبات العمل الميداني المصرح بها.           |
  | - يتوقف التتبع تماماً فور إنهاء نوبة العمل.                   |
  |                                                               |
  | [ موافق وبدء النوبة / Agree & Begin ]    [ إلغاء / Cancel ]    |
  +---------------------------------------------------------------+
  ```

### 2.3 Android 14 Foreground Service Types (`FOREGROUND_SERVICE_LOCATION`)

- The responder app initiates `startForeground()` strictly when entering `ON_DUTY` mode.
- The foreground service is tagged with `android:foregroundServiceType="location"`.
- A persistent, non-dismissible notification is pinned to the Android notification drawer:
  - _"مسعف: نوبة عمل ميداني نشطة • يتم تحديث موقعك لتنسيق التمارين"_

### 2.4 Google Play Data Safety Form Declarations

| Data Category     | Data Element                   | Collected | Shared | Purpose                                               | Ephemeral / Stored             |
| :---------------- | :----------------------------- | :-------- | :----- | :---------------------------------------------------- | :----------------------------- |
| **Location**      | Approximate & Precise Location | Yes       | No     | App functionality (Proximity search & drill dispatch) | Ephemeral (Wiped after 24 hrs) |
| **Personal Info** | Phone Number                   | Yes       | No     | Account management & authentication (OTP)             | Encrypted storage              |
| **Health Info**   | Medical / Health Data          | **NO**    | **NO** | N/A (App does not collect patient health records)     | Not Stored                     |
| **Device IDs**    | Push Notification Token (FCM)  | Yes       | No     | Dispatch alerts & system notifications                | Deleted upon logout            |

---

## 3. Sovereign Regulatory & Life-Safety Boundaries

### 3.1 Civil Defense Directorate (CDD / 911) Non-Interference Mandate

1. **Zero Fake Emergency Response**: The application contains no simulated CAD channels that connect to live 911 dispatch lines.
2. **Explicit Pilot Distinction**: Every responder exercise is cryptographically watermarked as a simulation.
3. **No Unverified Real-Time Ambulance Claims**: The application explicitly disclaims the ability to summon a government ambulance directly through the app until official MoH/CDD integration is certified.

### 3.2 Jordan Personal Data Protection Law (PDPL) No. 24 of 2023

- All data at rest is encrypted using AES-256 in sovereign Jordanian data centers.
- Zero cross-border transfers to non-approved international cloud jurisdictions.
- Complete data subject access and erasure workflows verified.
