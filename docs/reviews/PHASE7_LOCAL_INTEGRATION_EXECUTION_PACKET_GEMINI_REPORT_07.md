# Phase 7 Local Integration Execution Packet — Gemini Report 07 (Fix06: Actual Context & Mandatory Schema; Restore Regressions)

**Date:** 2026-11-13  
**Author:** Gemini (Senior Integration Engineer)  
**Workspace:** `D:\VAB AI`  
**Target Revision:** `work/phase7/local-integration-execution-packet07/`  
**Execution Policy:** `DRY_RUN_ONLY` (Strictly Work-Owned / No Live Infrastructure)  
**Status:** COMPLETE / ALL CONTROLS & RESIDUAL WITNESSES VERIFIED  

---

## 1. Executive Summary

In response to [Codex Verdict 06](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_06.md) and the independent review evidence in `work/phase7/local-integration-execution-packet-codex-review06/` (`independent-probes.mjs/.json`, `supplemental-probes.mjs/.json`, `canonical-boundary-evidence.json`, `plan-env-audit.json`), this revision delivers **Execution Packet Revision 07**. It resolves all residual findings in **EP-01** and **EP-03** and restores previous regression controls, while strictly maintaining the accepted status of **EP-02** and prior checkpoints (OA/PFI/UI).

### Scope & Operating Invariants
1. **Zero Live Infrastructure**: Strictly offline dry-run verification. No live PostgreSQL instances (port 5432 strictly rejected; port 15432 synthetic target loopback mock only), zero Docker daemon operations, zero Next.js application server spawns, zero Playwright browser launches, and zero live AI calls.
2. **Byte-for-Byte Preservation**: 252/252 source files in `src/` remain completely untouched. All 2,656 protected files from Reviewer 06's baseline snapshot (`work/phase7/local-integration-execution-packet-codex-review06/snapshot-before.json`), 2,031 from Reviewer 05, 1,444 from Reviewer 04, 1,157 from Reviewer 03, 909 from Reviewer 02, 785 from Reviewer 01, and 714 from Offline Reviewer 06 are verified byte-for-byte identical.
3. **Candidate Modules Integrity**: The 6 accepted candidate files (`guard-and-plan-builder.mjs`, `server-lifecycle.mjs`, `corpus-verifier.mjs`, `result-and-preservation-guards.mjs`, `admin-phase7-smoke.spec.draft.ts`, `step07b-corpus-query.sql`) were copied directly from `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/` without modification (SQL SHA-256: `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`).
4. **All Steps Executed Flag**: Remains strictly `false`.
5. **Canonical R08 Status**: Strictly `NOT_VERIFIED_NOT_READY` (rejecting `NOT_APPLICABLE`).

---

## 2. Remediation of Residual Findings & Regressions

### EP-01: Actual Context Containment, DAG Validation & Child Environment
| Finding / Witness | Reviewer 06 Observation | Packet 07 Remediation | Verification |
| :--- | :--- | :--- | :--- |
| **Output / Recipe Provisional Root Substitution** | Validation verified output and recipe containment against a static provisional root (`p7-synth-run-validate`), permitting traversal escapes when paths targeted the actual run directory (`{runRoot}/../p7-synth-run-validate/step02.log`). | Unification on a **single actual run context**: `entrypoint.mjs` validates containment against the concrete active run directory (`runRoot: path.join(runsDir, options.runId || "p7-synth-run-dryrun")`). Both output paths and recipe destinations escaping to sibling directories fail segment containment. | Probes `output-provisional-root-substitution` and `recipe-provisional-root-substitution` fail closed with `STEP_OUTPUT_OUTSIDE_RUN_ROOT` and `RECIPE_DESTINATION_OUTSIDE_APP_ROOT`. |
| **DAG Dependency Validation** | Step dependency graph lacked cycle detection and structural verification, permitting circular or invalid dependencies. | Implemented DFS cycle detection and DAG structural checks in `validateDag()`: verifies `dependencies` is an array of strings, checks that all dependencies exist in the manifest, prevents self-dependencies, verifies mandatory pipeline sequence, and detects cycles. | Probes `dependency-cycle` and `unknown-dependency` fail closed with `DEPENDENCY_CYCLE_DETECTED` and `UNKNOWN_DEPENDENCY`. |
| **Step Clean Child Environment Invariant** | In Packet 06, certain generated steps in `execution-plan.json` defaulted to process-level env or lacked isolated child environment bindings. | Enforced `g.buildChildEnv(runContext)` across **all 13 steps** in `generateExecutionPlan()`. Every step in `execution-plan.json` now carries a deterministic, isolated child environment containing only explicit allowlisted variables. | Verified in `test-packet.mjs`: all 13 steps in `execution-plan.json` pass clean child env validation. |
| **Manifest & Step Execution Flags** | Manifest `allStepsExecuted` or step `executed` could be set to `true` in dry-run manifest. | Enforced strict flag checks: `manifest.allStepsExecuted === false` and `step.executed === false` across all 13 steps. | Setting `executed: true` fails closed with `INVALID_STEP_EXECUTED_FLAG` or `INVALID_ALL_STEPS_EXECUTED_FLAG`. |
| **Canonical R08 Global Status** | Permitted setting `canonicalR08Status` to evasive values such as `"NOT_APPLICABLE"`. | Locked `canonicalR08Status` strictly to `"NOT_VERIFIED_NOT_READY"`. | Setting `"NOT_APPLICABLE"` fails closed with `INVALID_CANONICAL_R08_STATUS`. |
| **Dynamic Import Timing** | Tampered candidate files could be evaluated during module resolution before hash verification. | Dynamic imports in `entrypoint.mjs` (`await import("./guard-and-plan-builder.mjs")`, etc.) are deferred and executed **strictly after** candidate SHA-256 validation passes. | Probe `import-before-hash-validation` fails closed with `CANDIDATE_MODULE_HASH_MISMATCH` before import evaluation. |
| **Eval Token Injection Guard** | Rejecting arbitrary JavaScript execution tokens across all steps. | Enforced check: reject `--eval` on all steps, and reject `-e` on Node steps (`s.executable === "node"`), while preserving legitimate Docker env flags (`-e POSTGRES_DB=...`). | Probes `node-eval-instead-of-migration` and `step05/06/07-eval-token` fail closed with `STEP_FORBIDDEN_EVAL_ARGUMENT`. |
| **Database Isolation Port Contract** | Aliasing `syntheticPort: 5432` or foreign ports in `databaseIsolation`. | Enforced exact check: `syntheticPort: 5432` returns `CONFLICTING_PORT_ALIAS`. | Probe `conflicting-port-alias` fails closed with `CONFLICTING_PORT_ALIAS`. |
| **Function Module Path Containment** | Steps 07B and 12 function bindings pointing outside packet directory. | Verified function module paths resolve strictly within packet directory, returning `FUNCTION_MODULE_OUTSIDE_PACKET`. | Probe `function-module-foreign` fails closed with `FUNCTION_MODULE_OUTSIDE_PACKET`. |

---

### EP-02: Report Binding & Consumer Identity (Preserved & Verified)
| Component | Packet 06 Behavior | Packet 07 Status | Verification |
| :--- | :--- | :--- | :--- |
| **Report Binding Single-Source Equality** | Manifest outputs, CLI env var `PLAYWRIGHT_JSON_OUTPUT_NAME`, and execution plan builder are unified on `built.jsonReportFile`. | **CLOSED / MAINTAINED** | All journey steps yield `equal: true`. |
| **Expected Identity Resolution** | `generateExecutionPlan` materializes canonical path in `expectedIdentities[0].file`. | **CLOSED / MAINTAINED** | Resolves to canonical draft spec in `execution-plan.json`. |
| **Consumer Parsing Plan Expectations** | Consumer invoking `parsePlaywrightJsonResults` with `expectedIdentities` from generated plan. | **CLOSED / MAINTAINED** | Parsing passing report with plan expectations succeeds (`parserFromPlan: true`). |

---

### EP-03: Mandatory Schema, Defect-First Completion & Authoritative Counts
| Finding / Witness | Reviewer 06 Observation | Packet 07 Remediation | Verification |
| :--- | :--- | :--- | :--- |
| **Minimal Process Envelope Bypass** | Journey steps accepted minimal completion objects (e.g. `{ exitCode: 0, timedOut: false }`) missing required completion fields (`signal`, `interrupted`, `stdout`, `stderr`, `actualExitCode`). | In `validateProcessCompletion()`, enforced mandatory field presence against `JOURNEY_REQUIRED_FIELDS` matrix for journey steps (09, 10, 11). Any missing field triggers `MISSING_REQUIRED_COMPLETION_FIELD`. | Minimal envelope `{ exitCode: 0, timedOut: false }` fails closed on all journeys with `MISSING_REQUIRED_COMPLETION_FIELD`. |
| **Defect-First Ordering** | If `actualExitCode: null` was supplied without `signal`, validator returned missing field error instead of explicit defect error. | Restructured `validateProcessCompletion()`: authoritative defect checks (`actualExitCode: null`, `timedOut: true`, `interrupted: true`, `signal !== null`) run **before** missing field presence checks, ensuring exact defect classification. | Defective envelopes fail closed with `INVALID_ACTUAL_EXIT_CODE_NULL`, `PROCESS_TIMED_OUT`, `PROCESS_INTERRUPTED`, `PROCESS_TERMINATED_BY_SIGNAL`. |
| **Null Stderr & Foreign StepId** | Envelopes with `stderr: null` or mismatched `stepId` were not rejected before downstream report parsing. | Enforced strict type checks: `stderr` must be string (not null). Step ID must match expected journey step ID (`stepId === expectedStepId`). | Probe with `stderr: null` fails with `INVALID_PROCESS_COMPLETION_ENVELOPE`; wrong `stepId` fails with `JOURNEY_STEP_ID_MISMATCH`. |
| **Present-Null Counts Representation** | If Step 07 returned `{ counts: null }` or `{ result: { counts: null } }`, extraction fell back to object counts instead of rejecting. | In `extractStep07Counts()`, checking `"counts" in res07` and `"counts" in parsed`: if present but null or invalid, throws immediately with `STEP_07_INVALID_COUNTS_OBJECT`. | Step 07 with nested `counts: null` or normalized `counts: null` fails closed with `STEP_07_INVALID_COUNTS_OBJECT`. |
| **Authoritative Counts Gate** | Step 07 stdout counts remain strictly authoritative over passed or normalized objects. Discrepancies fail closed. | Maintained authoritative extraction: stdout counts must match normalized object counts exactly. Conflicting values throw `STEP_07_COUNTS_CONFLICTING_STDOUT_AND_NORMALIZED`. | Probes with conflicting nested or stdout counts fail closed. |
| **Early Context Branding Gate** | Context branding gate must reject unbranded contexts before Step 01 with 0 callbacks executed. | Enforced early branding check at orchestration start before any step execution. | Unbranded context triggers immediate failure with 0 callbacks executed. |
| **Server Startup Failure Finally** | Server lifecycle startup failure must track child process and issue shutdown in finally block exactly once. | Verified error handling in `orchestrateIntegrationFlow`: tracks child handle and triggers guarded shutdown once in `finally`. | Simulated startup failure invokes cleanup exactly once. |

---

## 3. Candidate Module Provenance & Hashes

The 6 candidate modules in `work/phase7/local-integration-execution-packet07/` match accepted reviewer hashes byte-for-byte:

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
- **Total Tests:** 64
- **Passed:** 64 (100%)
- **Failed:** 0
- **Exit Code:** 0
- **Artifact:** `work/phase7/local-integration-execution-packet07/packet-test-results.json`

### 4.2. Main Adapter Suite (`test-offline-adapters.mjs`)
- **Total Tests:** 57
- **Passed:** 57 (100%)
- **Failed:** 0
- **Exit Code:** 0
- **Artifact:** `work/phase7/local-integration-execution-packet07/test-results.json`

### 4.3. Negative Mutation Suite (`test-negative-mutation.mjs`)
- **Clean Controls:**
  - Main adapter suite: 57/57 passed, exit code 0 (`author-control/adapter-run-meta.json`).
  - Packet test suite: 64/64 passed, exit code 0 (`author-control/packet-run-meta.json`).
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
- **Defective Packet Mutation 3 (Actual context containment check disabled):**
  - Mutated `entrypoint.mjs` (bypassed `validatePathSegmentContainment` on step outputs).
  - Packet test suite: failed with exit code 1 (`author-negative/packet-containment-mutation-meta.json`).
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
- **Artifact:** `work/phase7/local-integration-execution-packet07/fake-composition-audit.json`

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
- **Reviewer 06 Protected Files Preserved:** 2,656/2,656
- **Reviewer 05 Protected Files Preserved:** 2,031/2,031
- **Reviewer 04 Protected Files Preserved:** 1,444/1,444
- **Reviewer 03 Protected Files Preserved:** 1,157/1,157
- **Reviewer 02 Protected Files Preserved:** 909/909
- **Reviewer 01 Protected Files Preserved:** 785/785
- **Offline Reviewer 06 Protected Files Preserved:** 714/714
- **Added Files to Protected Code Paths (`src`, `scripts`, `e2e`, `drizzle`):** 0
- **Audit Result:** `allClean: true` (Exit Code 0)
- **Artifact:** `work/phase7/local-integration-execution-packet07/preservation-audit.json`

---

## 5. Artifact Directory Layout

```
work/phase7/local-integration-execution-packet07/
├── admin-phase7-smoke.spec.draft.ts          # Accepted Step 10 proposed draft spec
├── corpus-verifier.mjs                       # Accepted Step 07B corpus & vector verification
├── entrypoint.mjs                            # CLI entrypoint with actual context containment & DAG validation
├── execution-manifest.json                   # 13-step manifest with single-source report bindings & contracts
├── execution-plan.json                       # Generated dry-run execution plan with explicit clean child env
├── fake-composition-audit.json               # Audit record of fake composition simulation
├── fake-composition.mjs                      # Simulation script for full 13-step workflow
├── guard-and-plan-builder.mjs                # Accepted run context brand & plan builder
├── orchestration.mjs                         # Work-owned orchestration with mandatory schema & authoritative counts
├── packet-test-results.json                  # Test results (64/64 passed)
├── preservation-audit.json                   # Preservation verification audit log
├── preservation-check.mjs                    # Snapshot preservation audit script
├── result-and-preservation-guards.mjs        # Accepted result parsing & guarded cleanup
├── server-lifecycle.mjs                      # Accepted server lifecycle manager
├── step07b-corpus-query.sql                  # Accepted Step 07B SQL query addendum
├── test-negative-mutation.mjs                # Multi-suite mutation verification (adapter + 3 packet mutations)
├── test-offline-adapters.mjs                 # Main adapter test suite (57/57 passed)
├── test-packet.mjs                           # Packet test suite (64 tests)
├── test-results.json                         # Main adapter test suite results
├── fixtures/                                 # 6 candidate files for isolated integrity testing
├── author-control/
│   ├── adapter-results.json
│   ├── adapter-run-meta.json
│   ├── packet-results.json
│   ├── packet-run-meta.json
│   └── run-meta.json
└── author-negative/
    ├── adapter-mutation-meta.json
    ├── adapter-mutation-results.json
    ├── packet-containment-mutation-meta.json
    ├── packet-migration-mutation-meta.json
    ├── packet-policy-mutation-meta.json
    └── run-meta.json
```

---

## 6. Conclusion & Recommendation

Execution Packet Revision 07 fully remediates all findings from Verdict 06:
- **EP-01**: Closed via single actual run context containment, DFS cycle and dependency validation, explicit clean child environment (`g.buildChildEnv(runContext)`) across all 13 steps in `execution-plan.json`, dynamic imports strictly deferred after SHA-256 verification, and strict flag invariants (`allStepsExecuted: false`, `step.executed: false`, `canonicalR08Status: "NOT_VERIFIED_NOT_READY"`).
- **EP-02**: Remains **CLOSED** and regression verified with single-source report bindings (`PLAYWRIGHT_JSON_OUTPUT_NAME === outputs[0]`) and consumer parsing passing reports with expectedIdentities from plan.
- **EP-03**: Closed via mandatory completion schema gate (`validateProcessCompletion()`) with defect-first ordering, rejecting minimal envelopes, null `stderr`, missing fields, and mismatched `stepIds`, and authoritative Step 07 counts extraction rejecting present-null representations and discrepancies.

Execution Packet 07 is fully verified and ready for Codex Reviewer 07 evaluation.
