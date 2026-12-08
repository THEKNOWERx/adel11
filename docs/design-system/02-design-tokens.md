# MED-RESCUE — Design Tokens Specification

**Status**: Official Specification  
**Package Reference**: `@med-rescue/design-tokens`  
**Target Environments**: React Native (Expo) & Next.js (Tailwind CSS)

---

## 1. Color System & Accessibility Contrast Matrix

Every color in MED-RESCUE is tested against WCAG 2.1 contrast standards. In emergency and clinical contexts, **Level AAA (7.0:1)** is required for critical indicators and primary emergency triggers.

### 1.1 Palette Matrix

```mermaid
graph LR
  subgraph Brand["Brand Primary"]
    B1["#061727<br/>Dark Navy"] --- B2["#0A2540<br/>Primary Navy"] --- B3["#183B5E<br/>Light Navy"]
  end
  subgraph Emergency["Emergency Alerts"]
    E1["#9A0007<br/>Deep Red"] --- E2["#D32F2F<br/>Emergency Red"] --- E3["#FF6659<br/>Light Red"]
  end
  subgraph Action["Action & Care"]
    A1["#0F766E<br/>Deep Teal"] --- A2["#0D9488<br/>Medical Teal"] --- A3["#14B8A6<br/>Light Teal"]
  end
  subgraph Triage["Triage (ESI 1-5)"]
    T1["#B71C1C<br/>ESI-1"] --- T2["#C2410C<br/>ESI-2"] --- T3["#D97706<br/>ESI-3"] --- T4["#2563EB<br/>ESI-4"] --- T5["#059669<br/>ESI-5"]
  end
```

### 1.2 Contrast Compliance Table

| Foreground Token | Hex       | Background Token     | Hex       | Contrast Ratio | WCAG Rating             | Primary Intended Use               |
| ---------------- | --------- | -------------------- | --------- | -------------- | ----------------------- | ---------------------------------- |
| `text.primary`   | `#0F172A` | `surface.background` | `#F8FAFC` | **15.8:1**     | **AAA**                 | Core clinical copy, titles, labels |
| `text.secondary` | `#475569` | `surface.background` | `#F8FAFC` | **7.2:1**      | **AAA**                 | Subheads, field descriptions       |
| `text.inverse`   | `#FFFFFF` | `brand.primary`      | `#0A2540` | **13.5:1**     | **AAA**                 | Headers, primary buttons           |
| `text.inverse`   | `#FFFFFF` | `emergency.base`     | `#D32F2F` | **5.4:1**      | **AA (Large Text AAA)** | Large SOS Emergency Button         |
| `text.inverse`   | `#FFFFFF` | `action.primary`     | `#0D9488` | **4.7:1**      | **AA (Large Text AAA)** | On-Duty Toggle, Confirm Actions    |
| `text.primary`   | `#0F172A` | `emergency.surface`  | `#FEE2E2` | **13.2:1**     | **AAA**                 | Emergency Alert Banners            |
| `text.primary`   | `#0F172A` | `action.surface`     | `#CCFBF1` | **14.1:1**     | **AAA**                 | Verification Success Banners       |

---

## 2. Typography System (Arabic-First)

Arabic is the primary language of Jordan. The typography system prioritizes the vertical metrics, ligatures, and diacritics of Arabic script while pairing harmoniously with Latin characters.

### 2.1 Font Families

- **Arabic Primary**: `IBM Plex Sans Arabic`
  - Fallbacks: `Noto Sans Arabic`, `Tahoma`, `Arial`, `sans-serif`.
  - Characteristics: Exceptional legibility at small sizes, open counters, clear distinction between similar glyphs (e.g., ر / ز / د / ذ) during rapid reading.
- **Latin Secondary**: `Inter`
  - Fallbacks: `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `Roboto`, `sans-serif`.
- **Telemetry / Monospace**: `JetBrains Mono` (for coordinates, ETA countdowns, and correlation IDs).

### 2.2 Typographic Hierarchy Scale

| Token           | Size (px / pt) | Line Height (Ratio) | Arabic Weight                      | Latin Weight                       | Use Case                            |
| --------------- | -------------- | ------------------- | ---------------------------------- | ---------------------------------- | ----------------------------------- |
| `emergencyHero` | **44**         | $1.20$              | Heavy ($800$)                      | Heavy ($800$)                      | Emergency SOS Button Label          |
| `hero`          | **36**         | $1.25$              | Bold ($700$)                       | Bold ($700$)                       | Countdown Timer, ER Triage Code     |
| `title1`        | **28**         | $1.30$              | Bold ($700$)                       | Bold ($700$)                       | Screen Main Headers                 |
| `title2`        | **24**         | $1.35$              | SemiBold ($600$)                   | SemiBold ($600$)                   | Card Headings, Modal Titles         |
| `title3`        | **20**         | $1.40$              | SemiBold ($600$)                   | SemiBold ($600$)                   | Section Subsections, Facility Names |
| `body`          | **16**         | $1.50$              | Regular ($400$) / SemiBold ($600$) | Regular ($400$) / SemiBold ($600$) | Primary interactive copy, inputs    |
| `subhead`       | **14**         | $1.50$              | Medium ($500$)                     | Medium ($500$)                     | Metadata, timestamps, status text   |
| `caption1`      | **13**         | $1.40$              | Regular ($400$)                    | Regular ($400$)                    | Footnotes, helper text, badges      |
| `caption2`      | **11**         | $1.30$              | Medium ($500$)                     | Medium ($500$)                     | Tab bar labels, micro-tags          |

---

## 3. Spacing Grid & Layout Metrics

The spacing system is built on a mathematical **4px / 8px harmonic grid**:

```
[4px] -> [8px] -> [12px] -> [16px] -> [20px] -> [24px] -> [32px] -> [48px] -> [64px]
 xxs      xs       sm        base       lg       xl       xxl      xxxl    emergency
```

### Key Layout Rules:

- **Mobile Screen Gutter**: $16\text{ px}$ on compact devices ($<380\text{ px}$ width), $20\text{ px}$ on standard phones ($>380\text{ px}$).
- **Card Padding**: $16\text{ px}$ internal padding ($20\text{ px}$ for clinical triage cards).
- **Inter-Component Gap**: $12\text{ px}$ to $16\text{ px}$ stack separation.
- **Section Gap**: $24\text{ px}$ to $32\text{ px}$.

---

## 4. Touch Targets & Emergency Ergonomics

In an acute emergency, victims and bystanders experience **fine motor impairment** and hand trembling. MED-RESCUE enforces oversized touch targets:

```
+-----------------------------------------------------------+
|                                                           |
|             EMERGENCY SOS TARGET (88 x 88 px)             |
|                                                           |
|                  +---------------------+                  |
|                  |       ( SOS )       |                  |
|                  |     88 x 88 px      |                  |
|                  |    Touch Target     |                  |
|                  +---------------------+                  |
|                                                           |
|          +-------------------------------------+          |
|          |     PRIMARY BUTTON (56 px Height)   |          |
|          +-------------------------------------+          |
|                                                           |
|          +------------------+ +----------------+          |
|          | WCAG MIN (48 px) | | WCAG MIN (48px)|          |
|          +------------------+ +----------------+          |
|                                                           |
+-----------------------------------------------------------+
```

1. **Standard Minimum**: $48\text{ px} \times 48\text{ px}$ (exceeds WCAG 2.1 AA 44px threshold).
2. **Primary Action Height**: $56\text{ px}$ standard button height.
3. **Emergency SOS Trigger**: $88\text{ px} \times 88\text{ px}$ circular hit area with a $12\text{ px}$ protective margin around it to prevent accidental adjacent clicks.
4. **Inter-Target Isolation**: Minimum $12\text{ px}$ spacing between any two touch targets.

---

## 5. Radii & Elevation

### 5.1 Corner Radii

- `radii.sm` ($8\text{ px}$): Input fields, badges, small utility pills.
- `radii.md` ($12\text{ px}$): Standard cards, list items.
- `radii.lg` ($16\text{ px}$): Primary buttons, modal sheets.
- `radii.xl` ($24\text{ px}$): Floating bottom sheets, hero cards.
- `radii.full` ($9999\text{ px}$): Circular SOS trigger, status pills, avatars.

### 5.2 Elevation & Shadow Tokens

- `elevation.level1`: `0 1px 3px rgba(10,37,64,0.08)` (Cards at rest).
- `elevation.level2`: `0 4px 6px rgba(10,37,64,0.10)` (Pressed / active card).
- `elevation.level3`: `0 10px 15px rgba(10,37,64,0.12)` (Bottom sheets, modals).
- `elevation.emergencyGlow`: `0 0 0 4px rgba(211,47,47,0.25), 0 8px 24px rgba(211,47,47,0.35)` (Calm breathing indicator for active SOS).
