# Session 4 Release Checklist

## Release Status
Status: Blocked pending instructor approval and real Cloudflare resource configuration.

## Verified On 2026-11-29
- Cloudflare account: `2024054@miu.edu.mn`
- Account ID: `ca97d17edaf39b438b2d11cd21042ff7`
- Wrangler authentication is active.
- `hidden-bonus-dac4` has no deployed Worker in this account.
- The current D1 configuration uses placeholder ID `ticket-db-local`, which is not a valid remote UUID.
- No remote D1 migration has been applied.
- No remote Worker deployment has been performed.
- No `v1.0.0` Git tag exists locally or remotely.

## Required Human Decisions
1. Confirm the Cloudflare account is the intended production account.
2. Supply or create the real D1 database name and UUID for `ticket-db`.
3. Confirm whether to create a baseline Worker named `hidden-bonus-dac4`.
4. Confirm whether Version 1.0 baseline code can be reconstructed and tag `v1.0.0` approved.
5. Approve production D1 migration `0001_initial_schema.sql` before Version 1.1 migration `0002_seat_count_v11.sql`.
6. Approve creation of a real administrator token.

## Required Release Sequence
1. Human approval.
2. Verify Wrangler account and resource IDs.
3. Create or select the real remote D1 database.
4. Replace placeholder `database_id` in `wrangler.jsonc`.
5. Generate Wrangler types.
6. Create and verify `v1.0.0` baseline tag.
7. Apply only the Version 1.0 migration remotely.
8. Build and deploy Version 1.0.
9. Preserve one Version 1.0 reservation with `seat_count` not yet required.
10. Record Worker version and deployment URL.
11. Human approval for Version 1.1 upgrade.
12. Apply `0002_seat_count_v11.sql` to the approved remote database.
13. Deploy and verify Version 1.1.

## Explicit Stops
- Do not create or guess a D1 UUID.
- Do not deploy from a placeholder configuration.
- Do not apply `0002_seat_count_v11.sql` before the Version 1.0 baseline is verified.
- Do not create an administrator token until the approved Worker exists.
- Do not report success until command status, deployment URL, and Worker version are verified.
