# MED-RESCUE: User Journey Maps & Arabic-First Usability

This document details the user journey maps for primary personas, with specialized guidelines for high-stress emergency interaction, Arabic-first UX, and offline resilience.

---

## 1. Journey 1: Acute Medical Emergency (Citizen / Bystander)

### Context & Persona

- **User**: Umm Ahmad (48 years old), residing in Tabarbour, Amman.
- **Scenario**: Her elderly father exhibits acute severe chest pain and breathlessness. She is terrified, under extreme psychological stress, and her cellular connection fluctuates between 3G and 4G.

```mermaid
flowchart TD
    Phase1["1. Discovery & Entry\n(Immediate Relief)"] --> Phase2["2. Triage & Decision\n(Zero Friction)"]
    Phase2 --> Phase3["3. Active Emergency Mode\n(Reassurance & Tracking)"]
    Phase3 --> Phase4["4. On-Scene Arrival\n(Handover & Resolution)"]

    subgraph Step1["Phase 1: Entry"]
        P1_1["Opens MED-RESCUE\n(Loads in < 1.2s offline)"]
        P1_2["Prominent Red Banner:\n'اتصل بالدفاع المدني 911 فورا'"]
        P1_3["Two Large Choices:\n[1] أقرب طوارئ وصيدلية\n[2] طلب مسعف قريب"]
    end

    subgraph Step2["Phase 2: Action"]
        P2_1["Taps 'طلب مسعف قريب'"]
        P2_2["Automated GPS Lock\n(No typing needed)"]
        P2_3["Taps 'ألم حاد في الصدر / تنفس'"]
    end

    subgraph Step3["Phase 3: Coordination"]
        P3_1["Status Screen: 'جاري البحث...'\nAudio reassurance prompt"]
        P3_2["Volunteer Dr. Tariq accepts (1.2 km away)"]
        P3_3["Live ETA displayed: 'يصل خلال 4 دقائق'"]
        P3_4["First-Aid Steps: 'أجلس المصاب مرتاحا... لا تعطه سوائل'"]
    end

    subgraph Step4["Phase 4: Resolution"]
        P4_1["Dr. Tariq arrives on scene\nBegins CPR / Oxygen check"]
        P4_2["CDD Ambulance 104 arrives"]
        P4_3["Clinical Handover completed"]
        P4_4["GPS coordinates purged from device & server"]
    end

    Phase1 -.-> Step1
    Phase2 -.-> Step2
    Phase3 -.-> Step3
    Phase4 -.-> Step4
```

---

## 2. Journey 2: Proximity Alert & Field Response (Verified Responder)

### Context & Persona

- **User**: Dr. Tariq (31 years old), emergency resident physician living in Shmeisani, Amman.
- **Scenario**: Off-duty at home; receives a priority proximity alert for a choking infant 600 meters away.

```mermaid
flowchart TD
    StepA["1. Alert Receipt"] --> StepB["2. Decision & Route"] --> StepC["3. On-Scene Intervention"] --> StepD["4. Handover & Report"]

    subgraph P_Alert["Alert Receipt"]
        A1["Critical Audio Ringtone Bypasses Silent Mode"]
        A2["Arabic Notification: 'حالة طارئة: اختناق رضيع - 600 متر'"]
        A3["Countdown Timer: 30 seconds to accept"]
    end

    subgraph P_Route["Decision & Route"]
        B1["Taps 'قبول النداء' (Accept Call)"]
        B2["Native Road Navigation launches automatically"]
        B3["Real-time coordinates streamed to citizen map"]
    end

    subgraph P_Intervention["On-Scene Care"]
        C1["Taps 'وصلت للموقع' upon arrival"]
        C2["Executes back blows / chest thrusts (Heimlich for infant)"]
        C3["Foreign object cleared; infant breathing resumes"]
    end

    subgraph P_Handover["Handover"]
        D1["Civil Defense Paramedic Crew arrives on scene"]
        D2["Dr. Tariq reports vitals and intervention"]
        D3["Taps 'تم التسليم للدفاع المدني 911'"]
        D4["Incident closed; Dr. Tariq returns to Available state"]
    end

    StepA -.-> P_Alert
    StepB -.-> P_Route
    StepC -.-> P_Intervention
    StepD -.-> P_Handover
```

---

## 3. Journey 3: Operations Dispatcher Monitoring & Escalation

### Context & Persona

- **User**: Farah (Dispatcher on 12-hour night shift at Central Operations).
- **Scenario**: Severe multi-vehicle collision reported near Al-Hasa on the Desert Highway (Tafilah Governorate). Zero volunteer responders within a 15 km radius.

```mermaid
flowchart TD
    D1["Live Incident Map alerts with red flashing badge: INC-8821"]
    D2["System evaluates: Zero accredited responders within 15 km radius"]
    D3["90-second timeout triggered -> Automatic escalation flag raised"]
    D4["Farah clicks 'تصعيد هاتفي لعمليات الدفاع المدني 911'"]
    D5["Farah reads coordinates & vehicle count directly to CDD Dispatch Officer"]
    D6["Farah inputs CDD Dispatch Case Number: 'CDD-AMN-9844'"]
    D7["Incident status marked as ESCALATED_TO_CDD; Citizen app updated"]

    D1 --> D2 --> D3 --> D4 --> D5 --> D6 --> D7
```

---

## 4. Arabic-First Usability Requirements

### A. Right-to-Left (RTL) Layout Philosophy

1. **Natural Eye Scanning**: In Arabic, primary reading patterns move from top-right to bottom-left. Emergency quick-actions, navigation icons, and breadcrumb indicators must anchor at the **top-right**.
2. **Directional Symmetry**: Arrows, navigation carousels, and progress steps must invert automatically (`dir="rtl"`). Physical left/right coordinates are strictly prohibited in stylesheets.
3. **Typography**: Utilize **IBM Plex Sans Arabic** for all mobile and dashboard interfaces:
   - High legibility on low-resolution displays.
   - Distinct, well-differentiated diacritic marks and number glyphs.
   - Enhanced Arabic numerals: standard Arabic numerals (`1, 2, 3`) or Eastern Arabic numerals (`١, ٢, ٣`) configurable per user preference.

### B. Jordanian Cultural & Vernacular Terminology

| Generic Concept                 | Disallowed Literal Translation | Required Jordanian Healthcare Term |
| :------------------------------ | :----------------------------- | :--------------------------------- |
| **Emergency Ambulance Call**    | استدعاء سيارة إسعاف            | **الاتصال بالدفاع المدني (911)**   |
| **Emergency Room**              | غرفة الطوارئ                   | **قسم الإسعاف والطوارئ**           |
| **On-Call Night Pharmacy**      | صيدلية تحت الطلب               | **صيدلية مناوبة (24/7)**           |
| **Comprehensive Health Center** | مركز صحي كبير                  | **مركز صحي شامل**                  |
| **First-Aid Volunteer**         | متطوع طبي                      | **مسعف أولي معتمد**                |
| **Severe Chest Pain**           | ألم في القفص الصدري            | **ألم حاد في الصدر / اشتباه جلطة** |

---

## 5. High Cognitive Stress Design Mandates

During a medical emergency, cognitive bandwidth drops precipitously. Users experience tunnel vision, heightened anxiety, and reduced fine motor control:

1. **The "Two-Tap Rule"**:
   - Accessing direct **911** calling must require no more than **one tap** from any screen.
   - Initiating emergency navigation or volunteer assistance must require no more than **two taps**.
2. **Zero Form Walls**:
   - Never present multi-field forms, registration prompts, password requests, or CAPTCHAs during emergency flows.
3. **Touch Target Dimensions**:
   - Regular interactive elements: minimum 48×48 dp (`touchTargets.standardMinPx`).
   - Primary emergency action buttons: minimum 72×72 dp (`touchTargets.emergencyLargePx`).
4. **Color Contrast & Cognitive Semantics**:
   - Critical Emergency Action: `#D32F2F` (Alert Red, minimum WCAG AAA contrast of 7:1 against light background).
   - Medical Baseline / Safe Navigation: `#006699` (Jordanian Healthcare Blue).
   - Warnings & Diverts: `#F59E0B` (Amber).
   - Confirmations: `#10B981` (Emerald).
5. **Multi-Sensory Reassurance**:
   - Visual step icons combined with short, concise Arabic text strings.
   - Haptic feedback confirmation when emergency buttons are triggered to reassure trembling hands.
   - Optional clear audio playback in spoken Jordanian Arabic for critical first-aid instructions (e.g. CPR metronome rhythm at 110 bpm).
