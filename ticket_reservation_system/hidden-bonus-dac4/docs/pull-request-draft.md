# Pull Request: Add 1–5 seat reservations

## Summary
Adds Version 1.1 group-seat reservation support while preserving one-seat records.

## Changes
- React controlled seat quantity selector
- Worker seatCount validation
- D1 migration adding seat_count with default 1
- Atomic inventory decrement and exact cancellation restoration
- HTTP 400/409 behavior
- Unit and UI test coverage
- Change-request and evidence documentation

## Verification
- `npm run typecheck`
- `npm run build`
- `npm run test:all`
- 11 Worker/validation tests passed
- 4 React UI tests passed
- Local D1 migration and smoke evidence completed

## Review Checklist
- Existing reservations remain compatible.
- No production migration or deployment is included.
- No administrator tokens or private cancellation codes are committed.

## Source
Branch: `feature/v1.1-seat-quantity`
Commit: `701810e`
