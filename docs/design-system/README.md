# MED-RESCUE — Design System & Mobile UX Architecture

**Platform**: MED-RESCUE (Smart Medical Emergency & Response Platform)  
**Context**: Hashemite Kingdom of Jordan (المملكة الأردنية الهاشمية)  
**Version**: 1.0.0  
**Design Package**: `@med-rescue/design-tokens`

---

## 1. Design System Overview

MED-RESCUE is an emergency-critical medical response platform built for acute stress situations, high-speed cognitive clarity, and bilingual Arabic-first accessibility in Jordan.

The design system unifies the visual language, touch ergonomics, and interaction behaviors across three distinct experiences:

1. **Citizen Mobile Experience** (`apps/citizen-mobile`): Urgent 1-tap SOS, micro-triage, medical facility mapping, offline-first first aid.
2. **Responder Mobile Experience** (`apps/responder-mobile`): On-duty readiness radar, priority dispatch queue, turn-by-turn routing with ER diversion awareness.
3. **Internal Operations Dashboard** (`apps/admin-dashboard`): Multi-governorate fleet coordination, CDD 911 dispatch ticket federation, accreditation management, immutable audit logs.

---

## 2. Design System Documentation Index

| Section                         | Document                                                                                                               | Key Highlights                                                                                                                                                                              |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **01. Brand & Identity**        | [01-brand-and-identity.md](file:///c:/Users/user/Desktop/adel/docs/design-system/01-brand-and-identity.md)             | Brand philosophy, Shield + Pulse + Crescent logomark, 1024x1024 app icon specifications, tone of voice.                                                                                     |
| **02. Design Tokens**           | [02-design-tokens.md](file:///c:/Users/user/Desktop/adel/docs/design-system/02-design-tokens.md)                       | Deep Navy, Medical Teal, Emergency Red, WCAG AAA contrast tables, IBM Plex Sans Arabic + Inter typographic scale, 4px/8px spatial grid, 48px/88px touch targets.                            |
| **03. Component Specs**         | [03-component-specifications.md](file:///c:/Users/user/Desktop/adel/docs/design-system/03-component-specifications.md) | Complete anatomy & state specifications for Buttons (SOS, Primary, Secondary), Jordan Phone Inputs (`+962`), Triage Cards, RTL Bottom Tabs, Modals, Skeleton Loaders, Error/Offline states. |
| **04. Experience Architecture** | [04-experience-architecture.md](file:///c:/Users/user/Desktop/adel/docs/design-system/04-experience-architecture.md)   | Complete UX flowcharts and screen blueprints for all 3 experiences (Citizen: 5 screens, Responder: 5 screens, Operations Admin: 6 screens).                                                 |
| **05. Accessibility & RTL**     | [05-accessibility-and-rtl.md](file:///c:/Users/user/Desktop/adel/docs/design-system/05-accessibility-and-rtl.md)       | Arabic RTL layout rules, icon mirroring guidelines, telephone & numeral formatting standards, stress-mode trembling hand design, TalkBack/VoiceOver bilingual screen reader announcements.  |

---

## 3. Core Design Principles

1. **Immediate Discoverability**: The primary life-safety action (SOS) is visible within $200\text{ ms}$ of screen launch and accessible via a single thumb tap.
2. **Calm Authority**: Deep navy structure, neutral surfaces, and clean typography prevent emotional agitation during acute medical trauma.
3. **Emergency Red Reservation**: Alert Red (`#D32F2F`) is strictly reserved for life-safety triggers and critical ESI-1/2 triage badges. It is never used for general buttons or decorative flourishes.
4. **Resilience & Offline Guarantee**: If cellular data drops or GPS accuracy is impaired, the interface immediately surfaces offline medical guidance and a 1-tap fallback dialer to Jordan Civil Defense (`tel:911`).
5. **Universal Accessibility (WCAG 2.1 AAA)**: Minimum $48\text{ px}$ interactive touch targets ($88\text{ px}$ for emergency triggers), $12\text{ px}$ safety isolation margins, and minimum $7.0:1$ contrast for emergency critical labels.
