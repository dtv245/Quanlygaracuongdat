# AI Software Project Memory

> Persistent source of truth for role-to-role handoffs. Never store secrets or raw credentials here.

## 1. Control

| Field | Value |
|---|---|
| Schema Version | 1 |
| Revision | 2 |
| Project | GaraPro |
| Repository Root | `/home/vumoi/Quanlygaracuongdat` |
| Execution Mode | `SCOPED_TASK` |
| Last Updated | `2026-12-30T07:09:31+07:00` |
| Current Phase | `13 — Code Review` |
| Active Role | `Code Reviewer` |
| Status | `READY_FOR_REVIEW` |
| Next Role | `Code Reviewer` |
| Next Action | Review the LAN QR access flow and confirm the mobile URL on a phone connected to the same Wi-Fi. |
| Handoff Sequence | 2 |

## 2. Project Snapshot

- **Problem:** GaraPro needs AI-assisted invoice and office tasks without paid external AI calls.
- **Users:** Gara staff and garage owner.
- **Goal:** Run supported AI tasks through an Ollama model on the garage's own PC.
- **Core Features:** Invoice image/PDF extraction, assistant tool calls, form filling, quote suggestions, debt reminder rewrites.
- **Technology:** TypeScript, Node.js, React, SQLite, Ollama local HTTP API. Target PC evidence supplied by user: Windows 10 Pro, Intel Core i3-10100, 16 GB RAM, no NVIDIA GPU reported.
- **Constraints:** AI request URL restricted to loopback; CPU only; one-time Ollama/model setup is required on the target PC; model is not bundled in installer.
- **Scope:** Replace paid provider calls in the app with local Ollama integration and update app settings and operator docs.
- **Out of Scope:** Installing Ollama/model on the garage PC, validating speed/accuracy with real invoices, or bundling model weights.
- **Repository Baseline:** Existing full-stack TypeScript app; relevant changes currently type-check. Full tests were not run in this task.

## 3. Current Delivery State

### Current Objective

- **Feature/Task ID:** MOBILE-QR-01
- **Objective:** Let signed-in staff open the GaraPro login page on a phone by scanning a QR code in the desktop header.
- **Acceptance Gate:** The header button shows a QR for a reachable same-LAN URL; only authenticated sessions can fetch LAN addresses; web build and server/web type checks pass.
- **Allowed Change Scope:** Authenticated LAN-address API, header QR modal and related integration.

### Phase Status

| Phase | Primary Owner | Allowed Active Roles | Status | Outputs / Evidence |
|---|---|---|---|---|
| 0. Project Understanding | Product Owner | Product Owner; Business Analyst; Tech Lead | `DONE` | Existing GaraPro repo and user request |
| 1. Business Analysis | Business Analyst | Business Analyst; Product Owner; QA / Tester | `NOT_APPLICABLE` | Narrow implementation request; existing behavior retained |
| 2. Domain Modeling | Software Architect | Software Architect; Business Analyst; Tech Lead; Database Engineer | `NOT_APPLICABLE` | No domain model change |
| 3. Database Design | Database Engineer | Database Engineer; Software Architect; Backend Developer | `NOT_APPLICABLE` | Existing settings JSON and AI usage table retained |
| 4. System Architecture | Software Architect | Software Architect; Tech Lead; Security Engineer; Database Engineer | `DONE` | Local-only server-to-Ollama integration |
| 5. API Design | Tech Lead | Tech Lead; Software Architect; Backend Developer; Frontend Developer; Security Engineer | `DONE` | Existing AI routes retained; local test route and config updated |
| 6. Project Structure | Tech Lead | Tech Lead; Software Architect; Backend Developer; Frontend Developer | `NOT_APPLICABLE` | Existing structure retained |
| 7. Backend Development | Backend Developer | Backend Developer; Tech Lead; Database Engineer; QA / Tester; Security Engineer; Code Reviewer | `READY_FOR_REVIEW` | Ollama adapter, tool calls, PDF rendering; server and tests type-check |
| 8. Frontend Development | Frontend Developer | Frontend Developer; Tech Lead; QA / Tester; Security Engineer; Code Reviewer | `READY_FOR_REVIEW` | Local AI settings and copy; web type-check |
| 9. Integration | Tech Lead | Tech Lead; Backend Developer; Frontend Developer; QA / Tester | `READY_FOR_REVIEW` | LAN address API, header QR modal, production web build, and server/web type checks passed; full suites NOT RUN |
| 10. Testing | QA / Tester | QA / Tester; Backend Developer; Frontend Developer; Tech Lead | `NOT_STARTED` | User did not ask to run tests in this pass |
| 11. Security Review | Security Engineer | Security Engineer; Software Architect; Backend Developer; Frontend Developer; Code Reviewer | `NOT_STARTED` | Local URL restriction implemented; independent review pending |
| 12. Performance Review | Tech Lead | Tech Lead; Database Engineer; Backend Developer; Frontend Developer; QA / Tester | `NOT_STARTED` | CPU speed on target PC not measured |
| 13. Code Review | Code Reviewer | Code Reviewer; Tech Lead; Security Engineer | `READY_FOR_REVIEW` | Mobile QR implementation handoff ready for review |
| 14. DevOps | DevOps Engineer | DevOps Engineer; Tech Lead; Security Engineer; QA / Tester | `NOT_STARTED` | Installer behavior with Ollama not verified |
| 15. Observability | DevOps Engineer | DevOps Engineer; Tech Lead; Backend Developer | `NOT_STARTED` | Existing AI usage records report zero cost |
| 16. Documentation | Tech Lead | Tech Lead; Product Owner; Backend Developer; Frontend Developer; Database Engineer; DevOps Engineer | `READY_FOR_REVIEW` | Setup docs and garage owner checklist updated |
| 17. Final Production Review | Code Reviewer | Code Reviewer; Product Owner; QA / Tester; Security Engineer; DevOps Engineer; Tech Lead | `NOT_STARTED` | Not production-ready |

### Feature / Task Board

| ID | Requirement IDs | Owner | Status | Evidence | Next Action |
|---|---|---|---|---|---|
| AI-LOCAL-01 | User request | Tech Lead | `READY_FOR_REVIEW` | Local adapter and UI; previous TypeScript checks passed | Review and validate target hardware |
| MOBILE-QR-01 | User request | Tech Lead | `READY_FOR_REVIEW` | Authenticated LAN API, desktop QR modal; build and server/web type checks passed | Review and manually open QR on a same-Wi-Fi phone |

## 4. Requirements and Scope

### In Scope

- Local Ollama as the only AI provider path, with loopback-only address validation.
- `qwen3-vl:4b` default model, image input, local PDF-to-image rendering and assistant tool calls.
- AI settings UI, zero-cost usage records, error handling, related docs and test mocks.

### Out of Scope

- Downloading/installing Ollama or its model on the garage PC.
- Confirming CPU inference speed or extraction accuracy on real garage invoices.
- Running unit/integration/E2E suites in this turn.

### Traceability

| Requirement / Story | Business Rule | Domain / Data | API / UI | Tests | Status |
|---|---|---|---|---|---|
| AI-LOCAL-01 | No paid external AI calls; local tasks remain usable | Existing AI settings and usage log | AI API and settings screen | Existing server/E2E tests updated and type-checked; execution pending | `READY_FOR_REVIEW` |
| MOBILE-QR-01 | QR opens the app login page over the garage LAN; normal account authentication still applies | No database changes | Authenticated `/api/dia-chi-mang`; desktop header QR modal | Web build and server/web type checks passed; test suites NOT RUN | `READY_FOR_REVIEW` |

## 5. Architecture and Data Snapshot

- **Architecture Style:** Existing local-first modular full-stack app; server calls Ollama over loopback HTTP and advertises same-LAN app URLs to signed-in users for QR access.
- **Modules / Boundaries:** `apps/server/src/khung/ai.ts` adapter; AI routes/services; `apps/web` settings and assistant; `packages/core` shared error/config rules.
- **Dependency Direction:** App services call local adapter; adapter owns Ollama protocol and PDF rendering.
- **Authentication / Authorization:** Existing authenticated/role-protected AI settings and task routes retained.
- **Data Model / Migration:** No migration; current settings and usage table retained, costs recorded as zero.
- **API / Integration Contract:** Ollama `/api/chat` and `/api/show`; configured URL must be loopback. Authenticated `/api/dia-chi-mang` returns app URLs built from filtered LAN IPv4 addresses and the configured HTTP port.
- **Deployment / Runtime:** Ollama and `qwen3-vl:4b` installed separately on target Windows PC; app bundle does not contain model files.

## 6. Decisions

| ID | Date | Owner | Decision | Reason / Evidence | Consequences | Supersedes |
|---|---|---|---|---|---|---|
| DEC-AI-LOCAL-01 | 2026-12-29 | Tech Lead | Use separately installed Ollama and default `qwen3-vl:4b` on the CPU-only garage PC | User requests no paid API; image handling needed for invoices; supplied PC has 16 GB RAM and no NVIDIA GPU reported | One-time model download and CPU latency must be checked on target machine | Prior Anthropic API integration |

## 7. Assumptions, Risks, and Blockers

### Assumptions

| ID | Assumption | Owner | Validation / Due | Status |
|---|---|---|---|---|
| ASM-AI-01 | Ollama can run the selected model acceptably on i3-10100 with 16 GB RAM | Tech Lead | Measure on garage PC after install | OPEN |

### Risks

| ID | Severity | Risk | Evidence | Mitigation | Owner | Status |
|---|---|---|---|---|---|---|
| RSK-AI-01 | Medium | CPU inference may be slow or invoice extraction may need correction | Target machine has no NVIDIA GPU reported; no live model run performed | Measure latency and test 20 representative invoices before operational rollout | Tech Lead | OPEN |
| RSK-AI-02 | Medium | PDF renderer/model path has only type-check evidence | PDF conversion implementation added; test suites not executed | Run targeted invoice tests and real PDF sample once authorized | QA / Tester | OPEN |

### Blockers

| ID | Blocker | Needed To Unblock | Owner | Status |
|---|---|---|---|---|
| BLK-AI-01 | Ollama/model not installed on garage PC | Install Ollama and pull model on target PC | Garage owner | OPEN |

## 8. Artifact Index

| Artifact | Path / URL | Owner | Status | Last Verified |
|---|---|---|---|---|
| Ollama adapter | `apps/server/src/khung/ai.ts` | Backend Developer | `READY_FOR_REVIEW` | `npx tsc --noEmit -p apps/server` |
| LAN URL API | `apps/server/src/duong/congKhai.ts` | Tech Lead | `READY_FOR_REVIEW` | `./node_modules/.bin/tsc --noEmit -p apps/server` |
| Phone QR modal | `apps/web/src/khung/HopMoDienThoai.tsx`, `apps/web/src/khung/Khung.tsx` | Frontend Developer | `READY_FOR_REVIEW` | `npm run build`; web TypeScript check |
| AI settings UI | `apps/web/src/man/caiDat/TroLyAi.tsx` | Frontend Developer | `READY_FOR_REVIEW` | `npx tsc --noEmit -p apps/web` |
| Garage setup checklist | `docs/VIEC_CHU_GARA.md` | Tech Lead | `READY_FOR_REVIEW` | 2026-12-29 |

## 9. Role Handoffs

### HOFF-0001 — Tech Lead → Code Reviewer

- **Timestamp:** 2026-12-29T14:03:42+07:00
- **From Role:** Tech Lead
- **To Role:** Code Reviewer
- **Phase:** 13 — Code Review
- **Status:** PAUSED
- **Objective:** Replace paid hosted AI calls with local Ollama for GaraPro tasks.
- **Inputs Read:** User's CPU-only PC screenshot and existing repository implementation.
- **Completed:** Added local Ollama chat/model checks, local PDF render-to-images, assistant tool execution, local settings UI, test fake updates and setup documentation.
- **Requirement IDs:** AI-LOCAL-01
- **Files and Artifacts:** `apps/server/src/khung/ai.ts`, `apps/server/src/duong/ai.ts`, `apps/server/src/nghiepVu/caiDat.ts`, `apps/server/src/nghiepVu/heThong.ts`, `apps/server/src/nghiepVu/troLy.ts`, `apps/web/src/man/caiDat/TroLyAi.tsx`, shared AI rules, related tests and docs.
- **Decisions:** DEC-AI-LOCAL-01
- **Assumptions:** ASM-AI-01
- **Verification:** `npx tsc --noEmit -p apps/server`, `apps/web`, `packages/core`, and `tests` all exited 0. Existing dev web at `http://127.0.0.1:5173/` returned HTTP 200. Full tests NOT RUN per task-session instruction.
- **Open Issues and Risks:** RSK-AI-01, RSK-AI-02; validate target hardware and local model output.
- **Blockers:** BLK-AI-01
- **Next Required Action:** Review implementation, then execute the relevant test suite and target-PC model check.
- **Acceptance Gate:** Independent review finds no blocking regression; tests and target runtime evidence are recorded separately.
- **Do Not Redo:** Four TypeScript project checks passed; do not rerun without changes.

### HOFF-0002 — Tech Lead → Code Reviewer

- **Timestamp:** 2026-12-30T07:09:31+07:00
- **From Role:** Tech Lead
- **To Role:** Code Reviewer
- **Phase:** 9 — Integration
- **Status:** DONE
- **Objective:** Add a desktop header action that shows a QR code to open the app login page from a phone on the same LAN.
- **Inputs Read:** Existing project memory, header layout, authenticated QR phone flow, LAN address helper, and project skill phase playbook.
- **Completed:** Added an authenticated LAN address endpoint and a desktop header modal with QR, address selection, same-Wi-Fi guidance, and unavailable-host warnings. Rebuilt the web app and restarted the live demo server on the LAN-bound configuration.
- **Requirement IDs:** MOBILE-QR-01
- **Files and Artifacts:** `apps/server/src/duong/congKhai.ts`, `apps/web/src/khung/HopMoDienThoai.tsx`, `apps/web/src/khung/Khung.tsx`.
- **Decisions:** DEC-MOBILE-QR-01
- **Assumptions:** QR is shown on desktop while phone access requires an existing account and same Wi-Fi.
- **Verification:** `npm run build` exited 0; `./node_modules/.bin/tsc --noEmit -p apps/server` and `./node_modules/.bin/tsc --noEmit -p apps/web` exited 0; server restarted on port 8088 with `GARAPRO_DIA_CHI=0.0.0.0`. Automated tests NOT RUN.
- **Open Issues and Risks:** Manual QR scan on a phone was not performed.
- **Blockers:** None.
- **Next Required Action:** Review the new endpoint and UI; manually scan the QR from a phone on the same Wi-Fi.
- **Acceptance Gate:** Reviewer confirms authenticated LAN URL exposure and the phone lands on the GaraPro login page.
- **Do Not Redo:** Web build and server/web type checks passed for this change; do not rerun without code changes.

## 10. Final Readiness

| Check | Status | Evidence / Exception |
|---|---|---|
| Requirements implemented and traced | `READY_FOR_REVIEW` | AI-LOCAL-01 implemented; review pending |
| Build successful | `PASS` | `npm run build` exited 0 |
| Tests successful | `NOT_STARTED` | NOT RUN in this task |
| API working | `READY_FOR_REVIEW` | Server restarted with authenticated LAN URL route; live route smoke check not run |
| Frontend working | `PASS` | Production web build exited 0 |
| Database migrations working | `NOT_APPLICABLE` | No schema changes |
| Authentication and authorization working | `NOT_STARTED` | Existing route behavior retained; regression suite not run |
| Validation and error handling working | `READY_FOR_REVIEW` | TypeScript passed; functional error tests not run |
| Security reviewed | `NOT_STARTED` | Loopback restriction implemented; independent review pending |
| Performance reviewed | `NOT_STARTED` | Target PC benchmark pending |
| No hardcoded secrets | `READY_FOR_REVIEW` | No provider key setting in new local UI; scan/review pending |
| Deployment and rollback working | `NOT_STARTED` | Installer not tested with Ollama |
| Observability ready | `NOT_STARTED` | Local usage stored with zero cost |
| Documentation complete | `READY_FOR_REVIEW` | Setup and owner checklist updated |
| No unresolved release-blocking defects | `NOT_STARTED` | Review pending |

**Production Verdict:** `NOT READY`

**Residual Risks / Approved Exceptions:** Target machine setup, latency and invoice accuracy remain unverified.
