# Reserved Seats Dashboard Proof

## Live deployment

- URL: https://hidden-bonus-dac4.2024054-453.workers.dev
- Worker version: `3f53cccd-519f-459d-bcde-22d01ba872db`
- Production D1: `hidden-bonus-dac4-db`

The event list now shows active reserved seats and remaining seats for each event. The API calculates reserved seats as the sum of `seat_count` for active reservations; cancelled reservations are excluded. The dashboard refreshes this count after a successful reservation or cancellation.

## Production read-only verification

Both production endpoints returned HTTP 200:

- `GET /api/health` returned `{"status":"ok"}`.
- `GET /api/events` returned:

```json
[
  {
    "id": "E002",
    "name": "AI Conference",
    "price": 50,
    "availableTickets": 45,
    "reservedSeats": 5
  },
  {
    "id": "E001",
    "name": "MIU Music Festival",
    "price": 30,
    "availableTickets": 100,
    "reservedSeats": 0
  }
]
```

No production reservation or cancellation was made for this verification.

## Automated verification

- `npm run test:ui`: passed, 16 tests.
- `npx vitest --config vitest.config.mts --run -t "reports active reserved seats"`: passed; confirms active reservations are counted and cancelled reservations are excluded.
- `npm test`: passed, including unit, UI, Worker integration, local HTTP, regression, concurrency, and security suites.
- `npm run typecheck`: passed.
- `npm run build`: passed as part of deployment.
