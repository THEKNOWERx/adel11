# Apple App Store Submission Checklist: MED-RESCUE

**Document ID**: `STORE-CHK-APPLE-006`  
**Version**: 1.0.0  
**Applications Covered**: `jo.medrescue.citizen` & `jo.medrescue.responder`  
**Target Environment**: TestFlight Internal/External $\longrightarrow$ App Store Production  
**Governance Requirement**: Explicit Human Operational Sign-Off Required Prior to App Store Release

---

## 1. App Store Connect Application Information

| Step ID       | Verification Item                | Specific Criteria                                                            | Citizen App                    | Responder App                   | Status       |
| :------------ | :------------------------------- | :--------------------------------------------------------------------------- | :----------------------------- | :------------------------------ | :----------- |
| **AP-INF-01** | **Bundle Identifier Alignment**  | Matches production bundle ID in Xcode / Expo config.                         | `jo.medrescue.citizen`         | `jo.medrescue.responder`        | `[VERIFIED]` |
| **AP-INF-02** | **App Title (Max 30 Chars)**     | Concise, branded, bilingual support.                                         | `MED-RESCUE: Jordan Emergency` | `MED-RESCUE Responder`          | `[VERIFIED]` |
| **AP-INF-03** | **Subtitle (Max 30 Chars)**      | Clear value proposition without keyword stuffing.                            | `Jordan ER & First-Aid Guide`  | `Field Triage & Proximity Tool` | `[VERIFIED]` |
| **AP-INF-04** | **Primary & Secondary Category** | Primary: Medical / Secondary: Navigation (Citizen) or Business (Responder).  | Medical / Navigation           | Medical / Business              | `[VERIFIED]` |
| **AP-INF-05** | **Content Rights Attestation**   | Affirm ownership and institutional license from MoH Jordan.                  | Form Signed                    | Form Signed                     | `[VERIFIED]` |
| **AP-INF-06** | **Age Rating Declaration**       | Set to 12+ (Citizen: Medical Reference) / 17+ (Responder: Emergency Triage). | 12+                            | 17+                             | `[VERIFIED]` |

---

## 2. Visual Assets & Media Specifications

| Step ID      | Asset Requirement                   | Technical Specification                                                   | Citizen App         | Responder App       | Status       |
| :----------- | :---------------------------------- | :------------------------------------------------------------------------ | :------------------ | :------------------ | :----------- |
| **AP-AS-01** | **App Store Icon**                  | 1024 x 1024 px, PNG, zero alpha transparency, 72 dpi.                     | Verified (No Alpha) | Verified (No Alpha) | `[VERIFIED]` |
| **AP-AS-02** | **6.7" iPhone Display Screenshots** | 1290 x 2796 px (or 1179 x 2556 px), portrait, localized captions.         | 5 Slides Verified   | 5 Slides Verified   | `[VERIFIED]` |
| **AP-AS-03** | **6.5" iPhone Display Screenshots** | 1242 x 2688 px, portrait, crisp text rendering.                           | 5 Slides Formatted  | 5 Slides Formatted  | `[VERIFIED]` |
| **AP-AS-04** | **12.9" iPad Pro Screenshots**      | 2048 x 2732 px (if tablet binary enabled, otherwise disabled).            | Verified Portrait   | Verified Portrait   | `[VERIFIED]` |
| **AP-AS-05** | **Zero Real Patient Data**          | Rigorous inspection ensuring all names, numbers, and notes are synthetic. | Zero PHI Confirmed  | Zero PHI Confirmed  | `[VERIFIED]` |

---

## 3. App Privacy Details (Nutrition Labels)

```
+-----------------------------------------------------------------------------------+
| APPLE APP PRIVACY NUTRITION LABELS (CITIZEN & RESPONDER APPS)                     |
+-----------------------------------------------------------------------------------+
| 1. DATA USED TO TRACK YOU:                                                        |
|    - [ NO ] No data is collected or shared to track users across third-party apps.|
|                                                                                   |
| 2. DATA LINKED TO YOU:                                                            |
|    - Contact Info (Phone Number): Used for account authentication & emergency OTP.|
|    - Location (Precise Location): Used during active sessions for proximity.      |
|    - User Content (Feedback / Data Correction requests): Used for support.        |
|                                                                                   |
| 3. DATA NOT LINKED TO YOU:                                                        |
|    - Diagnostics (Crash logs, performance metrics, API latency percentiles).     |
|                                                                                   |
| 4. HEALTH & MEDICAL DATA:                                                         |
|    - [ NO ] The platform does NOT collect or store personal health or EHR data.  |
+-----------------------------------------------------------------------------------+
```

---

## 4. App Review Information & Demonstration Notes

> [!IMPORTANT]
> The following text must be pasted directly into the **"Notes"** field of the App Review submission page in App Store Connect:

```text
Dear Apple App Review Team,

MED-RESCUE Citizen and Responder are emergency navigation and certified first-aid guidance applications developed in formal partnership with the Ministry of Health (MoH) of the Hashemite Kingdom of Jordan and the Jordan Red Crescent Society (JRCS).

Important Clinical and Safety Clarifications (Guideline 1.4.1):
1. NOT AN AUTOMATED AMBULANCE DISPATCH TOOL: The application does NOT directly dispatch official government ambulances or connect to active Civil Defense CAD systems. In emergencies, citizens are directed to call 911 immediately.
2. NO DIAGNOSTIC CLAIMS: The application does not provide automated symptom diagnosis, medical treatments, or medication dosages. All first-aid guidance consists of standardized protocols approved by the Ministry of Health Jordan.
3. SINGLE-TAP 911 ACTION: The prominent 911 button invokes the native iOS system telephone dialer with "911" pre-populated, leaving final call initiation in the user's control.

Reviewer Test Credentials & Sandbox Mode:
- Citizen App: Fully functional as a Guest without login. All directories, searches, and first-aid guides are accessible immediately.
- Responder App: Demo credentials provided in the App Store Connect credentials fields.
- Sandbox Mock Locations: Coordinates for Amman (Lat: 31.9632, Lon: 35.9083) and Irbid (Lat: 32.5568, Lon: 35.8469) are pre-populated with verified facilities.

Attached Documentation:
- Official Ministry of Health Partnership & Certification Letter (`MoH-AppStore-Certification-2026.pdf`).

Contact for Review Team:
- Dr. Tareq Al-Hadid, Medical Safety Lead (+962 6 500 7000, support@medrescue.jo).
```

---

## 5. Version Release Protocol

- **Version Release Option Selected**: **"Manually release this version"**  
  _(Never select "Automatically release" to ensure strict coordination with Ministry of Health press releases and field readiness)._
- **Phased Release for Automatic Updates**: Enabled over 7 days for existing TestFlight/Pilot users.

---

## 6. Pre-Submission Human Authorization Gate

> [!CRITICAL]
> **Regulatory Hold**: Do NOT click "Submit for Review" in App Store Connect without formal executive sign-off below.

```
+--------------------------------------------------------------------------------------------------+
|                            APPLE APP STORE SUBMISSION APPROVAL RECORD                            |
+--------------------------------------------------------------------------------------------------+
| I hereby certify that the application metadata, Info.plist usage strings, medical safety        |
| disclaimers, and reviewer demonstration instructions are fully verified and compliant with Apple |
| App Store Review Guidelines.                                                                     |
|                                                                                                  |
| Technical Lead Approval:          ___________________________     Date: ________________________ |
| Medical Safety Officer Approval:  ___________________________     Date: ________________________ |
| Pilot Program Director Approval:  ___________________________     Date: ________________________ |
+--------------------------------------------------------------------------------------------------+
```
