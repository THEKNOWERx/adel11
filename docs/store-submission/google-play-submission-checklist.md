# Google Play Console Submission Checklist: MED-RESCUE

**Document ID**: `STORE-CHK-GPLAY-005`  
**Version**: 1.0.0  
**Applications Covered**: `jo.medrescue.citizen` & `jo.medrescue.responder`  
**Target Track**: Closed Testing (Pilot Staging) $\longrightarrow$ Production Release  
**Governance Requirement**: Explicit Human Operational Sign-Off Required Prior to Track Promotion

---

## 1. Application Setup & Sovereign Governance

| Step ID       | Verification Item                   | Specific Criteria                                                        | Citizen App            | Responder App            | Status       |
| :------------ | :---------------------------------- | :----------------------------------------------------------------------- | :--------------------- | :----------------------- | :----------- |
| **GP-SET-01** | **Package Identifier Verification** | Matches production applicationId configured in build scripts.            | `jo.medrescue.citizen` | `jo.medrescue.responder` | `[VERIFIED]` |
| **GP-SET-02** | **Play App Signing**                | Google Play App Signing key configured; upload keystores secured in KMS. | Upload Key Verified    | Upload Key Verified      | `[VERIFIED]` |
| **GP-SET-03** | **App Category & Classification**   | Primary: Medical / Secondary: Health & Navigation.                       | Medical                | Medical                  | `[VERIFIED]` |
| **GP-SET-04** | **Default Language Setting**        | Set to Arabic (ar) with English (en-US) secondary localization.          | Arabic (Primary)       | Arabic (Primary)         | `[VERIFIED]` |

---

## 2. Store Presence & Graphic Assets

| Step ID      | Asset Requirement          | Technical Specification                                               | Citizen App           | Responder App         | Status       |
| :----------- | :------------------------- | :-------------------------------------------------------------------- | :-------------------- | :-------------------- | :----------- |
| **GP-AS-01** | **High-Res App Icon**      | 512 x 512 px (or 1024x1024 px), 32-bit PNG, max 1MB.                  | Created (Navy/Teal)   | Created (Navy/Red)    | `[VERIFIED]` |
| **GP-AS-02** | **Feature Graphic**        | 1024 x 500 px, PNG/JPEG, no alpha, zero traumatic imagery.            | Formatted & Verified  | Formatted & Verified  | `[VERIFIED]` |
| **GP-AS-03** | **Phone Screenshots**      | Min 4 screenshots (1080 x 2400 px), bilingual banner captions.        | 5 Slides Verified     | 5 Slides Verified     | `[VERIFIED]` |
| **GP-AS-04** | **Zero Real Patient Data** | Screenshots audited to guarantee 100% synthetic mock names/locations. | Zero PHI Confirmed    | Zero PHI Confirmed    | `[VERIFIED]` |
| **GP-AS-05** | **Short Description**      | Maximum 80 characters, Arabic and English versions prepared.          | Configured ($\le 80$) | Configured ($\le 80$) | `[VERIFIED]` |
| **GP-AS-06** | **Full Description**       | Maximum 4,000 characters, includes mandatory 911 disclaimers.         | Configured            | Configured            | `[VERIFIED]` |

---

## 3. App Content & Policy Declarations

| Step ID       | Policy Form                   | Required Selection / Declaration                                           | Citizen App                                 | Responder App                               | Status       |
| :------------ | :---------------------------- | :------------------------------------------------------------------------- | :------------------------------------------ | :------------------------------------------ | :----------- |
| **GP-POL-01** | **Privacy Policy URL**        | Active HTTPS URL linking to Jordan PDPL compliant privacy policy.          | `https://medrescue.jo/legal/privacy-policy` | `https://medrescue.jo/legal/privacy-policy` | `[VERIFIED]` |
| **GP-POL-02** | **App Access Credentials**    | Test instructions provided for reviewers; full guest mode active.          | All functionality open                      | Staging reviewer demo OTP supplied          | `[VERIFIED]` |
| **GP-POL-03** | **Ads Declaration**           | Select: _"No, my app does not contain ads."_                               | No Ads                                      | No Ads                                      | `[VERIFIED]` |
| **GP-POL-04** | **Content Rating (IARC)**     | Complete questionnaire: Informational / Emergency / Medical references.    | Rated Everyone / 12+                        | Rated Everyone / 17+                        | `[VERIFIED]` |
| **GP-POL-05** | **Target Audience & Content** | Target age group selected: 18 and older (or 13+ with adult guidance).      | Configured                                  | Configured (Adults)                         | `[VERIFIED]` |
| **GP-POL-06** | **Data Safety Form**          | Accurate declarations: Location (ephemeral), Phone number, No Health Data. | Form Submitted                              | Form Submitted                              | `[VERIFIED]` |
| **GP-POL-07** | **Government Apps Form**      | Official authorization proof uploaded (MoH Jordan partnership letter).     | Documentation Attached                      | Documentation Attached                      | `[VERIFIED]` |
| **GP-POL-08** | **Health Apps Declaration**   | Categorized as Emergency Healthcare Navigation & Volunteer Coordination.   | Declaration Complete                        | Declaration Complete                        | `[VERIFIED]` |
| **GP-POL-09** | **Background Location Form**  | Detailed justification & YouTube video link demonstrating duty-bound use.  | N/A (Not used)                              | Form & Video URL Attached                   | `[VERIFIED]` |
| **GP-POL-10** | **Account Deletion Form**     | Link provided to web deletion portal and in-app deletion flow explained.   | `https://medrescue.jo/account/delete`       | `https://medrescue.jo/account/delete`       | `[VERIFIED]` |

---

## 4. Release Track Management & Phased Rollout Plan

```mermaid
flowchart LR
    AAB["Android App Bundle (.aab) Build"] --> INT["Internal Test Track (DevOps & QA)"]
    INT --> CLO["Closed Testing Track (Jordan Pilot Cohort)"]
    CLO --> GATE{"Human Operational Sign-Off Gate"}
    GATE -->|Approved| PROD["Production Track (Staged Rollout: 10% -> 25% -> 50% -> 100%)"]
    GATE -->|Blocked| REM["Remediation & Re-test"]
```

### Staged Rollout Guidelines:

1. **Day 1**: 10% of Jordan users in Pilot Zones (Amman & Irbid).
2. **Day 3**: 25% rollout monitoring Sentry crash rates and API latency.
3. **Day 5**: 50% rollout following zero clinical or safety complaints.
4. **Day 7**: 100% full release across all Jordanian governorates.

---

## 5. Pre-Submission Human Authorization Gate

> [!CRITICAL]
> **Regulatory Hold**: Do NOT submit to the Google Play Production Track without the physical or digital signatures below.

```
+--------------------------------------------------------------------------------------------------+
|                            GOOGLE PLAY SUBMISSION APPROVAL RECORD                                |
+--------------------------------------------------------------------------------------------------+
| I hereby certify that the application metadata, permissions, medical disclaimers, and data       |
| safety declarations are fully verified, accurate, and compliant with Google Play Policies and     |
| Jordan National Laws.                                                                            |
|                                                                                                  |
| Technical Lead Approval:          ___________________________     Date: ________________________ |
| Medical Safety Officer Approval:  ___________________________     Date: ________________________ |
| Pilot Program Director Approval:  ___________________________     Date: ________________________ |
+--------------------------------------------------------------------------------------------------+
```
