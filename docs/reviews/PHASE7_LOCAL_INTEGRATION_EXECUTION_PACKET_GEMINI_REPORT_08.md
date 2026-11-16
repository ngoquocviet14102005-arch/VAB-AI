# Phase 7 Local Integration Execution Packet — Gemini Report 08 (Fix07: Restore Step01 Contract, Exact Step Set & Common Completion Schema)

**Date:** 2026-11-13  
**Author:** Gemini (Senior Integration Engineer)  
**Workspace:** `D:\VAB AI`  
**Target Revision:** `work/phase7/local-integration-execution-packet08/`  
**Execution Policy:** `DRY_RUN_ONLY` (Strictly Work-Owned / No Live Infrastructure)  
**Status:** COMPLETE / ALL CONTROLS & RESIDUAL WITNESSES VERIFIED  

---

## 1. Executive Summary

In response to [Codex Verdict 07](PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_07.md) and the independent review evidence in `work/phase7/local-integration-execution-packet-codex-review07/` (`independent-probes.mjs/.json`, `supplemental-probes.mjs/.json`, `step-set-evidence.json`, `present-invalid-field-evidence.json`, `plan-env-audit.json`), this revision delivers **Execution Packet Revision 08**. It resolves all open findings in **EP-01** and **EP-03** and restores regressions highlighted in Verdict 07, while strictly maintaining the accepted status of **EP-02** and prior offline adapter checkpoints (OA/PFI/UI).

### Scope & Operating Invariants
1. **Zero Live Infrastructure**: Strictly offline dry-run verification. No live PostgreSQL instances (port 5432 strictly rejected; port 15432 synthetic target loopback mock only), zero Docker daemon operations, zero Next.js application server spawns, zero Playwright browser launches, and zero live AI calls.
2. **Byte-for-Byte Preservation**: 252/252 source files in `src/` remain completely untouched. All 3,430 protected files from Reviewer 07's baseline snapshot (`work/phase7/local-integration-execution-packet-codex-review07/snapshot-before.json`), 2,656 from Reviewer 06, 2,031 from Reviewer 05, 1,444 from Reviewer 04, 1,157 from Reviewer 03, 909 from Reviewer 02, 785 from Reviewer 01, and 714 from Offline Reviewer 06 are verified byte-for-byte identical.
3. **Candidate Modules Integrity**: The 6 accepted candidate files (`guard-and-plan-builder.mjs`, `server-lifecycle.mjs`, `corpus-verifier.mjs`, `result-and-preservation-guards.mjs`, `admin-phase7-smoke.spec.draft.ts`, `step07b-corpus-query.sql`) were copied directly from `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/` without modification (SQL SHA-256: `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`).
4. **All Steps Executed Flag**: Remains strictly `false`.
5. **Canonical R08 Status**: Strictly `NOT_VERIFIED_NOT_READY` (rejecting `NOT_APPLICABLE`).

---

## 2. Remediation of Residual Findings & Regressions

### EP-01: Step 01 Exact Contract, Exact Step Set & Consistent Network Schema
| Finding / Witness | Reviewer 07 Observation | Packet 08 Remediation | Verification |
| :--- | :--- | :--- | :--- |
| **Step 01 Exact Command Template Restoration** | `STEP_01_ACCEPTED_TEMPLATE` was declared but not compared against manifest args. Mutations omitting labels (`old-missing-labels-control`), adding unknown options (`--mount`), renaming the container (`--name foreign-container`), or changing DB env (`POSTGRES_DB=foreign_database`) passed validation and emitted plans. | Enforced full executable equality (`step01.executable === "docker"`) and exact array equality against `STEP_01_ACCEPTED_TEMPLATE`. Unknown options, foreign container names, foreign DB envs, or missing ownership labels fail closed with `STEP_01_COMMAND_TEMPLATE_MISMATCH`. Valid Docker `-e` env args in the template remain accepted. | Probes `old-missing-labels-control`, `step01-unknown-option-mount`, `step01-foreign-name`, and `step01-foreign-db-env` fail closed with `valid: false, actualExitCode: 1, planWritten: false`. |
| **Exact 13 Step Set Validation Before DAG** | Replacing Step 08 with a duplicate of Step 02 kept `steps.length === 13`, bypassing length checks. The plan was emitted with 12 unique IDs, a duplicate Step 02, and missing Step 08. `validateDag()` allowed dependencies on Step 08 because it checked allowlist presence rather than actual manifest presence. | Pre-DAG validation strictly requires each of the 13 `EXPECTED_STEP_IDS` to appear **exactly once**. Rejects any duplicate ID (`DUPLICATE_STEP_ID`) or missing required step (`MISSING_REQUIRED_STEP`). Dependencies are verified against `actualStepMap` of manifested steps, catching dependencies on missing descriptors (`UNKNOWN_DEPENDENCY`). | Probe `duplicate-step02-missing-step08` fails closed with `DUPLICATE_STEP_ID` (`actualExitCode: 1, planWritten: false`). |
| **Database Isolation Declarations Consistency** | In `databaseIsolation`, `syntheticTargetPort: 25432`, `loopbackAddress: 'remote.invalid'`, and `forbiddenHostPort: 9999` were accepted because only port 5432 was blacklisted, ignoring non-5432 foreign aliases. | Enforced strict schema on all supported declarations in both `databaseIsolation` and `networkIsolation`: `syntheticTargetPort` must be 15432 (or triggers `CONFLICTING_PORT_ALIAS`), `loopbackAddress` must be `"127.0.0.1"` (or triggers `INVALID_LOOPBACK_ADDRESS`), and `forbiddenHostPort` must be 5432 (or triggers `INVALID_FORBIDDEN_HOST_PORT`). | Probes `database-target-port-alias-other`, `database-loopback-foreign`, and `database-forbidden-port-invalid` fail closed with explicit errors (`actualExitCode: 1, planWritten: false`). |

---

### EP-02: Report Binding & Consumer Identity (Preserved & Verified)
| Component | Packet 07 Behavior | Packet 08 Status | Verification |
| :--- | :--- | :--- | :--- |
| **Report Binding Single-Source Equality** | Manifest outputs, CLI env var `PLAYWRIGHT_JSON_OUTPUT_NAME`, and execution plan builder are unified on `built.jsonReportFile`. | **CLOSED / MAINTAINED** | All journey steps yield `equal: true`. |
| **Expected Identity Resolution** | `generateExecutionPlan` materializes canonical path in `expectedIdentities[0].file`. | **CLOSED / MAINTAINED** | Resolves to canonical draft spec in `execution-plan.json`. |
| **Consumer Parsing Plan Expectations** | Consumer invoking `parsePlaywrightJsonResults` with `expectedIdentities` from generated plan. | **CLOSED / MAINTAINED** | Parsing passing report with plan expectations succeeds (`parserFromPlan: true`). |

---

### EP-03: Common Process Termination Schema & Present-Invalid Field Rejection
| Finding / Witness | Reviewer 07 Observation | Packet 08 Remediation | Verification |
| :--- | :--- | :--- | :--- |
| **Common Required Process Termination Schema (Steps 01-07, 09-11)** | Termination metadata matrix only executed in the journey branch. Non-journey process steps (02-07) accepted bare exits or responses missing termination metadata (`step05-bare-exit-only`, `step02/04-bare-exit-predicates`, `step03/06-no-termination-fields`, `step07-no-termination-fields`). | Extracted `COMMON_PROCESS_REQUIRED_FIELDS` (`actualExitCode`, `exitCode`, `signal`, `timedOut`, `interrupted`, `stdout`, `stderr`) enforced across **all process-backed steps** (01-07 and 09-11). Function-only steps (07B and 12) remain unencumbered by process metadata. | Probes `step05-bare-exit-only`, `step02/04-bare-exit-predicates`, `step03/06-no-termination-fields`, and `step07-no-termination-fields` fail closed with `missing required completion field: actualExitCode` (`success: false`). |
| **Present-Invalid Fields in Journey Steps (09, 10, 11)** | Full valid envelopes with `reportFile: undefined` passed because property presence bypassed check. Full envelopes with `stepId: null`, `stepId: 7`, or `stepId: undefined` passed because mismatch logic was guarded by `typeof stepId === 'string'`. | Required matrix checks `!(field in res) || res[field] === undefined`. `reportFile` is strictly required to be a non-empty string, canonically equal to expected report path, and contained within `reportsDir`. `stepId` is strictly required to be a string equal to `expectedStepId`. Present null, number, or undefined values trigger immediate rejection at gate. | Probes `step9/10/11-reportFile-present-undefined` and `step9/10/11-stepId-invalid-{null,7,undefined}` fail closed with 0 downstream calls and owned cleanup in `finally`. Direct `validateProcessCompletion` matches `present-invalid-field-evidence.json` requirement. |
| **Step 07 Counts Extraction Order** | When `embedBackfill` stdout counts conflicted with nested counts, validation order had to guarantee counts defects are caught cleanly. | In Step 07, `extractStep07Counts(res07)` runs authoritative checks on stdout and nested counts, followed by `validateProcessCompletion(res07)` for common process termination fields. Conflicting or malformed counts fail with exact authoritative errors; valid counts lacking termination envelope fail with missing termination field. | Probes `counts-conflicting-nested-stdout`, `counts-malformed-stdout-with-fallback`, and `step07-no-termination-fields` all fail closed (`success: false`). |
| **Early Context Branding Gate & Server Lifecycle** | Run context branding gate must reject unbranded contexts before Step 01 with 0 callbacks executed; server startup failure must trigger shutdown in `finally` exactly once. | Verified early branding check at orchestration entry and child handle tracking with guarded shutdown in `finally`. | Unbranded context triggers immediate refusal with 0 callbacks executed; startup failure issues shutdown once. |

---

## 3. Candidate Module Provenance & Hashes

The 6 candidate modules in `work/phase7/local-integration-execution-packet08/` match accepted reviewer hashes byte-for-byte:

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
- **Total Tests:** 83
- **Passed:** 83 (100%)
- **Failed:** 0
- **Exit Code:** 0
- **Artifact:** `work/phase7/local-integration-execution-packet08/packet-test-results.json`

### 4.2. Main Adapter Suite (`test-offline-adapters.mjs`)
- **Total Tests:** 57
- **Passed:** 57 (100%)
- **Failed:** 0
- **Exit Code:** 0
- **Artifact:** `work/phase7/local-integration-execution-packet08/test-results.json`

### 4.3. Negative Mutation Suite (`test-negative-mutation.mjs`)
- **Clean Controls:**
  - Main adapter suite: 57/57 passed, exit code 0 (`author-control/adapter-run-meta.json`).
  - Packet test suite: 83/83 passed, exit code 0 (`author-control/packet-run-meta.json`).
  - Unified control summary: exit code 0 (`author-control/run-meta.json`).
- **Defective Adapter Mutation (Provider check disabled):**
  - Mutated `corpus-verifier.mjs` (disabled provider check).
  - Main adapter suite: 56/57 passed, 1 failed, exit code 1 (`author-negative/adapter-mutation-meta.json`).
- **Defective Packet Mutation 1 (Policy check disabled):**
  - Mutated `entrypoint.mjs` (disabled `executionPolicy` check).
  - Main packet test suite: failed with exit code 1 (`author-negative/packet-policy-mutation-meta.json`).
- **Defective Packet Mutation 2 (Migration binding check disabled):**
  - Mutated `entrypoint.mjs` (disabled Step 03 migration binding check).
  - Main packet test suite: failed with exit code 1 (`author-negative/packet-migration-mutation-meta.json`).
- **Defective Packet Mutation 3 (Actual context containment check disabled):**
  - Mutated `entrypoint.mjs` (bypassed `validatePathSegmentContainment` on step outputs).
  - Main packet test suite: failed with exit code 1 (`author-negative/packet-containment-mutation-meta.json`).
- **Defective Packet Mutation 4 (Step 01 command template check disabled - NEW Fix07):**
  - Mutated `entrypoint.mjs` (disabled `STEP_01_ACCEPTED_TEMPLATE` equality check).
  - Main packet test suite: failed with exit code 1, 4 tests failed (`author-negative/packet-step01-template-mutation-meta.json`).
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
- **Artifact:** `work/phase7/local-integration-execution-packet08/fake-composition-audit.json`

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
- **Reviewer 07 Protected Files Preserved:** 3,430/3,430
- **Reviewer 06 Protected Files Preserved:** 2,656/2,656
- **Reviewer 05 Protected Files Preserved:** 2,031/2,031
- **Reviewer 04 Protected Files Preserved:** 1,444/1,444
- **Reviewer 03 Protected Files Preserved:** 1,157/1,157
- **Reviewer 02 Protected Files Preserved:** 909/909
- **Reviewer 01 Protected Files Preserved:** 785/785
- **Offline Reviewer 06 Protected Files Preserved:** 714/714
- **Added Files to Protected Code Paths (`src`, `scripts`, `e2e`, `drizzle`):** 0
- **Audit Result:** `allClean: true` (Exit Code 0)
- **Artifact:** `work/phase7/local-integration-execution-packet08/preservation-audit.json`

---

## 5. Artifact Directory Layout

```
work/phase7/local-integration-execution-packet08/
├── admin-phase7-smoke.spec.draft.ts          # Accepted Step 10 proposed draft spec
├── corpus-verifier.mjs                       # Accepted Step 07B corpus & vector verification
├── entrypoint.mjs                            # CLI entrypoint with Step 01 exact contract & exact 13 step set validation
├── execution-manifest.json                   # 13-step manifest with single-source report bindings & contracts
├── execution-plan.json                       # Generated dry-run execution plan with explicit clean child env
├── fake-composition-audit.json               # Audit record of fake composition simulation
├── fake-composition.mjs                      # Simulation script for full 13-step workflow
├── guard-and-plan-builder.mjs                # Accepted run context brand & plan builder
├── orchestration.mjs                         # Work-owned orchestration with common process completion schema
├── packet-test-results.json                  # Test results (83/83 passed)
├── preservation-audit.json                   # Preservation verification audit log
├── preservation-check.mjs                    # Snapshot preservation audit script
├── result-and-preservation-guards.mjs        # Accepted result parsing & guarded cleanup
├── server-lifecycle.mjs                      # Accepted server lifecycle manager
├── step07b-corpus-query.sql                  # Accepted Step 07B SQL query addendum
├── test-negative-mutation.mjs                # Multi-suite mutation verification (adapter + 4 packet mutations)
├── test-offline-adapters.mjs                 # Main adapter test suite (57/57 passed)
├── test-packet.mjs                           # Packet test suite (83 tests)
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
    ├── packet-step01-template-mutation-meta.json
    └── run-meta.json
```

---

## 6. Conclusion & Recommendation

Execution Packet Revision 08 addresses all findings from Codex Verdict 07:
- **EP-01**: Closed via exact template comparison against `STEP_01_ACCEPTED_TEMPLATE` (rejecting unknown options like `--mount`, foreign container names, foreign DB envs, and missing labels), pre-DAG exact 13 step set verification (rejecting `duplicate-step02-missing-step08`), and consistent database isolation checks on `syntheticTargetPort`, `loopbackAddress`, and `forbiddenHostPort`.
- **EP-02**: Remains **CLOSED** and regression verified with single-source report bindings (`PLAYWRIGHT_JSON_OUTPUT_NAME === outputs[0]`) and consumer parsing passing reports with expectedIdentities from plan.
- **EP-03**: Closed via `COMMON_PROCESS_REQUIRED_FIELDS` enforced across all process-backed steps (01-07, 09-11), strict presence and type validation on journey provenance fields (rejecting `reportFile: undefined`, `stepId: null`, `stepId: 7`, and `stepId: undefined`), and authoritative Step 07 counts extraction.

Execution Packet 08 is fully verified and ready for Codex Reviewer 08 evaluation.
