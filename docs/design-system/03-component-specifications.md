# MED-RESCUE — Component Specifications & Anatomy

**Status**: Official Specification  
**Scope**: Mobile (Citizen & Responder Apps) and Web (Operations Dashboard)

---

## 1. Buttons

Buttons communicate hierarchy clearly. During an emergency, button ambiguity can cost critical minutes.

```
+-----------------------------------------------------------------------------------+
|  1. EMERGENCY SOS BUTTON (Diameter: 88px)                                         |
|     [  (((  S O S  )))  ]  -> Solid Alert Red (#D32F2F), White Text, 88px Circle  |
|                                                                                   |
|  2. PRIMARY ACTION BUTTON (Height: 56px)                                          |
|     +-----------------------------------------------------------------------+     |
|     |     تأكيد طلب المساعدة الطارئة | Confirm Emergency Assistance          |     |
|     +-----------------------------------------------------------------------+     |
|     Solid Deep Navy (#0A2540) or Medical Teal (#0D9488), White Text, 16px Radius  |
|                                                                                   |
|  3. SECONDARY OUTLINE BUTTON (Height: 56px)                                       |
|     +-----------------------------------------------------------------------+     |
|     |     اتصال هاتفي مباشر (911) | Direct Phone Call (911)                 |     |
|     +-----------------------------------------------------------------------+     |
|     2px Border (#0A2540), Transparent Background, Deep Navy Text                  |
+-----------------------------------------------------------------------------------+
```

### 1.1 Emergency SOS Button

- **Role**: Immediate life-safety call for assistance.
- **Visuals**:
  - Circle: $88\text{ px} \times 88\text{ px}$.
  - Background: Solid Emergency Red (`#D32F2F`).
  - Pressed: Deep Red (`#9A0007`).
  - Elevation: `elevation.emergencyGlow`.
  - Icon / Text: Pure White (`#FFFFFF`), `emergencyHero` size ($44\text{ px}$), weight $800$.
- **Haptic Feedback**: Heavy impact haptic on press down; sustained gentle haptic vibration during the 3-second hold.
- **Accidental Touch Protection**: Requires continuous $3.0\text{-second}$ press-and-hold (or instant tap with a prominent $5\text{-second}$ cancellation grace drawer).

### 1.2 Primary Button

- **Height**: $56\text{ px}$.
- **Background**: Deep Navy (`#0A2540`) for general actions; Medical Teal (`#0D9488`) for positive/responder affirmative actions.
- **Corner Radius**: $16\text{ px}$ (`radii.lg`).
- **Typography**: $18\text{ px}$ Callout, weight $600$.

### 1.3 Destructive Button

- **Use Case**: Cancel incident, revoke authorization, delete profile.
- **Background**: Soft Red Tint (`#FEF2F2`) with Emergency Red Text (`#DC2626`), $1.5\text{ px}$ border.

---

## 2. Form Inputs & Phone Field

### 2.1 Jordan Mobile Phone Input (`+962`)

```
+-----------------------------------------------------------------------------------+
|  رقم الهاتف المحمول (الأردن) | Mobile Phone Number (Jordan)                        |
|  +--------+--------------------------------------------------------------------+  |
|  | [JO]   |                                                                    |  |
|  | +962 v |   7 9 1 2 3 4 5 6 7                                                |  |
|  +--------+--------------------------------------------------------------------+  |
|  رمز التحقق سيصل عبر رسالة نصية SMS قصيرة                                          |
+-----------------------------------------------------------------------------------+
```

- **Height**: $56\text{ px}$.
- **Fixed Prefix**: Jordan flag emoji + `+962` (non-editable prefix).
- **Masking & Format**: Auto-formats local input as `7X XXX XXXX`.
- **Validation**: Regex `^(77|78|79)\d{7}$`. Shows inline Arabic/English error text if invalid prefix or insufficient digits.

### 2.2 6-Digit OTP Box Input

- Six distinct $48\text{ px} \times 56\text{ px}$ rounded entry boxes with high contrast border ($2\text{ px}$).
- Auto-advances on keystroke, supports paste from clipboard, auto-submits on 6th digit.
- Direction-agnostic numeric entry (numbers render LTR in both Arabic and English modes).

---

## 3. Cards & Information Displays

### 3.1 Incident Emergency Card (Responder View)

```
+-----------------------------------------------------------------------------------+
| [ESI-1 حرج للغاية]              1.4 كم (4 دقائق)                 منذ دقيقتين      |
|                                                                                   |
| اشتباه أزمة قلبية وألم حاد في الصدر                                               |
| Suspected Cardiac Arrest / Severe Chest Pain                                      |
|                                                                                   |
| الموقع: عمان - ش. وصفي التل (الجاردنز) - قرب مجمع جبر التجاري                     |
|                                                                                   |
| [ قبول الاستجابة والانطلاق ]                           [ اتصال بمركز العمليات ]   |
+-----------------------------------------------------------------------------------+
```

- **Border Indicator**: $4\text{ px}$ solid vertical border on the leading edge (right side in Arabic RTL, left side in English LTR) color-coded by ESI triage level.
- **Key Information**: Triage badge, estimated distance/ETA, primary symptom, landmark address description.

### 3.2 Healthcare Facility Card (Citizen View)

- Displays facility name (Arabic & English), operational status badge (`24/7 مفتوح الآن` / `طوارئ مجهزة`), distance in km, direct phone call button, and one-tap turn-by-turn navigation.

---

## 4. Navigation Systems

### 4.1 Bottom Tab Bar (Mobile)

```
+-----------------------------------------------------------------------------------+
|     [الملف الشخصي]    [الإسعافات]      [ S O S ]       [خريطة الطوارئ]    [الرئيسية]    |
|        Profile        First Aid       Emergency           Map            Home     |
+-----------------------------------------------------------------------------------+
```

- **RTL Mirroring**: In Arabic mode, the visual flow begins from right to left (`الرئيسية` on far right, `الملف الشخصي` on far left).
- **Center Prominence**: The central Emergency SOS action elevates $16\text{ px}$ above the tab bar plane in solid Emergency Red (`#D32F2F`) for instantaneous thumb access.
- **Labeling**: Every tab icon is accompanied by explicit text in size `caption2` ($11\text{ px}$). Never icon-only.

### 4.2 Top App Bar (Header)

- $56\text{ px}$ mobile height.
- Leading: Back button (automatically mirrors: points right `→` in Arabic RTL, points left `←` in English LTR).
- Center: Screen title in `title2` ($20\text{ px}$), weight $600$.
- Trailing: Direct call 911 shortcut pill or language toggle (`AR` / `EN`).

---

## 5. Modals & Bottom Sheets

### 5.1 Emergency Dispatch Confirmation Sheet

- Draggable bottom sheet with $24\text{ px}$ top radius.
- Displays emergency category (e.g., Cardiac, Heavy Bleeding), detected GPS location on a micro-map, and a clear $5\text{-second}$ countdown with an prominent **"إلغاء الطلب (Cancel)"** button to prevent accidental dispatches.
- Non-dismissible by clicking outside to prevent accidental loss of state.

---

## 6. Feedback States (Loading, Error, Empty)

### 6.1 Loading States

- **Skeleton Screens**: Content-shaped shimmer placeholders rather than generic centered spinning wheels. Prevents visual disorientation.
- **Pulse Metronome**: For CPR guidance, a calm linear visual pulse expanding at exactly 100–120 beats per minute.

### 6.2 Error & Disconnection States

```
+-----------------------------------------------------------------------------------+
| [!] تنبيه: لا يتوفر اتصال بالإنترنت.                                              |
| تم تفعيل وضع الطوارئ المحلي. إرشادات الإسعاف والاتصال الهاتفي بـ 911 متاحة دائماً. |
| [ إعادة المحاولة ]                                              [ اتصال بـ 911 ]   |
+-----------------------------------------------------------------------------------+
```

- Persistent, high-contrast banner at the top of the viewport when network drops.
- Always provides a 1-tap fallback to direct telephone dialing (`tel:911`).

### 6.3 Empty States

- Reassuring, clear illustrations and supportive text (e.g., _"لا توجد بلاغات طوارئ نشطة في نطاقك الجغرافي حالياً"_ / _"No active incidents in your immediate radius"_).
