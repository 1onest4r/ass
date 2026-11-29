# GitHub Issue: Version 1.1 Group Seat Reservations

## Summary
Upgrade one-seat reservations to support 1–5 seats in a single reservation.

## Scope
- Controlled React seat-count input
- Server-side seatCount validation
- Backward-compatible D1 seat_count migration
- Atomic inventory decrement and restoration
- HTTP 400 and 409 handling
- Unit and React UI tests
- Migration and test evidence

## Acceptance Criteria
- Quantities 1, 3, and 5 are accepted.
- Invalid quantities are rejected by React and Worker.
- A 3-seat reservation decreases inventory by exactly 3.
- Cancellation restores exactly the reserved quantity.
- Existing reservations default to seat_count = 1.
- Insufficient inventory returns HTTP 409.

## Verification
- 11 Worker/validation tests passed.
- 4 React UI tests passed.
- TypeScript and production build passed.
- Local D1 migrations applied successfully.
