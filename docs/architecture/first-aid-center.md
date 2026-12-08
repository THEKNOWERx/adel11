# MED-RESCUE First Aid Center & Clinical Content Review System

## 1. System Overview

The **MED-RESCUE First Aid Center** provides life-saving, bilingual emergency first-aid protocols designed for high-stress bystander situations in Jordan. The system operates under strict clinical governance to guarantee that no unreviewed, fabricated, or hazardous medical advice can reach the public.

```mermaid
flowchart TD
    A[Author Clinical Protocol: Draft] --> B{Safety Linter}
    B -- Contains Medication Dosages --> C[REJECT: Forbidden Pharmacology]
    B -- Non-Pharmacological Protocol --> D[Submit for Clinical Review]
    D --> E{Accredited Medical Reviewer: JMA Certified}
    E -- Request Changes --> A
    E -- Reject --> F[Status: ARCHIVED]
    E -- Formal Sign-off --> G[Status: APPROVED]
    G --> H[Publication Gateway]
    H --> I[Status: PUBLISHED + ContentVersion Created]
    I --> J[Production Mobile App & Offline Bundle]
```

---

## 2. The 10 Clinical Emergency Categories

The First Aid Center classifies all protocols into ten standardized emergency categories aligned with the **Jordan Civil Defense Directorate** and international resuscitation councils:

| #   | Category Code        | Category Name (Arabic)              | Category Name (English)                | Focus Area                                                 |
| --- | -------------------- | ----------------------------------- | -------------------------------------- | ---------------------------------------------------------- |
| 1   | `cpr-cardiac`        | الإنعاش القلبي وحالات القلب الطارئة | CPR & Cardiac Emergencies              | Adult/Pediatric CPR, AED deployment                        |
| 2   | `choking`            | الاختناق وانسداد مجرى الهواء        | Choking & Airway Obstruction           | Heimlich maneuver, back blows                              |
| 3   | `severe-bleeding`    | النزيف الشديد والسيطرة على الجروح   | Severe Bleeding & Hemorrhage           | Direct pressure, commercial tourniquets                    |
| 4   | `burns`              | الحروق والسمط الحراري               | Burns & Thermal Injuries               | 20-min tap water cooling, non-adherent dressing            |
| 5   | `fractures`          | الكسور والإصابات العظمية            | Fractures & Musculoskeletal Trauma     | In-line splinting, joint immobilization                    |
| 6   | `seizures`           | النوبات والتشنجات العصبية           | Seizures & Convulsions                 | Hazard clearance, head cushioning, recovery position       |
| 7   | `allergic-reactions` | الحساسية المفرطة والصدمة التأقية    | Allergic Reactions & Anaphylaxis       | Epipen autoinjector assistance, leg elevation              |
| 8   | `stroke-warning`     | السكتة الدماغية وعلامات FAST        | Stroke Warning Signs (FAST)            | Face, Arm, Speech, Time recognition                        |
| 9   | `unconsciousness`    | فقدان الوعي والإغماء                | Unconsciousness & Syncope              | Lateral recovery position, airway patenting                |
| 10  | `road-traffic`       | حوادث السير وسلامة العمود الفقري    | Road Traffic Incidents & Spinal Safety | Vehicle ignition cutoff, manual in-line head stabilization |

---

## 3. Content Architecture & Required Entity Fields

Every clinical protocol in MED-RESCUE strictly adheres to the schema below:

```mermaid
classDiagram
    class FirstAidArticle {
        +UUID id
        +String slug
        +String title_ar
        +String title_en
        +String summary_ar
        +String summary_en
        +String target_audience
        +String emergency_warning_ar
        +String emergency_warning_en
        +List approved_steps
        +List actions_to_avoid_ar
        +List actions_to_avoid_en
        +String escalation_instructions_ar
        +String escalation_instructions_en
        +List references_list
        +String review_status
        +Int current_version
        +Boolean is_published
        +DateTime last_reviewed_at
        +UUID reviewed_by_id
    }
    class FirstAidStep {
        +Int step_number
        +String title_ar
        +String title_en
        +String instruction_ar
        +String instruction_en
        +String icon_name
        +Int time_seconds
    }
    class MedicalReviewer {
        +UUID id
        +String syndicate_id
        +String clinical_specialty
        +Boolean is_active_reviewer
    }
    class ContentVersion {
        +UUID id
        +Int version_number
        +String content_hash
        +String bundle_etag
        +String change_summary
    }
    FirstAidArticle *-- FirstAidStep
    FirstAidArticle --> MedicalReviewer
    FirstAidArticle *-- ContentVersion
```

---

## 4. Critical Medical Safety Guardrails

### 4.1 Strict Exclusion of Model Assumptions

- All baseline protocols originate from established resuscitation councils (**AHA**, **ERC**, **IFRC**, **Jordan Civil Defense**).
- No clinical instructions are generated based on unverified assumptions.

### 4.2 Zero Medication Dosages Rule

- **Mandate:** First aid protocols must remain non-pharmacological bystander emergency life support.
- **Enforcement:** The backend validation engine automatically scans drafts with `FORBIDDEN_DOSAGE_REGEX` to catch any medication quantities (e.g. `mg`, `mcg`, `ml`, `tablets`, `ملغ`). Submissions containing medication dosages are rejected immediately.

### 4.3 Zero Autonomous Diagnosis

- The platform does not diagnose medical conditions. It presents condition-specific stabilization protocols based on user-selected clinical signs.
- **Mandatory Disclaimers:** Every payload and mobile screen presents explicit bilingual legal and medical disclaimers emphasizing that protocols do not substitute for professional medical care and emergency dispatch.

---

## 5. Clinical Review Approval Workflow

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Author creates protocol draft
    DRAFT --> CLINICAL_REVIEW: Submitted by Supervisor
    CLINICAL_REVIEW --> DRAFT: Reviewer requests changes
    CLINICAL_REVIEW --> ARCHIVED: Reviewer rejects protocol
    CLINICAL_REVIEW --> APPROVED: JMA Certified Physician Approval
    APPROVED --> PUBLISHED: Publication Gateway (ContentVersion generated)
    PUBLISHED --> ARCHIVED: Superseded by new revision
    ARCHIVED --> [*]
```

- **Publication Gate:** The API service strictly enforces that only articles in `APPROVED` status can transition to `PUBLISHED`. Attempting to publish a `DRAFT` or `CLINICAL_REVIEW` article triggers a `BadRequestException`.
- **Production Isolation:** Citizen and responder endpoints (`GET /api/v1/first-aid/articles`) only query records with `review_status == 'PUBLISHED'` and `is_published == True`. Unapproved drafts are strictly unreachable.

---

## 6. Clinical Reviewer Governance & Syndicate Verification

### 6.1 Reviewer Account Lifecycle

Accreditation requires verified credentials from the **Jordan Medical Association (JMA)**:

1. **Registration (`PENDING_VERIFICATION`):** A physician registers their account with their official JMA Syndicate ID and clinical subspecialty.
2. **Administrative Verification (`VERIFIED`):** A system administrator verifies the physician's active standing against the official JMA syndicate registry, recording verification timestamp and administrative notes.
3. **Suspension & Revocation (`SUSPENDED` / `REVOKED`):** If a physician's license or syndicate standing changes, administrators can suspend or revoke their status immediately, instantly revoking review authority.

```mermaid
stateDiagram-v2
    [*] --> PENDING_VERIFICATION: Physician Registers (Syndicate ID + Specialty)
    PENDING_VERIFICATION --> VERIFIED: Admin confirms with Jordan Medical Association
    VERIFIED --> SUSPENDED: Temporary suspension pending license audit
    SUSPENDED --> VERIFIED: Reinstated
    VERIFIED --> REVOKED: License expired or credentials invalid
    SUSPENDED --> REVOKED: Terminated
    REVOKED --> [*]
```

### 6.2 Admin vs. Reviewer Separation of Duties

- **Role Isolation:** System administrators manage content workflows, author drafts, and schedule reviews, but **CANNOT conduct or bypass clinical reviews** unless they possess a separate verified `MedicalReviewer` credential.
- **Self-Approval Prohibition:** Even with administrator privileges, direct publication of `DRAFT` or `CLINICAL_REVIEW` protocols is strictly blocked at the service level.

---

## 7. Review Expiration & Automatic Sunsetting

### 7.1 Review Validity Period (`review_valid_until`)

- Clinical protocols carry an explicit validity period (default 365 days; configurable between 30 and 730 days).
- Upon approval, the reviewing physician's sign-off sets `review_valid_until = reviewed_at + valid_days`.

### 7.2 Multi-Layer Expiration Enforcement

1. **Publication Gate:** Attempting to publish an article whose review validity date has elapsed raises `BadRequestException` (`Clinical review has expired`).
2. **On-the-Fly Query Masking:** During public queries (`GET /api/v1/first-aid/articles`), any protocol with `review_valid_until <= now()` is automatically omitted from public results.
3. **Detail Endpoint Lockdown:** Direct slug lookup on an expired protocol immediately marks `review_status = 'REVIEW_EXPIRED'`, unpublishes the record, and returns `403 Forbidden`.
4. **Automated Expiration Sweep:** Background workers invoke `POST /api/v1/first-aid/articles/check-expirations` (`FirstAidService.check_and_expire_reviews`), which finds all expired active protocols, unpublishes them, marks status `REVIEW_EXPIRED`, and logs an append-only audit trail.

---

## 8. Version Rollback & Historical Snapshot Integrity

### 8.1 Snapshot Archiving (`content_snapshot`)

Every published version archives its complete canonical content in `content_versions.content_snapshot` (JSONB), including bilingual titles, warnings, steps, contraindications, and citations.

### 8.2 Safe Rollback Workflow

- **Reversion with Version Increment:** Rolling back restores the exact snapshot content from the historical target version while incrementing the version number (preserving unbroken audit history).
- **Mandatory Safety Rule:** A rolled-back protocol **resets to `DRAFT` status and is unpublished (`is_published = False`)**. Historical content cannot be re-published without undergoing fresh clinical review and approval.
- **Audit Logging:** Every rollback writes an immutable audit record containing the target version, actor ID, and clinical justification.

---

## 9. Mandatory Clinical References Guardrail

- **Zero Unreferenced Protocols:** Every first-aid protocol must include certified medical citations (AHA, ERC, ISBI, Jordan Civil Defense).
- **Validation Gates:**
  1. Draft creation rejects payloads with empty references (`BadRequestException`).
  2. Submission for review (`submit_for_clinical_review`) verifies non-empty citations.
  3. Physician review sign-off verifies references.
  4. Publication gate enforces reference presence before making content live.

---

## 10. Automated Test Coverage

The First Aid Center and Clinical Governance Module are verified by 13 comprehensive automated tests in `backend/tests/test_first_aid.py`:

- [x] **Categories Completeness:** All 10 required clinical categories initialized with correct ordering.
- [x] **Full Clinical Workflow:** `DRAFT` $\to$ `CLINICAL_REVIEW` $\to$ `APPROVED` $\to$ `PUBLISHED`.
- [x] **Medication Safety:** Immediate rejection of medication dosages and pharmacological prescriptions.
- [x] **Production Isolation:** Draft protocols are isolated from public mobile query results.
- [x] **Bilingual Search:** Filtering in normalized Arabic and English.
- [x] **Pre-seeded Protocols:** All 10 baseline emergency protocols verified and published.
- [x] **RBAC Security:** Citizen principals forbidden from authoring or reviewing clinical content.
- [x] **Unauthorized Approval:** Non-reviewers, unverified reviewers (`PENDING`), suspended, and revoked accounts cannot approve content.
- [x] **Admin Bypass Prevention:** Administrators cannot bypass clinical approval or self-publish unreviewed drafts.
- [x] **Expired Review Protection:** Outdated protocols cannot be published, are masked from public listings, and are swept to `REVIEW_EXPIRED`.
- [x] **Rejected Content Handling:** Rejected protocols are automatically moved to `ARCHIVED` and blocked from publishing.
- [x] **Version Rollback:** Rollback restores historical snapshot content, increments version, resets status to `DRAFT`, and mandates re-review.
- [x] **Missing References Rejection:** Protocols lacking accredited clinical citations are rejected at draft, review, and publication.
