# ADR-0004: Clinical Safety Guardrails and Emergency Dispatch System Boundaries

- **Status**: Accepted
- **Date**: 2026-11-18
- **Context**:
  Healthcare software carries severe patient safety implications. Software bugs, incorrect triage logic, automated algorithmic diagnosis, or unintended emergency dispatches can endanger human lives or overwhelm national emergency dispatch infrastructure (Civil Defense Directorate - 911).

- **Decision**:
  1. **Strictly Non-Diagnostic**: The platform explicitly disclaims diagnostic authority. All first-aid guidance must be based solely on internationally accepted and Ministry of Health (MoH) Jordan approved first-aid protocols.
  2. **Prominent 911 Direct Dialing**: Every emergency screen in the citizen application must feature a high-visibility, single-tap call mechanism to Jordan's National Emergency Number (911).
  3. **Zero Automated Medication / Prescription Advice**: The system will never recommend prescription drugs or dosages.
  4. **Strict Dispatch Mode Guardrails**:
     - Local dev, CI, and staging environments enforce `EMERGENCY_DISPATCH_MODE=mock`.
     - Connecting to live CDD/911 dispatch lines requires cryptographic mutual TLS, authorized MoH gateway credentials, and a physical kill-switch in the admin console.

- **Consequences**:
  - Eliminates liability from unauthorized clinical diagnosis.
  - Guarantees that testing and development cannot flood Jordanian emergency services with fake alarms.
