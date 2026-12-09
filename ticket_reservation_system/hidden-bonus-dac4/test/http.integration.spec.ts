import { describe, expect, it } from "vitest";
import { assertLocalWriteTarget } from "../scripts/local-url.mjs";

interface EventRecord {
	id: string;
	availableTickets: number;
	reservedSeats: number;
}

interface ReservationReceipt {
	reservationId: string;
	seatCount: number;
	cancelToken: string;
}

interface CancellationReceipt {
	restoredSeats: number;
}

const baseUrl = assertLocalWriteTarget("http://127.0.0.1:8787");

function api(path: string, init?: RequestInit): Promise<Response> {
	return fetch(new URL(path, baseUrl), init);
}

describe("local HTTP integration", () => {
	it("reserves and cancels three seats through the local Worker", async () => {
		const health = await api("/api/health");
		expect(health.status).toBe(200);

		const eventsResponse = await api("/api/events");
		expect(eventsResponse.status).toBe(200);
		const events = await eventsResponse.json() as EventRecord[];
		const event = events.find((item) => item.id === "E001");
		expect(event).toBeDefined();
		if (!event || event.availableTickets < 3) throw new Error("Local E001 does not have three available seats");
		const originalInventory = event.availableTickets;
		const originalReservations = event.reservedSeats;

		const reserveResponse = await api("/api/reservations", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ eventId: event.id, seatCount: 3 })
		});
		expect(reserveResponse.status).toBe(201);
		const receipt = await reserveResponse.json() as ReservationReceipt;
		expect(receipt.seatCount).toBe(3);

		let canceled = false;
		try {
			const reservedEvents = await (await api("/api/events")).json() as EventRecord[];
			const reservedEvent = reservedEvents.find((item) => item.id === event.id);
			expect(reservedEvent?.availableTickets).toBe(originalInventory - 3);
			expect(reservedEvent?.reservedSeats).toBe(originalReservations + 3);

			const cancelResponse = await api(`/api/reservations/${encodeURIComponent(receipt.reservationId)}/cancel`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ cancelToken: receipt.cancelToken })
			});
			expect(cancelResponse.status).toBe(200);
			const cancellation = await cancelResponse.json() as CancellationReceipt;
			expect(cancellation.restoredSeats).toBe(3);
			canceled = true;

			const restoredEvents = await (await api("/api/events")).json() as EventRecord[];
			const restoredEvent = restoredEvents.find((item) => item.id === event.id);
			expect(restoredEvent?.availableTickets).toBe(originalInventory);
			expect(restoredEvent?.reservedSeats).toBe(originalReservations);
		} finally {
			if (!canceled) {
				await api(`/api/reservations/${encodeURIComponent(receipt.reservationId)}/cancel`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ cancelToken: receipt.cancelToken })
				});
			}
		}
	});
});