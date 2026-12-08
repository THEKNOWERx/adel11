# MED-RESCUE — Accessibility & RTL Architecture

**Status**: Official Specification  
**Compliance Target**: WCAG 2.1 Level AA & AAA (Healthcare Emergency Profile)  
**Supported Locales**: Arabic (RTL, Primary) & English (LTR, Secondary)

---

## 1. Arabic Right-to-Left (RTL) Layout Rules

Arabic is a right-to-left script where text, layout reading order, and navigational momentum flow from right to left. MED-RESCUE strictly complies with bi-directional layout standards.

### 1.1 Structural Mirroring

- **Reading Order**: Eye scans from top-right to bottom-left. The most critical information or primary brand mark anchors at the top right.
- **Horizontal Stacks (`flex-direction: row`)**:
  - In Arabic (RTL): Elements flow from right to left (`flex-direction: row-reverse` or native RTL layout).
  - In English (LTR): Elements flow from left to right.
- **Margins & Paddings**:
  - Use logical properties: `paddingStart` and `paddingEnd` instead of physical `paddingLeft` / `paddingRight`.
  - Use `marginStart` and `marginEnd` instead of `marginLeft` / `marginRight`.

### 1.2 Icon Mirroring Rules

| Icon Type                     | Mirror in RTL?         | Reason & Example                                                   |
| ----------------------------- | ---------------------- | ------------------------------------------------------------------ |
| **Back / Forward Chevrons**   | **YES (Mirror)**       | Directional navigation. Back points `→` in Arabic, `←` in English. |
| **Progress Stepper Arrows**   | **YES (Mirror)**       | Shows advancement in the direction of reading.                     |
| **Medical Cross / Shield**    | **NO (Do Not Mirror)** | Symmetrical universal emblem.                                      |
| **Phone / Stethoscope Icons** | **NO (Do Not Mirror)** | Real-world physical objects.                                       |
| **Checkmarks & Close (X)**    | **NO (Do Not Mirror)** | Symmetrical universal glyphs.                                      |
| **Play / Pause / Metronome**  | **NO (Do Not Mirror)** | Media playback flows uniformly to the right worldwide.             |

### 1.3 Number and Phone Representation in Jordan

- In digital healthcare, **Western Arabic numerals** (`0, 1, 2, 3, 4, 5, 6, 7, 8, 9`) are the national standard across Jordan for medical telemetry, vital signs, and phone numbers to prevent transcription errors.
- **Phone Number Layout**: Phone numbers and country codes (`+962 7X XXX XXXX`) are rendered with explicit LTR directionality (`dir="ltr"`) within Arabic contexts to prevent parenthesis or plus sign inversion (e.g., `+962 79 123 4567`).

---

## 2. Emergency Stress-Mode Ergonomics

In an emergency, users experience adrenaline surges resulting in:

1. **Fine Motor Loss**: Difficulty hitting small buttons ($<40\text{ px}$).
2. **Hand Tremors**: Accidental taps on neighboring items.
3. **Tunnel Vision & Panic**: Inability to parse multi-column complex layouts.

### Ergonomic Defensive Mitigations:

1. **Oversized Hit Areas**: The primary SOS action is an $88\text{ px}$ circular button with an extra $12\text{ px}$ empty safety buffer around it.
2. **Single Primary Action Rule**: In emergency screens, only **ONE primary action** exists per viewport. All secondary options are visually subdued outlines.
3. **Cancellation Grace Drawer**: To mitigate fear of accidental calls, a $5\text{-second}$ visual countdown timer allows immediate, non-penalizing cancellation.
4. **Zero Dizzying Animations**: Rapid flashing or rotating visual animations are strictly forbidden. Only calm, breathing pulses ($1.5\text{-second}$ cycles) are permitted.

---

## 3. Screen Reader Architecture (VoiceOver & TalkBack)

Every interactive element is decorated with explicit bilingual accessibility labels.

### 3.1 Live Announcements for Emergency Updates

- When a responder accepts an emergency dispatch, screen readers immediately fire an assertive accessibility announcement (`accessibilityLiveRegion="assertive"`):
  - _Arabic_: _"تنبيه: تم قبول طلب النجدة. المسعف كابتن أحمد في الطريق إليك، وقت الوصول المتوقع 4 دقائق."_
  - _English_: _"Alert: Assistance request accepted. Paramedic Ahmad is en route, estimated arrival in 4 minutes."_

### 3.2 Accessibility Props Schema (React Native & Web)

```tsx
<Pressable
  accessible={true}
  accessibilityRole="button"
  accessibilityLabel={
    locale === 'ar'
      ? 'طلب نجدة طارئة. اضغط واستمر لمدة ثلاث ثوانٍ للإرسال الفوري'
      : 'Emergency SOS request. Press and hold for three seconds for immediate dispatch'
  }
  accessibilityHint={
    locale === 'ar'
      ? 'ينشئ بلاغ طوارئ مباشر ويحدد موقعك الجغرافي لأقرب مسعف'
      : 'Creates an emergency dispatch ticket and transmits your location to nearby responders'
  }
>
  {/* SOS Component Content */}
</Pressable>
```

---

## 4. Network Degradation & Offline UI

Emergency crises often coincide with power outages, cellular network congestion, or remote Jordanian desert terrain (Wadi Rum, Eastern Highway).

### 4.1 Offline Resiliency Hierarchy

1. **Cached Medical Content**: All first aid articles, CPR guidance, and trauma procedures are stored in SQLite / local cache at app install time.
2. **Offline Visual Banner**: A high-contrast yellow/black bar appears:
   - _Arabic_: _"وضع عدم الاتصال: الإسعافات الأولية متاحة محلياً. للاتصال بالدفاع المدني اضغط 911"_
   - _English_: _"Offline Mode: First aid is available locally. Tap 911 for direct telephone call."_
3. **Graceful Fallback**: If WebSocket or mobile network drops, the application displays an unmistakable, 1-tap dialer button opening native phone calling to Jordan Civil Defense (`tel:911`).
