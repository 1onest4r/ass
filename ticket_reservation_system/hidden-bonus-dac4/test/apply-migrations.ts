import { applyD1Migrations, type D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeAll } from "vitest";

beforeAll(async () => {
	const testEnv = env as typeof env & { TEST_MIGRATIONS: D1Migration[] };
	await applyD1Migrations(testEnv.DB, testEnv.TEST_MIGRATIONS.slice(0, 1));
	await testEnv.DB.prepare(
		"INSERT INTO reservations (id, event_id, email, status, cancel_token, total_price) VALUES (?, ?, ?, ?, ?, ?)"
	).bind("legacy-v1-reservation", "E001", "legacy@example.test", "active", "legacy-v1-cancel-token", 30).run();
	await testEnv.DB.prepare(
		"UPDATE events SET available_tickets = available_tickets - 1 WHERE id = ?"
	).bind("E001").run();
	await applyD1Migrations(testEnv.DB, testEnv.TEST_MIGRATIONS.slice(1));
});