import { env, SELF } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import {
validateReservationInput,
MAX_SEATS
} from "../src/validation/reservation.validation";

describe("seatCount validation", () => {
for (const seatCount of [1, 3, 5]) {
it(`accepts ${seatCount} seats`, () => {
const result = validateReservationInput({ eventId: "E001", seatCount });
expect(result.valid).toBe(true);
if (result.valid) expect(result.value.seatCount).toBe(seatCount);
});
}

for (const seatCount of [0, 6, -1, 2.5, "3", null, undefined]) {
it(`rejects invalid seatCount ${String(seatCount)}`, () => {
expect(validateReservationInput({ eventId: "E001", seatCount }).valid).toBe(false);
});
}

it("exposes the supported maximum", () => expect(MAX_SEATS).toBe(5));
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
await env.DB.exec("CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL, available_tickets INTEGER NOT NULL CHECK (available_tickets >= 0))");
await env.DB.exec("CREATE TABLE IF NOT EXISTS reservations (id TEXT PRIMARY KEY, event_id TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', seat_count INTEGER NOT NULL DEFAULT 1 CHECK (seat_count BETWEEN 1 AND 5), status TEXT NOT NULL DEFAULT 'active', cancel_token TEXT NOT NULL, total_price INTEGER NOT NULL, FOREIGN KEY (event_id) REFERENCES events(id))");
await env.DB.exec("DELETE FROM reservations");
await env.DB.exec("DELETE FROM events");
await env.DB.exec("INSERT INTO events (id, name, price, available_tickets) VALUES ('E001', 'MIU Music Festival', 30, 100), ('E002', 'AI Conference', 50, 50)")
});

it("reserves three seats and decreases inventory", async () => {
const response = await reserve("E001", 3);
expect(response.status).toBe(201);
const receipt = await response.json<{ reservationId: string; seatCount: number; cancelToken: string }>();
expect(receipt.seatCount).toBe(3);
const event = await env.DB.prepare("SELECT available_tickets FROM events WHERE id = ?")
.bind("E001").first<{ available_tickets: number }>();
expect(event?.available_tickets).toBe(97);
});

it("returns 409 without overselling when inventory is insufficient", async () => {
await env.DB.exec("UPDATE events SET available_tickets = 2 WHERE id = 'E001'");
const response = await reserve("E001", 3);
expect(response.status).toBe(409);
expect(await response.text()).toContain("Not enough seats");
});

it("prevents concurrent overselling", async () => {
await env.DB.exec("UPDATE events SET available_tickets = 1 WHERE id = 'E001'");
const responses = await Promise.all([reserve("E001", 1), reserve("E001", 1)]);
expect(responses.filter(response => response.status === 201)).toHaveLength(1);
expect(responses.filter(response => response.status === 409)).toHaveLength(1);
});

it("restores exact seat_count after cancellation", async () => {
const create = await reserve("E001", 3);
const receipt = await create.json<{ reservationId: string; cancelToken: string }>();
const cancel = await SELF.fetch(`https://example.com/api/reservations/${receipt.reservationId}/cancel`, {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ cancelToken: receipt.cancelToken })
});
expect(cancel.status).toBe(200);
const event = await env.DB.prepare("SELECT available_tickets FROM events WHERE id = ?")
.bind("E001").first<{ available_tickets: number }>();
expect(event?.available_tickets).toBe(100);
});

it("rejects invalid quantities and fake cancellation codes", async () => {
const invalid = await reserve("E001", 6);
expect(invalid.status).toBe(400);
const cancel = await SELF.fetch("https://example.com/api/reservations/unknown/cancel", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ cancelToken: "fake-code" })
});
expect(cancel.status).toBe(404);
});
});
