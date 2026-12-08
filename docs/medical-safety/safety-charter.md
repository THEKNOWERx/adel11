# MED-RESCUE Clinical Safety Charter

> **Primary Clinical Principle: Primum Non Nocere (First, Do No Harm)**

## 1. Safety Mandates & Boundaries

1. **Absolute Priority of National Emergency Services (911)**:
   - The platform must never delay or replace direct citizen contact with the **Civil Defense Directorate (911)** in life-threatening scenarios.
   - All emergency navigation flows must provide persistent, single-action 911 dialing.

2. **No Algorithmic Diagnosis**:
   - The system must not offer automated diagnoses, clinical likelihood percentages, or algorithmic symptom deductions.
   - All informational guidance must strictly adhere to MoH-certified and Red Crescent validated first-aid steps (e.g. recovery position, bleeding compression, CPR steps).

3. **No Medication Prescriptions**:
   - The platform will never suggest prescription medication, dosages, or drug substitutions.
   - Pharmacy navigation is strictly informational regarding operating hours and on-call status.

4. **Zero Live Dispatch Interference**:
   - Software under test or running in staging environments must never emit automated signals or simulated alerts to real-world CDD dispatch centres.
   - Live dispatch integration is governed by cryptographic hardware keys and supervisory approval.

## 2. Clinical Validation Protocol

Before any first-aid guide or triage pathway is deployed to production:

- **Medical Board Review**: Sign-off from a certified emergency physician registered with the Jordan Medical Association.
- **Linguistic Clarity**: Verification that both Arabic and English text uses clear, unambiguous language understandable by laypersons in high-stress situations.
- **Fail-Safe UI**: High contrast, minimal steps, no hidden buttons or confusing modal dialogs.
