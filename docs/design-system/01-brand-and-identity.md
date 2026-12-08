# MED-RESCUE — Brand Identity & Visual System

**Platform**: MED-RESCUE (Smart Medical Emergency & Response Platform)  
**Context**: Jordan (المملكة الأردنية الهاشمية)  
**Role**: Product Design & Mobile UX Architecture  
**Status**: Official Design Specification

---

## 1. Brand Philosophy & Purpose

MED-RESCUE is an emergency-critical medical navigation and clinical coordination platform. Unlike commercial consumer apps, MED-RESCUE is operated during life-threatening crises, high-stress acute medical episodes, and clinical responder dispatches.

### Brand Essence

- **Arabic Brand Title**: ميد-ريسكيو | المنصة الذكية للطوارئ الطبية والاستجابة السريعة
- **English Brand Title**: MED-RESCUE | Smart Medical Emergency & Response Platform
- **Motto / Tagline**:
  - _Arabic_: سرعة الاستجابة، أمان الرعاية (Speed of Response, Safety of Care)
  - _English_: Rapid Response, Trusted Care

### Core Brand Attributes

1. **Calm Authority & Trust**: Communicates absolute clinical competence and emotional stability when users are panicked.
2. **Zero Ambiguity**: Instant visual cognition. The primary emergency action must be understandable in less than 500 milliseconds.
3. **Inclusive Healthcare**: Designed for every Jordanian citizen and resident regardless of age, digital literacy, language proficiency, or physical tremor.
4. **Institutional Respect**: Harmonious with Jordan Civil Defense (CDD 911), the Ministry of Health, and the Jordan Medical Association.

---

## 2. Logo Concept & Geometric Construction

The MED-RESCUE logomark combines three foundational medical and emergency symbols into a single cohesive, universally recognizable emblem:

```
          .-----------------------.
         /       MED-RESCUE        \
        /      [ THE SHIELD ]       \
       |   Protection & Security     |
       |                             |
       |          +-----+            |
       |          |     |            |
       |    +-----+     +-----+      |
       |    |  EMERGENCY CROSS |      |
       |    +-----+     +-----+      |
       |          |     |            |
       |          +-----+            |
       |             \               |
       |   /\  /\  /\ \  /\  /\      |
       |  /  \/  \/  \ \/  \/  \     |
       |     [ CLINICAL PULSE ]      |
       |      Dynamic Vitality       |
        \                           /
         \     [ THE CRESCENT ]    /
          \    Regional Heritage  /
           '---------------------'
```

### Logo Symbol Components

1. **The Protective Shield (الدرع الواقي)**: The outer perimeter forms a gentle, rounded medical shield representing physical safety, patient advocacy, and defensive security.
2. **The Medical Cross & Crescent Synthesis (رمز الرعاية الطبية المشترك)**: Centered within the shield is an internationally recognized medical cross, subtended by an elegant crescent curve honoring the Jordanian and regional Red Crescent heritage.
3. **The Vitality Pulse Wave (خط النبض الحيوي)**: Crossing horizontally through the center of the emblem is a clinical electrocardiogram (ECG) pulse trace. The peak of the pulse aligns with the central axis of the cross, symbolizing active life support and urgent responsiveness.

### Clear Space & Minimum Sizing

- **Clear Space Boundary**: The logo must maintain a minimum clear margin equal to $X$ (where $X$ is the height of the letter "M" in the MED-RESCUE wordmark) on all four sides.
- **Minimum Digital Screen Size**:
  - Full Logomark + Wordmark: $140\text{ px}$ wide.
  - Standalone Emblem (Favicon / App Bar): $28\text{ px} \times 28\text{ px}$.
  - Primary SOS Trigger Button: $88\text{ px} \times 88\text{ px}$.

### Wordmark Typography

- **Latin Wordmark**: Inter Heavy / Bold ($700$ weight), uppercase `MED-RESCUE`, kerning $+1.5\text{ pt}$.
- **Arabic Wordmark**: IBM Plex Sans Arabic Bold ($700$ weight), `ميد-ريسكيو`.

---

## 3. App Icon Design

The mobile application icon represents the primary point of contact during an urgent scenario on a mobile device home screen.

```
+-----------------------------------------------------------+
|                                                           |
|     +-----------------------------------------------+     |
|     |                                               |     |
|     |               BACKGROUND LAYER:               |     |
|     |           Deep Navy Solid (#0A2540)           |     |
|     |                                               |     |
|     |             +-------------------+             |     |
|     |             |   SHADOW LAYER:   |             |     |
|     |             | Subtle 15% Shadow |             |     |
|     |             |                   |             |     |
|     |             |  EMBLEM LAYER:    |             |     |
|     |             |  Bright Medical   |             |     |
|     |             |  White (#FFFFFF)  |             |     |
|     |             |  + Emergency Red  |             |     |
|     |             |  Pulse Accent     |             |     |
|     |             +-------------------+             |     |
|     |                                               |     |
|     +-----------------------------------------------+     |
|                                                           |
+-----------------------------------------------------------+
```

### Master Grid & Export Specifications (1024 × 1024 px)

1. **Background Layer**:
   - Solid Deep Navy (`#0A2540`).
   - Zero distracting photographic textures or complex gradients. Ensures instant identification in bright direct Jordanian sunlight.
2. **Foreground Emblem**:
   - The Protective Medical Shield rendered in crisp Pure White (`#FFFFFF`).
   - The central heartbeat pulse wave is highlighted in Emergency Alert Red (`#D32F2F`) for rapid visual pop.
3. **Android Adaptive Icon**:
   - Foreground: Shield and Pulse centered in a $72\text{ dp}$ safe circle.
   - Background: Pure `#0A2540` canvas ($108\text{ dp} \times 108\text{ dp}$).
4. **iOS Liquid Retinal Standard**:
   - Crisp edge definition with $0\text{ px}$ pre-rendered rounded corners (system automatically applies the continuous squircle curve).

---

## 4. Brand Color Meaning & Hierarchy

| Color Role          | Hex Code  | Visual Sensation            | Clinical Purpose                                                                                                                       |
| ------------------- | --------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Primary Navy**    | `#0A2540` | Authority, Stability, Trust | Used for headers, brand bars, primary structural components, and high-readability text.                                                |
| **Emergency Red**   | `#D32F2F` | Critical Alert, Life Safety | **Strictly reserved** for emergency SOS actions, critical triage badges (ESI-1), and life-threatening alerts. Never used decoratively. |
| **Medical Teal**    | `#0D9488` | Care, Healing, Verification | Affirmative actions, responder on-duty state, successful verification badges, safe statuses.                                           |
| **Warning Amber**   | `#D97706` | Caution, Time Sensitivity   | ESI-3 urgent triage, cooldown timers, location permission warnings.                                                                    |
| **Neutral Surface** | `#F8FAFC` | Calm, Cleanliness, Space    | Background canvas reducing eye strain during high-stress scenarios.                                                                    |

---

## 5. Design Tone of Voice

- **Direct and Concise**: No verbose marketing jargon. In an emergency, every millisecond counts.
- **Empathetic and Calm**: Clear, step-by-step instructions (e.g., _"حافظ على هدوء المريض، النجدة في طريقها إليك"_ / _"Keep the patient calm, assistance is en route"_).
- **Authoritative & Verified**: All medical information explicitly states qualification source (e.g., _"معتمد سريرياً وفق إرشادات الإنعاش الأردنية"_ / _"Clinically approved per Jordan Resuscitation Guidelines"_).
