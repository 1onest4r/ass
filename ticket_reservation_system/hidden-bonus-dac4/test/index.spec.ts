import { describe, expect, it } from "vitest";
import { env, exports } from "cloudflare:workers";
import { reservationRepository } from "../src/repositories/reservation.repository";
import {
validateReservationInput,
MAX_SEATS
} from "../src/validation/reservation.validation";

describe("seatCount validation", () => {
for (const seatCount of [1, 3, 5]) {
it(`accepts ${seatCount} seats`, () => {
const result = validateReservationInput({ eventId: "E001", seatCount });
expect(result.valid).toBe(true);
if (result.valid) {
expect(result.value.seatCount).toBe(seatCount);
}
});
}

for (const seatCount of [0, 6, -1, 2.5, "3", null, undefined]) {
it(`rejects invalid seatCount ${String(seatCount)}`, () => {
const result = validateReservationInput({ eventId: "E001", seatCount });
expect(result.valid).toBe(false);
});
}

it("exposes the supported maximum", () => {
expect(MAX_SEATS).toBe(5);
});
});

describe("reservation inventory transactions", () => {
it("reports active reserved seats for each event and excludes cancelled reservations", async () => {
const eventId = `event-${crypto.randomUUID()}`;
await env.DB.prepare(
"INSERT INTO events (id, name, price, available_tickets) VALUES (?, ?, ?, ?)"
).bind(eventId, "Reserved seat count test", 10, 5).run();
await env.DB.batch([
env.DB.prepare(
"INSERT INTO reservations (id, event_id, email, seat_count, status, cancel_token, total_price) VALUES (?, ?, ?, ?, ?, ?, ?)"
).bind(crypto.randomUUID(), eventId, "", 2, "active", crypto.randomUUID(), 20),
env.DB.prepare(
"INSERT INTO reservations (id, event_id, email, seat_count, status, cancel_token, total_price) VALUES (?, ?, ?, ?, ?, ?, ?)"
).bind(crypto.randomUUID(), eventId, "", 3, "cancelled", crypto.randomUUID(), 30)
]);

const response = await exports.default.fetch(new Request("https://example.com/api/events"));
expect(response.status).toBe(200);
const events = await response.json() as Array<{ id: string; reservedSeats: number }>;
expect(events.find((event) => event.id === eventId)?.reservedSeats).toBe(2);
});

it("reports Worker health without accessing mutable resources", async () => {
const response = await exports.default.fetch(new Request("http://127.0.0.1/api/health"));
expect(response.status).toBe(200);
expect(await response.json()).toEqual({ status: "ok" });
});

it("keeps a v1 reservation as one seat and restores it on cancellation", async () => {
const legacy = await env.DB.prepare(
"SELECT seat_count FROM reservations WHERE id = ?"
).bind("legacy-v1-reservation").first<{ seat_count: number }>();
expect(legacy?.seat_count).toBe(1);

const restoredSeats = await reservationRepository.cancel(
env.DB,
"legacy-v1-reservation",
"legacy-v1-cancel-token"
);
const event = await env.DB.prepare(
"SELECT available_tickets FROM events WHERE id = ?"
).bind("E001").first<{ available_tickets: number }>();
expect(restoredSeats).toBe(1);
expect(event?.available_tickets).toBe(100);
});

it("rejects invalid quantities with HTTP 400 without changing inventory", async () => {
const eventId = `event-${crypto.randomUUID()}`;
await env.DB.prepare(
"INSERT INTO events (id, name, price, available_tickets) VALUES (?, ?, ?, ?)"
).bind(eventId, "Invalid quantity test", 10, 5).run();

const response = await exports.default.fetch(new Request("https://example.com/api/reservations", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ eventId, seatCount: 2.5 })
}));
expect(response.status).toBe(400);
const event = await env.DB.prepare(
"SELECT available_tickets FROM events WHERE id = ?"
).bind(eventId).first<{ available_tickets: number }>();
expect(event?.available_tickets).toBe(5);
});

it("rejects incorrect and repeated cancellation without restoring inventory", async () => {
const eventId = `event-${crypto.randomUUID()}`;
await env.DB.prepare(
"INSERT INTO events (id, name, price, available_tickets) VALUES (?, ?, ?, ?)"
).bind(eventId, "Cancellation authorization test", 10, 5).run();
const reserveResponse = await exports.default.fetch(new Request("https://example.com/api/reservations", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ eventId, seatCount: 3 })
}));
const receipt = await reserveResponse.json() as { reservationId: string; cancelToken: string };

const wrongCodeResponse = await exports.default.fetch(new Request(`https://example.com/api/reservations/${receipt.reservationId}/cancel`, {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ cancelToken: "incorrect-token" })
}));
expect(wrongCodeResponse.status).toBe(404);

const cancelRequest = () => exports.default.fetch(new Request(`https://example.com/api/reservations/${receipt.reservationId}/cancel`, {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ cancelToken: receipt.cancelToken })
}));
expect((await cancelRequest()).status).toBe(200);
expect((await cancelRequest()).status).toBe(404);
const event = await env.DB.prepare(
"SELECT available_tickets FROM events WHERE id = ?"
).bind(eventId).first<{ available_tickets: number }>();
expect(event?.available_tickets).toBe(5);
});

it("reserves and cancels the exact quantity through the Worker API", async () => {
const eventId = `event-${crypto.randomUUID()}`;
await env.DB.prepare(
"INSERT INTO events (id, name, price, available_tickets) VALUES (?, ?, ?, ?)"
).bind(eventId, "API integration test", 10, 5).run();

const reserveResponse = await exports.default.fetch(new Request("https://example.com/api/reservations", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ eventId, seatCount: 3 })
}));
const receipt = await reserveResponse.json() as { reservationId: string; seatCount: number; cancelToken: string };
expect(reserveResponse.status).toBe(201);
expect(receipt.seatCount).toBe(3);

const remaining = await env.DB.prepare(
"SELECT available_tickets FROM events WHERE id = ?"
).bind(eventId).first<{ available_tickets: number }>();
expect(remaining?.available_tickets).toBe(2);

const cancelResponse = await exports.default.fetch(new Request(`https://example.com/api/reservations/${receipt.reservationId}/cancel`, {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ cancelToken: receipt.cancelToken })
}));
const cancellation = await cancelResponse.json() as { restoredSeats: number };
expect(cancelResponse.status).toBe(200);
expect(cancellation.restoredSeats).toBe(3);
const restored = await env.DB.prepare(
"SELECT available_tickets FROM events WHERE id = ?"
).bind(eventId).first<{ available_tickets: number }>();
expect(restored?.available_tickets).toBe(5);
});

it("returns HTTP 409 without changing inventory when seats are insufficient", async () => {
const eventId = `event-${crypto.randomUUID()}`;
await env.DB.prepare(
"INSERT INTO events (id, name, price, available_tickets) VALUES (?, ?, ?, ?)"
).bind(eventId, "Insufficient inventory test", 10, 2).run();

const response = await exports.default.fetch(new Request("https://example.com/api/reservations", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ eventId, seatCount: 3 })
}));
expect(response.status).toBe(409);
const event = await env.DB.prepare(
"SELECT available_tickets FROM events WHERE id = ?"
).bind(eventId).first<{ available_tickets: number }>();
const reservations = await env.DB.prepare(
"SELECT COUNT(*) AS count FROM reservations WHERE event_id = ?"
).bind(eventId).first<{ count: number }>();
expect(event?.available_tickets).toBe(2);
expect(reservations?.count).toBe(0);
});

it("does not oversell across ten concurrent last-seat rounds", async () => {
for (let round = 0; round < 10; round += 1) {
const eventId = `event-${crypto.randomUUID()}`;
await env.DB.prepare(
"INSERT INTO events (id, name, price, available_tickets) VALUES (?, ?, ?, ?)"
).bind(eventId, "Concurrency test", 10, 1).run();

const results = await Promise.all([
reservationRepository.create(env.DB, {
id: crypto.randomUUID(), eventId, seatCount: 1, totalPrice: 10, cancelToken: crypto.randomUUID()
}),
reservationRepository.create(env.DB, {
id: crypto.randomUUID(), eventId, seatCount: 1, totalPrice: 10, cancelToken: crypto.randomUUID()
})
]);
const event = await env.DB.prepare(
"SELECT available_tickets FROM events WHERE id = ?"
).bind(eventId).first<{ available_tickets: number }>();
const reservations = await env.DB.prepare(
"SELECT COUNT(*) AS count FROM reservations WHERE event_id = ?"
).bind(eventId).first<{ count: number }>();

expect(results.filter(Boolean)).toHaveLength(1);
expect(event?.available_tickets).toBe(0);
expect(reservations?.count).toBe(1);
}
});

it("restores inventory only once when a reservation is cancelled concurrently", async () => {
const eventId = `event-${crypto.randomUUID()}`;
const reservationId = crypto.randomUUID();
const cancelToken = crypto.randomUUID();
await env.DB.prepare(
"INSERT INTO events (id, name, price, available_tickets) VALUES (?, ?, ?, ?)"
).bind(eventId, "Cancellation test", 10, 0).run();
await env.DB.prepare(
"INSERT INTO reservations (id, event_id, email, seat_count, status, cancel_token, total_price) VALUES (?, ?, ?, ?, ?, ?, ?)"
).bind(reservationId, eventId, "", 2, "active", cancelToken, 20).run();

const results = await Promise.all([
reservationRepository.cancel(env.DB, reservationId, cancelToken),
reservationRepository.cancel(env.DB, reservationId, cancelToken)
]);
const event = await env.DB.prepare(
"SELECT available_tickets FROM events WHERE id = ?"
).bind(eventId).first<{ available_tickets: number }>();

expect(results.filter((restoredSeats) => restoredSeats !== null)).toHaveLength(1);
expect(event?.available_tickets).toBe(2);
});
});
