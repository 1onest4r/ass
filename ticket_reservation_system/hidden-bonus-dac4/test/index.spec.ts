import { env, SELF } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { validateReservationInput, MAX_SEATS } from "../src/validation/reservation.validation";

describe("seatCount validation", () => {
it("accepts one seat", () => {
const result = validateReservationInput({ eventId: "E001", seatCount: 1 });
expect(result.valid).toBe(true);
});

for (const seatCount of [0, 2, 3, 5, 6, -1, 2.5, "1", null, undefined]) {
it(`rejects invalid seatCount ${String(seatCount)} in v1.0`, () => {
expect(validateReservationInput({ eventId: "E001", seatCount }).valid).toBe(false);
});
}

it("exposes the v1.0 maximum", () => expect(MAX_SEATS).toBe(1));
});

async function reserve(eventId: string, seatCount: number) {
return SELF.fetch("https://example.com/api/reservations", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ eventId, seatCount })
});
}

describe("D1 API integration", () => {
beforeEach(async () => {
await env.ticket_db.exec("CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL, available_tickets INTEGER NOT NULL CHECK (available_tickets >= 0))");
await env.ticket_db.exec("CREATE TABLE IF NOT EXISTS reservations (id TEXT PRIMARY KEY, event_id TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active', cancel_token TEXT NOT NULL, total_price INTEGER NOT NULL, FOREIGN KEY (event_id) REFERENCES events(id))");
await env.ticket_db.exec("DELETE FROM reservations");
await env.ticket_db.exec("DELETE FROM events");
await env.ticket_db.exec("INSERT INTO events (id, name, price, available_tickets) VALUES ('E001', 'MIU Music Festival', 30, 100), ('E002', 'AI Conference', 50, 50)");
});

it("reserves one seat and decreases inventory", async () => {
const response = await reserve("E001", 1);
expect(response.status).toBe(201);
const receipt = await response.json<{ reservationId: string; seatCount: number }>();
expect(receipt.seatCount).toBe(1);
const event = await env.ticket_db.prepare("SELECT available_tickets FROM events WHERE id = ?")
.bind("E001").first<{ available_tickets: number }>();
expect(event?.available_tickets).toBe(99);
});

it("returns 409 without overselling when inventory is zero", async () => {
await env.ticket_db.exec("UPDATE events SET available_tickets = 0 WHERE id = 'E001'");
const response = await reserve("E001", 1);
expect(response.status).toBe(409);
});

it("prevents concurrent overselling", async () => {
await env.ticket_db.exec("UPDATE events SET available_tickets = 1 WHERE id = 'E001'");
const responses = await Promise.all([reserve("E001", 1), reserve("E001", 1)]);
expect(responses.filter(response => response.status === 201)).toHaveLength(1);
expect(responses.filter(response => response.status === 409)).toHaveLength(1);
});

it("restores one seat after cancellation", async () => {
const create = await reserve("E001", 1);
const receipt = await create.json<{ reservationId: string; cancelToken: string }>();
const cancel = await SELF.fetch(`https://example.com/api/reservations/${receipt.reservationId}/cancel`, {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ cancelToken: receipt.cancelToken })
});
expect(cancel.status).toBe(200);
const event = await env.ticket_db.prepare("SELECT available_tickets FROM events WHERE id = ?")
.bind("E001").first<{ available_tickets: number }>();
expect(event?.available_tickets).toBe(100);
});

it("rejects group quantities and fake cancellation codes", async () => {
expect((await reserve("E001", 3)).status).toBe(400);
const cancel = await SELF.fetch("https://example.com/api/reservations/unknown/cancel", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ cancelToken: "fake-code" })
});
expect(cancel.status).toBe(404);
});
});
