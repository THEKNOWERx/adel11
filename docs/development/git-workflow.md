# Git Workflow, Branching & Commit Conventions

MED-RESCUE uses a trunk-based development model with short-lived feature branches, automated CI gating, and **Conventional Commits**.

---

## 1. Branch Naming Conventions

Branches must adhere to the pattern `<type>/<scope>-<short-description>`:

| Branch Type | Purpose                                        | Example                                 |
| :---------- | :--------------------------------------------- | :-------------------------------------- |
| `feat/`     | New functionality or user-facing feature       | `feat/citizen-emergency-call-button`    |
| `fix/`      | Bug fix                                        | `fix/postgis-coordinate-projection`     |
| `security/` | Security remediation or vulnerability patch    | `security/rotate-jwt-signing-secret`    |
| `safety/`   | Clinical safety or triage boundary adjustments | `safety/update-moh-firstaid-disclaimer` |
| `docs/`     | Documentation only                             | `docs/adr-0004-dispatch-boundaries`     |
| `refactor/` | Code refactoring without behavior change       | `refactor/shared-types-organization`    |
| `chore/`    | Tooling, dependencies, or CI updates           | `chore/update-ruff-target-version`      |

---

## 2. Conventional Commit Standards

All commit messages must follow the [Conventional Commits v1.0.0](https://www.conventionalcommits.org/) specification:

```
<type>(<scope>): <short imperative description>

[optional body explaining motivation and medical/security impact]

[optional footer(s) such as Closes #123 or BREAKING CHANGE]
```

### Valid Types:

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation changes
- `style`: Formatting, missing semi-colons (no code changes)
- `refactor`: Refactoring production code
- `test`: Adding or refactoring tests
- `security`: Security patches, audit fixes, dependency security updates
- `safety`: Clinical safety, disclaimer, or medical protocol updates
- `chore`: Build tasks, package updates, CI workflows

### Valid Scopes:

- `citizen`: Citizen mobile application
- `responder`: Responder mobile application
- `admin`: Admin dashboard web application
- `backend`: FastAPI backend and services
- `db`: Database schemas, migrations, PostGIS indexes
- `shared-types`: `@med-rescue/shared-types`
- `api-client`: `@med-rescue/api-client`
- `design-tokens`: `@med-rescue/design-tokens`
- `validation`: `@med-rescue/validation`
- `infra`: Docker, Kubernetes, CI/CD

### Example Commits:

```
feat(backend): add PostGIS spatial index on facility coordinates
fix(validation): correct Jordan latitude bounding box check
safety(citizen): ensure 911 quick-dial remains visible on low battery
docs(architecture): add ADR-0004 covering emergency dispatch barriers
```

---

## 3. Pull Request (PR) Requirements

Before a PR can be merged to `main`:

1. **Automated CI Passing**: All linting, strict type checks, and pytest/unit tests must succeed.
2. **Security Gating**: Zero secret leaks detected and clean dependency vulnerability audit.
3. **Medical Safety Review**: Any PR touching triage guidelines, medical text, or dispatch boundaries requires explicit safety sign-off.
4. **Code Reviews**: At least one peer review approval.
5. **Clean Git History**: PRs must be squash-merged or rebased with conventional commit summary.
