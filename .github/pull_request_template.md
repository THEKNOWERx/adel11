## 1. Description & Context

<!-- Describe what this change accomplishes and link relevant issue/ADR -->

Fixes / Relates to: #

## 2. Type of Change

- [ ] `feat`: New feature
- [ ] `fix`: Bug fix
- [ ] `safety`: Medical safety / disclaimer / protocol update
- [ ] `security`: Security remediation or vulnerability patch
- [ ] `docs`: Documentation update / ADR
- [ ] `chore`: Tooling, CI, or dependency update

## 3. Medical Safety & Privacy Checklist (MANDATORY)

- [ ] **No Real Medical Data**: Confirmed no PHI or real citizen records are introduced.
- [ ] **No Unverified Dispatch**: Confirmed no code emits live dispatch signals to CDD/911.
- [ ] **Non-Diagnostic**: Changes do not introduce algorithmic diagnosis or unapproved guidance.
- [ ] **911 Call Accessibility**: Verified that 911 emergency access remains unhindered.
- [ ] **No Leaked Secrets**: Verified no API keys, private keys, or passwords in diff.
- [ ] **Localization**: Arabic (RTL) and English strings provided if UI is modified.

## 4. Verification & Testing

<!-- Describe commands executed to test this change locally -->

```bash
npm run typecheck
npm run format:check
cd backend && ruff check . && mypy app && pytest
```
