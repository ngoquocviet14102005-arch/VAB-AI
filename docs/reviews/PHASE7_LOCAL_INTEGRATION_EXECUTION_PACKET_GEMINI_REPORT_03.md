# Gemini Technical Report 03 — Local Integration Execution Packet 03 (Fix 02, Residual Cases)

**Date**: 13/11/2026, Asia/Saigon  
**Workspace**: `D:\VAB AI` (Windows PowerShell, Node.js v24.15.0)  
**Input Documents**:
- [Codex Verdict 02 on Execution Packet 02](file:///d:/VAB%20AI/docs/reviews/PHASE7_LOCAL_INTEGRATION_EXECUTION_PACKET_CODEX_VERDICT_02.md)
- [Reviewer 02 Probes & Metadata](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet-codex-review02/independent-probes.json)
- [Reviewer 02 Residual Controls Audit](file:///d:/VAB%20AI/work/phase7/local-integration-execution-packet-codex-review02/residual-controls.json)
- Accepted Reviewer Candidate 06: `work/phase7/local-integration-offline-adapter-codex-review06/reviewer-candidate/`

**Output Directory**: `work/phase7/local-integration-execution-packet03/`

---

## 1. Executive Summary & Review Scope

This technical report documents the complete remediation of residual findings **EP-01**, **EP-02**, and **EP-03** identified in Codex Verdict 02. All work is strictly self-contained within `work/phase7/local-integration-execution-packet03/` and operates under a **DRY-RUN ONLY** policy with zero live infrastructure, zero product source modifications, and 100% preservation of the dirty working tree baseline.

### Key Verification Metrics
- **Candidate Provenance**: 6/6 candidate files are byte-identical with accepted candidate 06 (SHA-256 for `step07b-corpus-query.sql` is `3f671f7037fcf323e619987f371aa19aecdd4269399d9cf3ce470128b2591f6d`).
- **Packet Test Suite**: 34/34 passed (0 failed), actual exit code 0.
- **Main Offline Adapter Suite**: 57/57 passed (0 failed), actual exit code 0.
- **Negative Mutation Suite**: Control 57/57 passed (exit 0); defective provider mutation 56/57 passed, 1 failed (actual exit 1).
- **Offline Fake Composition Simulation**: 13/13 stages executed and logged; cleanup stage reached; 1 shutdown message observed; primary error `null`; overall success `true`.
- **Preservation Check**: 252/252 `src/` files, 909/909 Reviewer 02 snapshot files, 785/785 Reviewer 01 snapshot files, and 714/714 Offline 06 snapshot files verified byte-for-byte with 0 changes and 0 additions to protected code paths.

---

## 2. Detailed Technical Fixes

### 2.1. EP-01 — Strict Manifest Schema, Argv Token Parsing, & Path Containment

Codex Verdict 02 identified that 6 reviewer cases bypassed packet integrity validation and emitted execution plans with actual exit code 0. In Packet 03, `entrypoint.mjs` was upgraded with comprehensive pre-generation gate assertions:

1. **Exact DSN Validator**:
   - Manifest `targetSyntheticDsn` in both `databaseIsolation` and `isolationArchitecture.networkIsolation` is validated strictly against `ALLOWED_SYNTHETIC_DSN` (`"postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_integration_synthetic"`).
   - In addition, `validateSyntheticDatabaseUrl(d)` verifies exact username, password, hostname, and database name.
   - *Reviewer Case 2 (`foreign-dsn`)*: `postgresql://foreign:fake@remote.invalid:15432/foreign_database` is immediately rejected with `INVALID_TARGET_SYNTHETIC_DSN`.

2. **Mandatory Dependency Set Validation**:
   - `validateDependencyGraph(steps)` now enforces both graph acyclicity (via DFS) and mandatory prerequisite sets defined in `EXPECTED_MANDATORY_DEPENDENCIES`:
     - Step 02 requires Step 01
     - Step 03 requires Step 02
     - Step 04 requires Step 03
     - Step 05 requires Step 04
     - Step 06 and Step 07 require Step 05
     - Step 07B requires Step 07
     - Step 08 requires Step 07B
     - Journeys 09, 10, 11 and Teardown 12 require Step 08
   - *Reviewer Case 1 (`missing-required-dependency`)*: When Step 08 dependencies are set to `[]`, integrity fails with `MISSING_REQUIRED_DEPENDENCY: Step STEP-08-START-ISOLATED-APP-SERVER missing required dependency STEP-07B-VERIFY-POSTBACKFILL-CORPUS-VECTOR`.

3. **Structured Argv Token Parsing for Step 01**:
   - Replaced substring search with tokenized CLI argument parsing for `-p`, `--publish`, `--publish=<val>`, `-l`, `--label`, `--label=<val>`, and `--name`:
     - Asserts that publish arguments count is *exactly 1* and its value strictly equals `"127.0.0.1:15432:5432"`.
     - Asserts that both `--label owner=vab-test-runner` and `--label runId={runId}` are present.
     - Asserts container name is strictly `vab-synth-{runId}`.
   - *Reviewer Case 3 (`additional-forbidden-publish`)*: Adding `--publish=127.0.0.1:5432:5432` results in 2 publish arguments and is rejected with `STEP_01_COMMAND_MUST_HAVE_EXACTLY_ONE_PUBLISH_127_0_0_1_15432_5432`.
   - *Reviewer Case 4 (`missing-ownership-labels`)*: Dropping label arguments is rejected with `STEP_01_COMMAND_MISSING_MANDATORY_OWNERSHIP_LABELS`.

4. **Output Path Containment Enforcement**:
   - Every step's `outputs` array is inspected. All target paths must start with `{runRoot}` or `{reportsDir}`. Any output containing path traversal `..` or pointing to repository files (e.g. `package.json`) triggers immediate failure.
   - *Reviewer Case 5 (`outside-run-output`)*: Setting Step 02 output to `package.json` is rejected with `STEP_OUTPUT_OUTSIDE_RUN_ROOT`.

5. **Existing Command Bindings Verification**:
   - Asserts script bindings for CLI steps: Step 02 and 04 must use `scripts/check-database.mjs`; Step 03 must use `scripts/migrate.mjs`.
   - *Reviewer Case 6 (`wrong-migration-binding`)*: Pointing Step 03 to `scripts/not-an-accepted-migration.mjs` is rejected with `STEP_03_WRONG_MIGRATION_BINDING`.

---

### 2.2. EP-02 — Library Function vs CLI Binding Separation & General Step Clean Env Maps

Codex Verdict 02 noted that Step 07B (`corpus-verifier.mjs`) and Step 12 (`result-and-preservation-guards.mjs`) were declared as runnable CLI commands at repository root where no such files exist, and general steps lacked explicit `options.env` mappings in `execution-plan.json`.

1. **Binding Classification (Function vs CLI)**:
   - In `execution-manifest.json` and `execution-plan.json`:
     - Steps 01–07 and 08–11 are classified as `bindingType: "cli"`.
     - Step 07B is classified as `bindingType: "function"`, `implementationState: "IMPLEMENTED_WORK_OWNED_FUNCTION"`, with `functionBinding`:
       ```json
       {
         "module": "work/phase7/local-integration-execution-packet03/corpus-verifier.mjs",
         "export": "verifyCorpusReadiness",
         "callingConvention": "ESM_FUNCTION_CALL",
         "cliStatus": "NOT_STANDALONE_CLI",
         "cliProposedRunner": "PROPOSED_WORK_RUNNER"
       }
       ```
     - Step 12 is classified as `bindingType: "function"`, `implementationState: "IMPLEMENTED_WORK_OWNED_FUNCTION"`, with `functionBinding`:
       ```json
       {
         "module": "work/phase7/local-integration-execution-packet03/result-and-preservation-guards.mjs",
         "export": "executeGuardedCleanup",
         "callingConvention": "ESM_FUNCTION_CALL",
         "cliStatus": "NOT_STANDALONE_CLI",
         "cliProposedRunner": "PROPOSED_WORK_RUNNER"
       }
       ```
   - Clarified in status notes that standalone root CLI scripts do not exist, eliminating confusion for downstream tooling.

2. **Full Clean Environment Maps for ALL Steps**:
   - `generateExecutionPlan` now generates explicit `options.env` for all 13 steps using `buildChildEnv(runContext)`.
   - Every step in `execution-plan.json` carries:
     - `DATABASE_URL`: exact synthetic DSN (`127.0.0.1:15432`).
     - `APP_URL`: `http://127.0.0.1:3000`.
     - `OBJECT_STORAGE_LOCAL_ROOT`: `{storageRoot}`.
     - `AI_PROVIDER` / `EMBEDDING_PROVIDER`: `"fake"`.
     - `LIVE_AI_ENABLED`: `"false"`.
     - `AUTH_SECRET`: run-isolated secret.
     - `PLAYWRIGHT_JSON_OUTPUT_NAME`: populated for Playwright steps inside `{reportsDir}`.
   - Verified that `hasExplicitEnv: true` across 13/13 steps in the generated plan.

---

### 2.3. EP-03 — Counts Output Parsing, Strict Booleans, Exit Code Propagation, & Startup Child Unwind

Codex Verdict 02 noted that the wrapper assumed counts from exit 0, allowed string `"false"` in schema predicates, hardcoded exit 0 for Playwright reports, and dropped child handles on server startup failure.

1. **Mandatory Output Counts Extraction for Step 07**:
   - Implemented `extractStep07Counts(res07)` in `orchestration.mjs`:
     - Strictly inspects `res07.stdout` for valid JSON counts emitted by `scripts/embed-backfill.ts`.
     - Accepts explicit counts object only when numeric `ready`, `skipped`, and `failed` fields are present.
     - If counts are missing (e.g. bare `{ exitCode: 0 }`), throws `STEP_07_COUNTS_MISSING_IN_OUTPUT` immediately without generating a synthetic success envelope.
     - If parsed counts have `failed > 0` (e.g. `{ ready: 0, skipped: 0, failed: 2 }`), throws `STEP_07_BACKFILL_FAILED`.
   - Prevents downstream stages from receiving an invalid or defaulted readiness envelope.

2. **Strict Boolean Verification for Step 04**:
   - `orchestration.mjs` enforces strict boolean equality:
     ```javascript
     if (
       !res04 ||
       res04.vectorInstalled !== true ||
       res04.vectorColumnValid !== true ||
       res04.activeVersionIndexExists !== true
     ) {
       throw new Error("STEP_04_SCHEMA_PREDICATES_NOT_MET");
     }
     ```
   - String `"false"` or truthy non-boolean values trigger immediate rejection.

3. **Playwright Actual Exit Code Propagation**:
   - In Journeys 09, 10, and 11, `orchestration.mjs` extracts `actualExitCode` from the step response (`stepReport?.actualExitCode ?? stepReport?.exitCode ?? 0`).
   - Passes `actualExitCode` into `parsePlaywrightJsonResults(report, { actualExitCode, ... })`.
   - A passing report returned alongside `actualExitCode: 1` is rejected with `NON_ZERO_EXIT_CODE_1`.

4. **Child Process Ownership and Startup Failure Unwinding**:
   - Wrapped `forkFn` in `orchestration.mjs` to intercept and register `acquiredServerChild` the instant the process is created.
   - If `startServer` resolves `{ success: false, child: ... }` (e.g. child emits error before readiness probe succeeds), `acquiredServerChild = startRes.child` is retained before throwing `STEP_08_SERVER_START_FAILED`.
   - In the `finally` block, `lifecycleManager.stopServer(acquiredServerChild, runContext.runId)` is invoked:
     - Sends `{ type: "shutdown" }` message via IPC.
     - Increments `callCounters.serverShutdownMessages` and external mock `earlyChildShutdownCalls`.
     - Confirms child termination and sets `serverStopped: true`.
   - Completely eliminates orphaned server child handles on startup failures.

5. **Failure Outcome & Resource Isolation**:
   - Guaranteed cleanup in `finally` preserves `primaryError` (e.g. journey error or startup error) and marks `overallSuccess = false` when cleanup fails or when any step fails.

---

## 3. Test Suites & Verification Results

### 3.1. Packet Test Suite (`test-packet.mjs`)
34 independent unit and integration tests executed in `work/phase7/local-integration-execution-packet03/`:
- **EP-01**: 18 tests (integrity, hashes, step count, step IDs, dependency cycle, unknown dependency, policy refusal, candidate mutation, bad publish, 6 reviewer manifest cases, dry-run CLI exit 0, execution flags refusal exit 1).
- **EP-02**: 8 tests (Step 01 Plan 05 contract, Step 03 migrate binding, Step 04 check-database binding, Step 07B/12 function binding separation, full-step clean env maps, Journeys 09/10/11 AST identities & personas).
- **EP-03**: 8 tests (happy path 13-stage composition, missing Step 07 counts, stdout failed counts, Step 04 string boolean rejection, journey nonzero exit rejection, startup error child shutdown unwind, missing counts artifact gating, primary journey error preservation during cleanup failure).

**Outcome**: 34/34 passed (0 failed), actual exit code 0.

### 3.2. Main Offline Adapter Suite (`test-offline-adapters.mjs`)
57 tests covering the 6 accepted candidate adapter modules:
- OA-01: Plan builder & target contracts (12 tests)
- OA-02: Server lifecycle manager (12 tests)
- OA-03: Corpus verifier (11 tests)
- OA-04: Report parsing & preservation (11 tests)
- OA-05: Guarded cleanup & phase evidence (11 tests)

**Outcome**: 57/57 passed (0 failed), actual exit code 0.

### 3.3. Negative Mutation Suite (`test-negative-mutation.mjs`)
- Control run: 57/57 passed, actual exit code 0.
- Defective run (corpus provider check disabled): 56/57 passed, 1 failed (`testCorpusVerifierRejectingNonFakeProvider`), actual exit code 1.
- Evidence saved to `author-control/` and `author-negative/`.

### 3.4. Offline Fake Composition Simulation (`fake-composition.mjs`)
- Successfully completed full 13-stage flow.
- Call counters: `step01: 1, step02: 1, step03: 1, step04: 1, step05: 1, step06: 1, step07: 1, step07B: 1, step08: 1, step09: 1, step10: 1, step11: 1, step12: 1`.
- Clean shutdown messages observed: 1.
- Audit written to `fake-composition-audit.json`.

---

## 4. Preservation & Invariants Audit

The preservation checker (`preservation-check.mjs`) was executed against all historical review snapshots:

| Baseline Category | Total Files | Files Changed | Files Added | Result |
| :--- | :--- | :--- | :--- | :--- |
| **Product Source (`src/`)** | 252 | 0 | 0 | **PASSED** |
| **Reviewer 02 Protected Files** | 909 | 0 | 0 | **PASSED** |
| **Reviewer 01 Protected Files** | 785 | 0 | 0 | **PASSED** |
| **Offline Reviewer 06 Protected Files** | 714 | 0 | 0 | **PASSED** |
| **Preflight 01..05 Historical Files** | All | 0 | 0 | **PASSED** |
| **Protected Code Paths (`src`, `scripts`, `e2e`, `drizzle`)** | All | 0 | 0 | **PASSED** |

Audit output recorded in `preservation-audit.json` with `allClean: true`.

---

## 5. Packet Artifact Inventory

Directory: `work/phase7/local-integration-execution-packet03/`

| File | Purpose | Status / Provenance |
| :--- | :--- | :--- |
| `execution-manifest.json` | 13-step integration manifest with function/CLI binding separation | Updated for Packet 03 |
| `entrypoint.mjs` | Dry-run CLI, pre-generation gates, tokenized argv parser | Updated for Packet 03 |
| `execution-plan.json` | Generated offline dry-run plan with explicit env maps | Generated via `entrypoint.mjs` |
| `orchestration.mjs` | Work-owned orchestration with strict counts and child tracking | Updated for Packet 03 |
| `fake-composition.mjs` | End-to-end fake simulation harness | Updated for Packet 03 |
| `fake-composition-audit.json` | 13-stage simulation execution log | Generated via `fake-composition.mjs` |
| `test-packet.mjs` | 34-test packet verification suite | Updated for Packet 03 (34/34 pass) |
| `packet-test-results.json` | Packet suite test results summary | Generated via `test-packet.mjs` |
| `preservation-check.mjs` | Multi-snapshot dirty working tree preservation checker | Updated for Packet 03 |
| `preservation-audit.json` | Preservation audit report (`allClean: true`) | Generated via `preservation-check.mjs` |
| `test-negative-mutation.mjs` | Provider defect mutation verification harness | Updated for Packet 03 |
| `author-control/` | Control run results (`adapter-results.json`, `run-meta.json`) | Generated via mutation suite |
| `author-negative/` | Defective run results (`adapter-results.json`, `run-meta.json`) | Generated via mutation suite |
| `admin-phase7-smoke.spec.draft.ts` | Work-owned proposed admin spec draft | Byte-identical with candidate 06 |
| `corpus-verifier.mjs` | Chunk readiness verifier | Byte-identical with candidate 06 |
| `guard-and-plan-builder.mjs` | Pre-command guards & Playwright plan builder | Byte-identical with candidate 06 |
| `result-and-preservation-guards.mjs`| Teardown & preservation guards | Byte-identical with candidate 06 |
| `server-lifecycle.mjs` | App server lifecycle & journal manager | Byte-identical with candidate 06 |
| `step07b-corpus-query.sql` | SQL addendum query | Byte-identical with candidate 06 |
| `test-offline-adapters.mjs` | 57-test adapter verification suite | Byte-identical with candidate 06 |

---

## 6. Conclusion & Current Standing

Packet 03 resolves all residual concerns raised in Codex Verdict 02:
1. **EP-01**: Closed via tokenized argv parsing, exact DSN verification, mandatory dependency sets, output containment, and script binding validation.
2. **EP-02**: Closed via clear separation of `bindingType: "function"` for libraries (Step 07B, 12) vs `"cli"`, and full explicit `options.env` generation across all 13 steps.
3. **EP-03**: Closed via mandatory stdout counts parsing, strict boolean verification, Playwright exit code propagation, and child process tracking with graceful IPC unwinding on startup/journey failure.

The packet remains strictly **DRY-RUN ONLY**. No network connections, database operations, Docker commands, or server launches have been performed or requested. Canonical R08 status remains `NOT_VERIFIED_NOT_READY`. Packet 03 is ready for Codex review.
