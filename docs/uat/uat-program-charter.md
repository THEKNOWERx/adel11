# MED-RESCUE Jordan: User Acceptance Testing (UAT) Program Charter

**Mission-Critical Emergency Incident Management System for the Hashemite Kingdom of Jordan**

> **Document Status**: Official Testing Governance & Participant Protocol  
> **Release Target**: Version 1.0 (Controlled Simulation Pilot)  
> **Regulatory Alignment**: Hashemite Kingdom of Jordan Personal Data Protection Law (PDPL) No. 24 of 2023  
> **Safety Principle**: Controlled simulation mode only. No actual ambulance dispatch or real-world emergency interference. Zero collection of unnecessary medical or personal health data during UAT.

---

## 1. Executive Summary & Purpose

The MED-RESCUE User Acceptance Testing (UAT) Program provides structured, end-to-end operational verification across all five core stakeholder groups in Jordan: **Citizens**, **Certified Field Responders**, **Operations Dispatchers**, **Healthcare Facility Administrators**, and **Medical Content Reviewers**.

The primary objective is to evaluate usability, cognitive load under stress, linguistic clarity in both Arabic and English, accessibility compliance, and user comprehension of emergency system capabilities and safety boundaries.

```mermaid
graph TD
    subgraph "5 Testing Stakeholders"
        P1["Citizens (Amman, Zarqa, Irbid)"]
        P2["Certified Responders (Paramedics/EMTs)"]
        P3["Operations Dispatchers (Control Room)"]
        P4["Healthcare Facility Admins (ED/Hospitals)"]
        P5["Medical Content Reviewers (Physicians)"]
    end

    subgraph "9 Evaluation Dimensions"
        E1["Ease of Use (SUS >= 80)"]
        E2["Navigation Clarity"]
        E3["Arabic Readability (IBM Plex Sans)"]
        E4["English Usability"]
        E5["Accessibility (WCAG 2.1 AAA)"]
        E6["Map & Telemetry Usability"]
        E7["Emergency Workflow Clarity"]
        E8["Error Message Quality"]
        E9["Emergency Limitations Comprehension"]
    end

    P1 & P2 & P3 & P4 & P5 --> E1 & E2 & E3 & E4 & E5 & E6 & E7 & E8 & E9
    E1 & E2 & E3 & E4 & E5 & E6 & E7 & E8 & E9 --> Verdict["Evidence-Based Acceptance & Prioritized Backlog"]
```

---

## 2. Participant Recruitment & Demographic Stratification

To ensure the system reflects Jordan's socio-technical diversity, participants are recruited across diverse technical proficiencies, age groups, and Jordanian governorates:

| Stakeholder Group              | Sample Size ($N$) | Geographic Representation                           | Demographic & Professional Criteria                                                                                                                | Testing Platform                 |
| :----------------------------- | :---------------: | :-------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------- |
| **Citizens**                   |        30         | Amman ($15$), Zarqa ($8$), Irbid ($5$), Aqaba ($2$) | Diverse age groups ($18\text{--}72$), varying tech literacy, including non-technical users and users with visual/motor accessibility requirements. | Android / iOS Citizen Mobile App |
| **Certified Responders**       |        12         | Central ($6$), North ($4$), South ($2$)             | Certified EMTs/Paramedics affiliated with Jordan Red Crescent or accredited emergency medical response entities.                                   | Android Responder Mobile App     |
| **Operations Dispatchers**     |         6         | Amman Central Operations                            | Professional emergency dispatchers and triage coordinators with experience in CAD systems.                                                         | Desktop Web Operations Dashboard |
| **Healthcare Facility Admins** |         8         | Public, University, and Private Hospitals           | Emergency Department (ED) charge nurses, hospital triage directors, and facility operations managers.                                              | Desktop Web Operations Dashboard |
| **Medical Content Reviewers**  |         4         | Jordan Medical Syndicate / MOH                      | Board-certified emergency medicine physicians and resuscitation instructors.                                                                       | Desktop Web Operations Dashboard |
| **Total Cohort**               |      **60**       | **Nationwide Coverage**                             | **Cross-Functional & Representative**                                                                                                              | **Multi-Platform**               |

---

## 3. Privacy, Data Protection & Life-Safety Ethics (Jordan PDPL Compliance)

### 3.1 Strict Prohibition of Personal Health Information (PHI) Collection

Pursuant to Article 4 and Article 12 of Jordan's Personal Data Protection Law No. 24 of 2023, the UAT program enforces an absolute data minimization mandate:

- **Zero Collection of Real Medical Diagnoses**: Participants are strictly instructed **never** to enter actual patient medical histories, chronic disease records, or personal identifying medical details into test forms or incident reports.
- **Pre-Configured Synthetic Clinical Cards**: All testing scenarios provide standardized, synthetic patient profiles (e.g., "Synthetic Patient Alpha: 65yo male, simulated cardiac arrest scenario").
- **Feedback Form Data Isolation**: UAT evaluation forms record software usability metrics, timing data, and qualitative friction feedback. Under no circumstances do feedback forms store national identification numbers, real phone numbers, or health data.

### 3.2 Simulation Safety Barrier

- The testing environment runs on a dedicated staging cluster with `is_simulated = True` permanently locked.
- The interface displays persistent, unambiguous simulation banners:
  > **تنبيه: بيئة فحص واختبار تجريبية محكومة - لا يتم إرسال بلاغات حقيقية إلى الدفاع المدني**  
  > **NOTICE: Controlled Simulation Test Environment - No Real Ambulances Dispatched**
- Emergency calling actions are hard-wired in the test build to connect to a recorded automated testing trunk rather than the live Public Security Directorate 911 dispatch center.

---

## 4. Evaluation Dimensions & Quantitative Scoring Rubric

Each test scenario evaluates the interface against nine standardized dimensions using a 5-point Likert scale, complemented by task completion time and objective error metrics:

| Dimension Code | Evaluation Dimension           | Specific Focus Area in Jordan                                                                  | Target Quantitative Metric              |
| :------------- | :----------------------------- | :--------------------------------------------------------------------------------------------- | :-------------------------------------- |
| `DIM-01`       | **Ease of Use**                | Simplicity of layout, minimal clicks, cognitive effort under panic.                            | System Usability Scale (SUS) $\ge 80.0$ |
| `DIM-02`       | **Navigation Clarity**         | Information architecture, intuitive button placement, back-stack consistency.                  | Task Completion Rate $\ge 95\%$         |
| `DIM-03`       | **Arabic Readability**         | Font legibility (IBM Plex Sans Arabic), natural phrasing in Jordanian medical context.         | Average Likert Score $\ge 4.5 / 5.0$    |
| `DIM-04`       | **English Usability**          | Linguistic symmetry, clear medical terminology translation without truncation.                 | Average Likert Score $\ge 4.5 / 5.0$    |
| `DIM-05`       | **Accessibility**              | High contrast (WCAG AAA $\ge 7.0:1$), screen reader tags, touch target size $\ge 48\text{px}$. | Zero Accessibility Violations           |
| `DIM-06`       | **Map Usability**              | Smooth panning, distinct marker colors, clear differentiation of fresh vs stale telemetry.     | Average Likert Score $\ge 4.2 / 5.0$    |
| `DIM-07`       | **Emergency Workflow Clarity** | Zero ambiguity between direct 911 calling vs in-app reporting; clear cancellation path.        | Average Likert Score $\ge 4.8 / 5.0$    |
| `DIM-08`       | **Error Message Quality**      | Constructive, localized Jordanian phrasing; clear recovery advice; non-blaming tone.           | Zero unhandled error dialogs            |
| `DIM-09`       | **Limitations Comprehension**  | Accurate understanding that simulation mode does NOT guarantee physical arrival.               | $100\%$ comprehension rate              |

---

## 5. Evidence-Based Acceptance Governance

A feature or workflow is **strictly forbidden** from being marked as "Accepted" based on assumptions or self-declaration. Acceptance requires documented empirical evidence:

1. **Verifiable Session Logs**: Timestamped backend audit logs matching the test participant's session ID.
2. **Screen Recording / Observer Checklist**: Signed observer evaluation sheet noting exact time-on-task and hesitation points.
3. **Completed Standardized Survey**: Validated questionnaire completed by the participant without missing fields.
4. **Zero Unresolved P0/P1 Defects**: All critical and high-severity usability defects identified during the run must be formally resolved or mitigated before final acceptance sign-off.
