# Security Incident Response Plan

## 1. Incident Classification

Incidents are categorized by severity:

- **SEV-1 (Critical)**: Active breach of Tier 4 personal health data, unauthorized transmission of real dispatch signals, or complete unavailability of emergency lookup APIs.
- **SEV-2 (High)**: Impersonation of responder accounts, partial denial of service in a major governorate, or exposed credentials in a repository.
- **SEV-3 (Medium)**: Transient database failover, isolated non-critical component failure, or low-severity CVE identified in dependencies.
- **SEV-4 (Low)**: Minor non-exploitable anomaly or informational report.

## 2. Response Workflow

1. **Identification & Triage**: Security on-call paged; emergency war room opened within 15 minutes for SEV-1/SEV-2.
2. **Containment**:
   - Immediate revocation of compromised tokens or credentials.
   - Activation of emergency read-only mode if database integrity is questioned.
   - External dispatch firewall kill-switch engaged if rogue dispatch traffic is detected.
3. **Eradication & Remediation**: Root cause analysis, hotfix deployment via isolated CI pipeline.
4. **Notification**: Under Jordan PDPL, relevant supervisory authorities and affected data subjects must be notified within statutory deadlines if personal data is compromised.
5. **Post-Mortem**: Blameless retrospective completed within 72 hours; action items tracked in architecture backlog.
