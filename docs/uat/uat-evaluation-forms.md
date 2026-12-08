# MED-RESCUE Jordan: UAT Evaluation Forms & Rubrics

**Standardized Observation Checklists, Scoring Matrices, and Accessibility Rubrics**

> **Regulatory Compliance**: Jordan Personal Data Protection Law (PDPL) No. 24 of 2023  
> **Privacy Mandate**: These forms record user interface interactions and qualitative usability feedback only. **Do NOT record real patient medical histories, clinical diagnoses, or civil identification numbers.**

---

## 1. Standardized 9-Dimension Scoring Rubric

Each UAT test session is evaluated against the nine core dimensions using the standardized Likert scale ($1 = \text{Very Poor / Unacceptable}$ to $5 = \text{Exceptional / Production Ready}$):

| Score | Rating Level                     | Operational Meaning in Mission-Critical Context                                                                                |
| :---: | :------------------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| **1** | **Critical Defect / Unusable**   | User failed to complete task, encountered fatal error, experienced severe confusion, or violated life-safety safety protocols. |
| **2** | **Significant Friction**         | User completed task only with external prompting; high cognitive load; text difficult to read or confusing.                    |
| **3** | **Acceptable with Minor Issues** | User completed task independently but experienced minor hesitation, layout quirk, or sub-optimal wording.                      |
| **4** | **Good / Mission Ready**         | Task completed smoothly and quickly; layout clear; Arabic/English well-balanced; zero safety ambiguity.                        |
| **5** | **Flawless / Exemplary**         | Instant intuitive completion under panic conditions; perfect contrast and typography; exemplary accessibility.                 |

---

## 2. Participant Evaluation & Feedback Form

```markdown
================================================================================
MED-RESCUE JORDAN: USER ACCEPTANCE TESTING (UAT) EVALUATION FORM
================================================================================

Test Session ID : ____________________ Date: ____ / ____ / 2026
Participant Role : [ ] Citizen [ ] Responder [ ] Dispatcher [ ] Facility Admin [ ] Medical Reviewer
Governorate / Region : [ ] Amman [ ] Zarqa [ ] Irbid [ ] Aqaba [ ] Other: _______
Testing Device / OS : [ ] Android [ ] iOS [ ] Desktop Web Screen Size: _______
Primary Language Tested: [ ] Arabic (العربية) [ ] English

PRIVACY DECLARATION:
Under Jordan Personal Data Protection Law No. 24 of 2023, this session records software
usability metrics only. No personal medical records or diagnostic data are collected.
--------------------------------------------------------------------------------

PART A: SCENARIO EXECUTION & OBJECTIVE METRICS
Scenario ID Evaluated : [ ] CIT-01 [ ] CIT-02 [ ] CIT-03 [ ] CIT-04 [ ] CIT-05
[ ] RESP-01 [ ] RESP-02 [ ] RESP-03 [ ] RESP-04 [ ] RESP-05
[ ] DISP-01 [ ] DISP-02 [ ] DISP-03 [ ] DISP-04 [ ] DISP-05
[ ] HOSP-01 [ ] HOSP-02 [ ] HOSP-03 [ ] HOSP-04
[ ] MED-01 [ ] MED-02 [ ] MED-03 [ ] MED-04

Task Outcome : [ ] Pass (Independent) [ ] Pass (With Minor Hesitation) [ ] Fail (Incomplete)
Time-on-Task (seconds) : ________ seconds (Target: <= ______ s)
Number of Errors : ________ errors

---

PART B: 9-DIMENSION USABILITY SCORING (Rate 1 to 5)

1. Ease of Use (سهولة الاستخدام) [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
   - Did the interface feel straightforward under stress?
   - Notes: ____________________________________________________________________

2. Navigation Clarity (وضوح التنقل بين الشاشات) [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
   - Could you find key actions without searching or getting lost?
   - Notes: ____________________________________________________________________

3. Arabic Readability (وضوح القراءة باللغة العربية) [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
   - Was the IBM Plex Sans Arabic font legible, clear, and natural?
   - Were medical terms culturally appropriate for Jordan?
   - Notes: ____________________________________________________________________

4. English Usability (سهولة الاستخدام باللغة الإنجليزية) [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
   - Was English layout mirrored properly without text truncation?
   - Notes: ____________________________________________________________________

5. Accessibility & Touch Targets (إمكانية الوصول وحجم الأزرار) [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
   - Were buttons large enough to tap easily without mis-tapping?
   - Was color contrast sufficient in bright outdoor sunlight?
   - Notes: ____________________________________________________________________

6. Map & Telemetry Usability (سهولة استخدام الخريطة والموقع) [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
   - Were hospital pins and responder markers distinct and clear?
   - Did you notice any confusion between live vs stale locations?
   - Notes: ____________________________________________________________________

7. Emergency Workflow Clarity (وضوح مسار الطوارئ والبلاغ) [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
   - Was the path between 911 dialing and in-app reporting obvious?
   - Notes: ____________________________________________________________________

8. Error Message Quality (جودة وملاءمة رسائل التنبيه والخطأ) [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
   - Did error dialogs clearly explain how to fix the problem?
   - Notes: ____________________________________________________________________

9. Emergency Limitations Comprehension (فهم حدود النظام والخدمة) [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]
   - Did the user understand that this is a simulated pilot and NOT
     a replacement for calling 911 during real life-threatening events?
   - [ ] Yes, fully understood [ ] Partially understood [ ] Misunderstood
   - Notes: ____________________________________________________________________

---

PART C: QUALITATIVE USER FEEDBACK (Zero PHI / Technical Only)

1. What was the single most helpful feature on this screen?

   ***

2. What was the most frustrating or confusing element you encountered?

   ***

3. Did any wording sound unfamiliar, awkward, or culturally unnatural in Jordan?
   ***

Observer Signature: _______________________ Date: ____ / ____ / 2026
================================================================================
```

---

## 3. System Usability Scale (SUS) Template

The standardized 10-item System Usability Scale (Brooke, 1996) is administered at the end of each participant testing session:

|    #    | Question Statement (Bilingual Arabic / English)                                                                                                                      | Strongly Disagree (1) | Disagree (2) | Neutral (3) | Agree (4) | Strongly Agree (5) |
| :-----: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------: | :----------: | :---------: | :-------: | :----------------: |
| **Q1**  | أعتقد أنني سأستخدم هذا التطبيق بشكل متكرر عند الحاجة.<br>_I think that I would like to use this system frequently._                                                  |           1           |      2       |      3      |     4     |         5          |
| **Q2**  | وجدت التطبيق معقداً وغير ضروري في تفاصيله.<br>_I found the system unnecessarily complex._                                                                             |           1           |      2       |      3      |     4     |         5          |
| **Q3**  | أعتقد أن التطبيق كان سهل الاستخدام ومباشراً.<br>_I thought the system was easy to use._                                                                               |           1           |      2       |      3      |     4     |         5          |
| **Q4**  | أعتقد أنني سأحتاج إلى مساعدة شخص تقني لأتمكن من استخدامه.<br>_I think that I would need the support of a technical person to be able to use this system._            |           1           |      2       |      3      |     4     |         5          |
| **Q5**  | وجدت أن مختلف الوظائف في التطبيق كانت متناسقة ومترابطة بشكل جيد.<br>_I found the various functions in this system were well integrated._                             |           1           |      2       |      3      |     4     |         5          |
| **Q6**  | شعرت أن هناك الكثير من التناقضات وعدم الاتساق في التطبيق.<br>_I thought there was too much inconsistency in this system._                                            |           1           |      2       |      3      |     4     |         5          |
| **Q7**  | أعتقد أن معظم الناس في الأردن سيتعلمون استخدام هذا التطبيق بسرعة كبيرة.<br>_I would imagine that most people in Jordan would learn to use this system very quickly._ |           1           |      2       |      3      |     4     |         5          |
| **Q8**  | وجدت التطبيق مرهقاً ومربكاً في التعامل معه أثناء التوتر.<br>_I found the system very cumbersome to use under stress._                                                  |           1           |      2       |      3      |     4     |         5          |
| **Q9**  | شعرت بثقة تامة وأمان أثناء استخدام التطبيق.<br>_I felt very confident using the system._                                                                             |           1           |      2       |      3      |     4     |         5          |
| **Q10** | كان عليّ تعلم الكثير من الأشياء قبل أن أتمكن من استخدامه.<br>_I needed to learn a lot of things before I could get going with this system._                           |           1           |      2       |      3      |     4     |         5          |

### SUS Scoring Calculation Formula:

$$\text{Score} = \left( \sum_{i \in \{1,3,5,7,9\}} (R_i - 1) + \sum_{j \in \{2,4,6,8,10\}} (5 - R_j) \right) \times 2.5$$

- **Target Acceptance Benchmark**: $\ge 80.0$ (Grade A - Superior Usability for Mission-Critical Software).

---

## 4. Accessibility & Inclusive Usability Verification Sheet (WCAG 2.1 AAA)

| Inspection Point         | Accessibility Criteria                                                                                                 | Target Standard | Field Test Measurement Method                                 |     Pass / Fail      |
| :----------------------- | :--------------------------------------------------------------------------------------------------------------------- | :-------------- | :------------------------------------------------------------ | :------------------: |
| **Touch Target Size**    | Emergency triggers $\ge 88\text{px}$, all standard interactive buttons $\ge 48\text{px} \times 48\text{px}$.           | WCAG 2.5.5      | Digital caliper / Pixel ruler inspection on mobile viewports. | [ ] PASS<br>[ ] FAIL |
| **Contrast Ratio**       | Primary emergency buttons $\ge 7.0:1$ (AAA); standard body text $\ge 4.5:1$ (AA).                                      | WCAG 1.4.6      | Color contrast analyzer across Light and Dark themes.         | [ ] PASS<br>[ ] FAIL |
| **Screen Reader Labels** | All icons and touchable elements include localized `accessibilityLabel` and `accessibilityHint` in Arabic and English. | WCAG 1.1.1      | Tested with TalkBack (Android) and VoiceOver (iOS).           | [ ] PASS<br>[ ] FAIL |
| **Motion Sensitivity**   | Zero rapid flashing ($> 3\text{ Hz}$); respects device `prefers-reduced-motion` settings.                              | WCAG 2.3.3      | Visual frame-rate analysis during emergency alerts.           | [ ] PASS<br>[ ] FAIL |
| **RTL Layout Symmetry**  | Layouts mirror correctly for Arabic (`dir="rtl"`); back arrows and chevron indicators flip directions properly.        | BiDi Standard   | Visual layout inspection on Arabic locale devices.            | [ ] PASS<br>[ ] FAIL |

---

## 5. Formal Acceptance Decision Criteria

To determine whether a workflow or module is accepted for pilot deployment, the following quantitative gates must be satisfied:

```mermaid
graph TD
    Gate1["Gate 1: Task Completion Rate >= 95%"] --> Gate2["Gate 2: Average SUS Score >= 80.0"]
    Gate2 --> Gate3["Gate 3: Limitations Comprehension = 100%"]
    Gate3 --> Gate4["Gate 4: Zero Open P0 / P1 Defects"]
    Gate4 --> Pass["Formal Acceptance Sign-Off"]
```

1. **Task Completion Rate**: Must achieve $\ge 95.0\%$ across the cohort without observer intervention.
2. **System Usability Scale (SUS)**: Must achieve a composite score $\ge 80.0 / 100.0$.
3. **Emergency Limitations Comprehension**: Must achieve $100.0\%$ participant awareness that the system is a simulated prototype and does not replace official CDD 911 calling.
4. **Zero Open P0 / P1 Defects**: Any defect causing task failure, medical confusion, or accessibility violation blocks acceptance.
