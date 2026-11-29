# Change Request: Group Seat Reservations

## Request
Upgrade the Global Event Ticket Reservation System from Version 1.0 to Version 1.1 so a customer can reserve between 1 and 5 seats in one reservation.

## Approved Scope
- Preserve event search and cancellation behavior.
- Allow a whole-number seat quantity from 1 through 5.
- Validate quantity in React and in the Worker.
- Update inventory by the exact reserved quantity.
- Restore the exact reserved quantity when cancellation succeeds.
- Preserve existing one-seat reservations created before the migration.
- Use atomic D1 operations for inventory changes.
- Keep local D1 migration separate from production deployment.

## Impact Analysis

### React
- Add a controlled seat-count input with a range of 1–5.
- Do not call the reservation API for invalid quantities.
- Show validation, 404, 409, and server-error states.
- Refresh inventory from the server after successful reserve/cancel operations.
- Redact private cancellation codes from screenshots and evidence.

### Worker
- Extend the reservation request contract with `seatCount` or its approved equivalent.
- Reject blanks, decimals, negative values, zero, and values above 5.
- Reject reservations that exceed available inventory with HTTP 409.
- Preserve 400, 404, and 500 behavior.

### D1
- Add `seat_count INTEGER NOT NULL DEFAULT 1` to reservations.
- Add a database constraint limiting seat_count to 1–5.
- Keep old reservation rows compatible with the default value of 1.
- Restore canceled reservations with their stored seat_count.

### Tests
- Unit-test seat validation.
- Test valid quantities 1, 3, and 5.
- Test invalid quantities and HTTP 409 behavior.
- Test successful cancellation and inventory refresh behavior.
- Replace the stale template "Hello World" tests.

## Backward Compatibility
Existing reservations represent one seat and must remain usable. They must not be deleted or reinterpreted as more than one seat.

## Explicitly Deferred
- Medical document upload is outside the Session 2 scope.
- Push/email notification behavior is outside the Session 2 implementation scope.
- Production migration and deployment are deferred to the approved release process.

## Acceptance Criteria
- A valid 1-seat, 3-seat, or 5-seat request is accepted.
- Invalid quantities are rejected before and at the API boundary.
- Available inventory decreases by the exact requested quantity.
- Concurrent requests cannot oversell inventory.
- Cancellation restores the exact reserved quantity.
- Existing one-seat records remain valid after migration.

## Approval
Status: Awaiting approval.
