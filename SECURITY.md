# Security Policy: MED-RESCUE

## 1. Security Overview & Commitment

MED-RESCUE provides medical emergency and healthcare navigation services. Because this platform handles sensitive healthcare facility data, location telemetry, and critical responder coordination, **security, privacy, and system integrity are foundational requirements.**

We enforce strict data minimization, role-based access control (RBAC), and compliance with the **Jordan Personal Data Protection Law (PDPL)** and international healthcare cybersecurity standards.

---

## 2. Reporting a Security Vulnerability

We value the security community and welcome vulnerability reports. If you discover a security vulnerability or medical safety boundary breach in MED-RESCUE, please notify us immediately through coordinated disclosure:

- **Security Team Email**: `security@med-rescue.jo` (Mock contact for dev foundation)
- **Response Window**: Initial response within 24 hours; status updates within 72 hours.
- **PGP Key**: Accessible via security portal / keyserver.

### Please Do Not:

- Disclose vulnerability details publicly until a fix has been validated and deployed.
- Access, modify, or download real user or patient data during security testing.
- Perform denial-of-service (DoS/DDoS) attacks or degrade active healthcare communication channels.
- Attempt social engineering or physical attacks against medical dispatch staff.

---

## 3. Core Security Guardrails

### A. Medical Data Protection & Confidentiality

- **Jordan PDPL Compliance**: Personal health information (PHI) and location traces must be encrypted at rest (AES-256) and in transit (TLS 1.3).
- **Ephemeral Geolocation**: Citizen location data during emergency navigation must be retained only for the duration of the navigation session and anonymized thereafter.
- **Zero Mock Dispatch in Live Environments**: Dispatch integrations are strictly fenced with mock switches to prevent false alarm propagation.

### B. Secrets & Credential Management

- No production credentials, database passwords, private keys, or API tokens may be committed to this repository.
- Automated secret scanning (Gitleaks, GitHub Secret Scanning) is enforced in CI workflows.
- Pull requests violating credential safety will be rejected automatically.

### C. Dependency Auditing

- Automated dependency scanning (`npm audit`, `pip-audit`, Dependabot) runs on every Pull Request.
- Vulnerable dependencies with high or critical CVE ratings must be remediated prior to staging deployment.

### D. Authentication & Access Control

- JWT tokens with short time-to-live (TTL) and cryptographic signing.
- Strict Role-Based Access Control (Citizen, Verified Responder, Medical Dispatcher, System Admin).
- Responder credentials must be verified against official health authority registries before activation.
