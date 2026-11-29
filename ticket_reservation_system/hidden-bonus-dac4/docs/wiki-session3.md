# Session 3 Verification Wiki

## Scope
Session 3 verifies the Version 1.1 implementation using real local D1 state, HTTP routes, UI tests, concurrency checks, security boundaries, and CI automation.

## API Integration Evidence
- A 3-seat reservation returns HTTP 201.
- Inventory decreases by exactly 3.
- Insufficient inventory returns HTTP 409.
- Cancellation restores the exact seat_count.
- Existing one-seat behavior remains compatible through the migration default of 1.

## Concurrency Evidence
- Two simultaneous requests for the only remaining seat produce exactly one HTTP 201 and one HTTP 409.
- D1 inventory remains at zero after the successful request.

## Security Evidence
- Quantities above 5 are rejected with HTTP 400.
- Unknown reservation IDs or fake cancellation codes return HTTP 404.
- Private cancellation codes are never written into tests, evidence, or committed screenshots.
- No administrator token or real personal data is committed.

## Regression Evidence
- Worker and D1 tests: 16 passed.
- React UI tests: 4 passed.
- TypeScript typecheck passed.
- Production React build passed.

## Continuous Integration
GitHub Actions runs on pushes to `main` and feature branches and on Pull Requests to `main`.
CI installs from package-lock.json, typechecks, builds, and runs Worker and UI tests.

## Production Status
No remote D1 migration or production deployment is performed in Session 3.
Production release remains a separately approved Session 4 process.
