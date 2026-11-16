# Phase 7 Local Integration Execution Packet — Gemini Report 05 (Fix04: Complete Contracts and Independent Expectations)

**Date:** 2026-11-13  
**Author:** Gemini (Senior Integration Engineer)  
**Workspace:** `D:\VAB AI`  
**Target Revision:** `work/phase7/local-integration-execution-packet05/`  
**Execution Policy:** `DRY_RUN_ONLY` (Strictly Work-Owned / No Live Infrastructure)  
**Status:** COMPLETE / ALL CONTROLS & RESIDUAL WITNESSES VERIFIED

---

## 1. Executive Summary

In response to [Codex Verdict 04](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_04.md) and the independent review harness in `work/phase7/local-integration-execution-packet-codex-review04/`, this revision delivers **Execution Packet Revision 05** resolving all residual findings in **EP-01**, **EP-02**, and **EP-03**.

### Scope & Operating Invariants
1. **Zero Live Infrastructure**: No live PostgreSQL connections (port 5432 strictly rejected; port 15432 synthetic loopback mock only), zero Docker daemon operations, zero live Next.js app server spawns, zero live Playwright browser launches, and zero live AI calls.
2. **Byte-for-Byte Preservation**: 252/252 source files in `src/` remain completely untouched. All 1,444 protected files from Reviewer 04's baseline snapshot (`work/phase7/local-integration-execution-packet-codex-review04/snapshot-before.json`), 1,157 from Reviewer 03, 909 from Reviewer 02, 785 from Reviewer 01, and 714 from Offline Reviewer 06 are verified byte-for-byte identical.
3. **Candidate Modules Integrity**: The 6 accepted candidate files (`guard-and-plan-builder.mjs`, `server-lifecycle.mjs`, `corpus-verifier.mjs`, `result-and-preservation-guards.mjs`, `admin-phase7-smoke.spec.draft.ts`, `step07b-corpus-query.sql`) were copied directly from `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/` without modification (SQL SHA-256: `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`).
4. **All Steps Executed Flag**: Remains strictly `false`.
5. **Canonical R08 Status**: Remains `NOT_VERIFIED_NOT_READY`.

---

## 2. Remediation of Residual Findings

### EP-01: Manifest Schema, Strict Template Matching, Command Contracts & Canonical Path Containment
| Finding / Witness | Reviewer 04 Observation | Packet 05 Remediation | Verification |
| :--- | :--- | :--- | :--- |
| **Invalid executionPolicy Acceptance** | Manifest with `executionPolicy: "LIVE_MUTATION"` passed validation without checking policy enum. | Enforced strict policy enum check: `manifest.executionPolicy === "DRY_RUN_ONLY"`. Any deviation throws `INVALID_EXECUTION_POLICY`. | Probe `invalid-execution-policy` fails closed with code `INVALID_EXECUTION_POLICY`. |
| **Step 01 Options Allowlist & Exact Template Matching** | Manifest with `--privileged`, `--cidfile`, duplicate/conflicting `owner=` labels, extra publish flags, or wrong image passed. | Strict template and options allowlist for Step 01. Enforces exact argument sequence `STEP_01_ACCEPTED_TEMPLATE` (`pgvector/pgvector:pg17`), single canonical publish `127.0.0.1:15432:5432`, single `owner=vab-test-runner` label, and rejects `--privileged`, `--cidfile`, and non-canonical args. | Probes `step01-privileged`, `step01-cidfile`, `step01-conflicting-owner`, `step01-wrong-image`, `step01-wrong-executable` all fail closed. |
| **Exact Command Contracts Table for All Steps** | Step 03 allowed `shell: true` and foreign cwd; Steps 05-07 allowed `--eval` or `-e` token injection. | Exact command contracts table for all 13 CLI steps. Enforces `shell: false` across all steps, valid `cwd` (`repoRoot` for 01..07/09..12, `{appRoot}` for Step 08), and rejects `--eval` and `-e` tokens across all CLI steps. | Probes `step03-shell-enabled`, `step03-foreign-cwd`, `step05-07-eval` all fail closed. |
| **Step 07B Function Module Path Canonical Equality** | Step 07B allowed foreign function module paths (`foreign/corpus-verifier.mjs`). | Resolves `{packetDir}` dynamically and requires exact equality with canonical module path `path.join(canonicalDir, "corpus-verifier.mjs")`. | Probe `step07b-foreign-module` fails closed with `STEP_07B_FOREIGN_FUNCTION_MODULE`. |
| **Strict Network & DB Isolation Declarations** | Missing or conflicting `appUrl` and synthetic port aliases (5432) slipped through fallback masking. | Strict schema validation without fallback masking: verifies `appUrl` exists in `networkIsolation`, rejects conflicting `appUrl` in `databaseIsolation`, and rejects `syntheticPort: 5432`. | Probes `conflicting-app-url`, `conflicting-port-alias`, `missing-network-app-url` all fail closed. |
| **Canonical Path Containment & Recipe Destination** | Recipe destination allowed repo root `package.json`; output containment allowed foreign names or rejected benign log paths. | Segment-based path containment validates `{runRoot}/` and `{reportsDir}/`. Recipe destinations must be inside `{appRoot}` or `{runRoot}` (rejecting repo root `package.json`). Benign owned output names (`{runRoot}/logs/package.json`) are accepted. | Probes `recipe-repo-package-json`, `unresolved-output-template` fail closed; benign output `{runRoot}/logs/package.json` succeeds. |

### EP-02: Expected Identities Resolution & Consumer Parsing
| Finding / Witness | Reviewer 04 Observation | Packet 05 Remediation | Verification |
| :--- | :--- | :--- | :--- |
| **Consumer Parsing Plan Expectations** | Consumer invoking `parsePlaywrightJsonResults` with `expectedIdentities` from generated `execution-plan.json` failed because `{packetDir}` was left unmaterialized as a raw template string. | `generateExecutionPlan` materializes `{packetDir}` to `canonicalDir` in `step.expectedIdentities[0].file`. The plan file emits absolute canonical paths matching actual runner reports. | Consumer parsing passing report with `expectedIdentities` from plan succeeds (`parserFromPlan: true`). |
| **Report Binding Single-Source Equality** | Ensured single-source report binding for all journey steps (09, 10, 11). | Manifest outputs, CLI env var `PLAYWRIGHT_JSON_OUTPUT_NAME`, and execution plan builder are unified on `built.jsonReportFile`. | All journey steps yield `equal: true`. |

### EP-03: Process Completion Validation, Independent Expected Identity, Authoritative Stdout Counts & Branding Gate
| Finding / Witness | Reviewer 04 Observation | Packet 05 Remediation | Verification |
| :--- | :--- | :--- | :--- |
| **Universal Process Completion Validation** | Processes with `actualExitCode: null, exitCode: 0`, `timedOut: true`, or `interrupted: true` passed validation. | Implemented `validateProcessCompletion(res, stepName)`: rejects `timedOut === true`, `interrupted === true`, `signal !== null/undefined`, requires integer exit code when present, rejects null exit code with 0 alias, rejects conflicting exits, and validates across ALL process steps (01..11). | Probes `null-actual-exit-with-zero-alias`, `timeout-with-zero-exit`, `interrupted-with-zero-exit` fail closed. |
| **Step 10 Independent Expected Identity** | Step 10 adopted `draftFilePath` dynamically from incoming `step10Report.suites[0].specs[0].file`, allowing foreign reports (`e2e/unapproved-admin.spec.ts`) to be accepted and dispatching Step 11. | Step 10 expectation is derived statically and strictly from canonical packet owned draft: `path.join(packetDir, "admin-phase7-smoke.spec.draft.ts")`. Rejection of foreign spec reports fails immediately, leaving Step 11 uncalled (`step11: 0`). | Probe `step10-foreign-report-identity` fails with `STEP_10_EXPECTED_IDENTITY_MISMATCH` and Step 11 is not called (`step11: 0`). |
| **Authoritative Stdout Counts Extraction** | Conflicting nested stdout counts or malformed stdout fell back to object fields without failing. | Stdout is strictly authoritative for step counts. Malformed stdout throws `STEP_07_STDOUT_MALFORMED`. Conflicting top-level vs nested counts throw `STEP_07_COUNTS_CONFLICTING_STDOUT`. | Probes `conflicting-nested-stdout-counts` and `malformed-stdout-with-fallback` fail closed. |
| **Migration Signal with Completion Marker** | Migration process terminating with signal (e.g. SIGTERM) but emitting completion marker passed. | `validateProcessCompletion` validates process exit/signal BEFORE checking stdout markers. | Probe `migration-signal-with-marker` fails closed. |
| **DB Check Nonzero Exit with True Predicates** | Step 02 exiting nonzero but returning `connected: true` passed. | Both exit code 0 AND strict boolean flags (`connected === true && vectorAvailable === true`) are enforced. | Probe `db-check-nonzero-exit-with-true-predicates` fails closed. |
| **Context Branding Gate** | Unbranded run context dispatched steps 01-07 before failing at 07B. | Early context branding gate `g.isRunContext(runContext)` inside `try` block before Step 01 dispatch. | Probe `unbranded-context` rejects immediately with 0 callbacks executed (`step01: 0`). |
| **Child Tracking & Cleanup on Failure** | Server startup failure did not track child process or double-sent shutdown. | Unified child process wrapper tracks child state; `finally` block sends shutdown exactly once if running. | Probe `server-startup-failure` tracks child and sends shutdown in finally exactly once. |

---

## 3. Candidate Module Provenance & Hashes

The 6 candidate modules in `work/phase7/local-integration-execution-packet05/` match accepted reviewer hashes byte-for-byte:

| Module File | SHA-256 Digest | Status |
| :--- | :--- | :--- |
| `guard-and-plan-builder.mjs` | `d50fc627845d602d0f28de3f489f5933b2f8af4f6453f2dcc2423ceafb71e4b5` | IDENTICAL |
| `server-lifecycle.mjs` | `4c333fd66c52c10cee252c8fd17029c917c29ebccf36262c5b88c652d605ed5e` | IDENTICAL |
| `corpus-verifier.mjs` | `8b16e4a3dcdb7c7fbc56f2a00db8a5601227302d4d5d73c6c1c61c916591351d` | IDENTICAL |
| `result-and-preservation-guards.mjs` | `eb2ad4296212b571f485b816ec4ec2bbe7a9195223b2ea2faea09c47f6d55902` | IDENTICAL |
| `admin-phase7-smoke.spec.draft.ts` | `8c29077ddfe0fda30167824e80fbc2e3dcc07c0adf940e33ec93ce6c09127fd0` | IDENTICAL |
| `step07b-corpus-query.sql` | `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d` | IDENTICAL |

---

## 4. Verification Evidence

### 4.1. Packet Test Suite (`test-packet.mjs`)
- **Total Tests:** 37
- **Passed:** 37 (100%)
- **Failed:** 0
- **Exit Code:** 0
- **Artifact:** `work/phase7/local-integration-execution-packet05/packet-test-results.json`

### 4.2. Main Adapter Suite (`test-offline-adapters.mjs`)
- **Total Tests:** 57
- **Passed:** 57 (100%)
- **Failed:** 0
- **Exit Code:** 0
- **Artifact:** `work/phase7/local-integration-execution-packet05/test-results.json`

### 4.3. Negative Mutation Suite (`test-negative-mutation.mjs`)
- **Clean Controls:**
  - Main adapter suite: 57/57 passed, exit code 0 (`author-control/adapter-run-meta.json`).
  - Packet test suite: 37/37 passed, exit code 0 (`author-control/packet-run-meta.json`).
  - Unified control summary: exit code 0 (`author-control/run-meta.json`).
- **Defective Adapter Mutation (Provider check disabled):**
  - Mutated `corpus-verifier.mjs` (disabled provider check).
  - Main adapter suite: 56/57 passed, 1 failed, exit code 1 (`author-negative/adapter-mutation-meta.json`).
- **Defective Packet Mutation 1 (Policy check disabled):**
  - Mutated `entrypoint.mjs` (disabled `executionPolicy` check).
  - Packet test suite: failed with exit code 1 (`author-negative/packet-policy-mutation-meta.json`).
- **Defective Packet Mutation 2 (Migration binding check disabled):**
  - Mutated `entrypoint.mjs` (disabled Step 03 migration binding check).
  - Packet test suite: failed with exit code 1 (`author-negative/packet-migration-mutation-meta.json`).
- **Unified Negative Summary:** `author-negative/run-meta.json`.

### 4.4. Fake Composition Simulation (`fake-composition.mjs`)
- **Stages Executed:** 13
- **All Stages Passed:** `true`
- **Call Counters:**
  - `step01`: 1, `step02`: 1, `step03`: 1, `step04`: 1, `step05`: 1, `step06`: 1, `step07`: 1, `step07B`: 1, `step08`: 1, `step09`: 1, `step10`: 1, `step11`: 1, `step12`: 1
  - `serverShutdownMessages`: 1
  - `containerCleanups`: 2
  - `dbResidualQueries`: 1
- **Cleanup Stage Reached:** `true`
- **Exit Code:** 0
- **Artifact:** `work/phase7/local-integration-execution-packet05/fake-composition-audit.json`

### 4.5. Report Bindings Verification
```json
[
  {
    "stepId": "STEP-09-EXECUTE-JOURNEY-01-CHAT-SMOKE",
    "producerReport": "D:\\VAB AI\\work\\phase7\\runs\\p7-synth-run-dryrun\\reports\\step-09-execute-journey-01-chat-smoke-results.json",
    "declaredReport": "D:\\VAB AI\\work\\phase7\\runs\\p7-synth-run-dryrun\\reports\\step-09-execute-journey-01-chat-smoke-results.json",
    "equal": true
  },
  {
    "stepId": "STEP-10-EXECUTE-JOURNEY-02-ADMIN-OVERVIEW-SMOKE",
    "producerReport": "D:\\VAB AI\\work\\phase7\\runs\\p7-synth-run-dryrun\\reports\\step-10-execute-journey-02-admin-overview-smoke-results.json",
    "declaredReport": "D:\\VAB AI\\work\\phase7\\runs\\p7-synth-run-dryrun\\reports\\step-10-execute-journey-02-admin-overview-smoke-results.json",
    "equal": true
  },
  {
    "stepId": "STEP-11-EXECUTE-JOURNEY-03-GUARD-SMOKE",
    "producerReport": "D:\\VAB AI\\work\\phase7\\runs\\p7-synth-run-dryrun\\reports\\step-11-execute-journey-03-guard-smoke-results.json",
    "declaredReport": "D:\\VAB AI\\work\\phase7\\runs\\p7-synth-run-dryrun\\reports\\step-11-execute-journey-03-guard-smoke-results.json",
    "equal": true
  }
]
```

### 4.6. Comprehensive Preservation Audit (`preservation-check.mjs`)
- **Source Files Preserved:** 252/252 in `src/`
- **Reviewer 04 Protected Files Preserved:** 1,444/1,444
- **Reviewer 03 Protected Files Preserved:** 1,157/1,157
- **Reviewer 02 Protected Files Preserved:** 909/909
- **Reviewer 01 Protected Files Preserved:** 785/785
- **Offline Reviewer 06 Protected Files Preserved:** 714/714
- **Added Files to Protected Code Paths (`src`, `scripts`, `e2e`, `drizzle`):** 0
- **Audit Result:** `allClean: true` (Exit Code 0)
- **Artifact:** `work/phase7/local-integration-execution-packet05/preservation-audit.json`

---

## 5. Artifact Directory Layout

```
work/phase7/local-integration-execution-packet05/
├── admin-phase7-smoke.spec.draft.ts          # Accepted Step 10 proposed draft spec
├── corpus-verifier.mjs                       # Accepted Step 07B corpus & vector verification
├── entrypoint.mjs                            # CLI entrypoint with deferred dynamic import, template & contract validation
├── execution-manifest.json                   # 13-step manifest with single-source report bindings & contracts
├── execution-plan.json                       # Generated dry-run execution plan with materialized expectedIdentities
├── fake-composition-audit.json               # Audit record of fake composition simulation
├── fake-composition.mjs                      # Simulation script for full 13-step workflow
├── guard-and-plan-builder.mjs                # Accepted run context brand & plan builder
├── orchestration.mjs                         # Work-owned orchestration with universal process validation & independent identities
├── packet-test-results.json                  # Test results (37/37 passed)
├── preservation-audit.json                   # Preservation verification audit log
├── preservation-check.mjs                    # Snapshot preservation audit script
├── result-and-preservation-guards.mjs        # Accepted result parsing & guarded cleanup
├── server-lifecycle.mjs                      # Accepted server lifecycle manager
├── step07b-corpus-query.sql                  # Accepted Step 07B SQL query addendum
├── test-negative-mutation.mjs                # Multi-suite mutation verification (adapter + packet policy + packet migration)
├── test-offline-adapters.mjs                 # Main adapter test suite (57/57 passed)
├── test-packet.mjs                           # Packet test suite (37 tests)
├── test-results.json                         # Main adapter test suite results
├── author-control/
│   ├── adapter-results.json
│   ├── adapter-run-meta.json
│   ├── packet-results.json
│   ├── packet-run-meta.json
│   └── run-meta.json
└── author-negative/
    ├── adapter-mutation-meta.json
    ├── adapter-mutation-results.json
    ├── packet-migration-mutation-meta.json
    ├── packet-policy-mutation-meta.json
    └── run-meta.json
```

---

## 6. Conclusion & Recommendation

Execution Packet Revision 05 resolves all residual findings from Verdict 04:
- **EP-01**: Closed via strict `executionPolicy` check (`INVALID_EXECUTION_POLICY`), Step 01 options allowlist and exact template matching (`pgvector/pgvector:pg17`), exact command contracts table for all 13 CLI steps (`shell: false`, valid `cwd`, no `--eval`/`-e`), Step 07B function module canonical equality, strict network/DB declarations without fallback masking, and canonical path containment.
- **EP-02**: Closed via materialized `{packetDir}` in `expectedIdentities` within `execution-plan.json` enabling consumer parsing passing reports with plan expectations, and single-source report bindings across all journey steps.
- **EP-03**: Closed via universal `validateProcessCompletion` rejecting bare reports / missing / null / signal / timeout / conflicting exits, static independent expected identity for Step 10 draft spec (`admin-phase7-smoke.spec.draft.ts`), authoritative stdout counts extraction rejecting malformed or conflicting nested stdout counts, early context branding gate with zero callbacks dispatched on unbranded contexts, and proper child tracking on server failure.

The packet is complete, verified, and ready for Codex Reviewer 05 evaluation. No live integration execution or production modifications have been performed.
