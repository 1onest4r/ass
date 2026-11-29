# Version 1.1 Local Evidence

## Migration
- Applied `0001_initial_schema.sql` locally.
- Applied `0002_seat_count_v11.sql` locally.
- The `reservations.seat_count` column exists as `INTEGER NOT NULL DEFAULT 1`.
- No remote/production migration was applied.

## Seeded D1 State
- `E001` MIU Music Festival: 100 available tickets.
- `E002` AI Conference: 50 available tickets.

## Live API Smoke
- Reserved 3 seats for `E001`.
- Inventory changed from 100 to 97.
- Cancelled the reservation with its private cancellation code.
- Inventory returned from 97 to 100.
- A quantity of 100 was rejected by validation with HTTP 400.
- With inventory set to 2, a 3-seat request returned HTTP 409.
- The low-inventory test was followed by restoring `E001` inventory to 100.

## Test Evidence
- Worker/validation suite: 11 tests passed.
- React UI suite: 4 tests passed.
- React production build completed successfully.

## Security Evidence
- Cancellation codes were generated and tested only in local state.
- No administrator token or real email was added to source or screenshots.
