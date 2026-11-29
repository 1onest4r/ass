import { reservationService } from "../services/reservation.service";
import { validateReservationInput } from "../validation/reservation.validation";
import { eventRepository } from "../repositories/event.repository";

export async function handleReservationRoute(
request: Request,
url: URL,
env: Env
): Promise<Response | null> {
if (request.method === "GET" && url.pathname === "/api/events") {
const events = await eventRepository.findAll(env.ticket_db);
return Response.json(events);
}

if (request.method === "POST" && url.pathname === "/api/reservations") {
let body: unknown;
try { body = await request.json(); } catch {
return Response.json({ error: "Invalid JSON" }, { status: 400 });
}
const validation = validateReservationInput(body);
if (!validation.valid) {
return Response.json({ error: validation.error }, { status: 400 });
}
try {
const reservation = await reservationService.createReservation(env.ticket_db, validation.value);
return Response.json({
reservationId: reservation.id,
seatCount: reservation.seatCount,
cancelToken: reservation.cancelToken
}, { status: 201 });
} catch (error) {
if (error instanceof Error && error.message === "EVENT_NOT_FOUND") {
return Response.json({ error: "Event not found" }, { status: 404 });
}
if (error instanceof Error && error.message === "NOT_ENOUGH_TICKETS") {
return Response.json({ error: "Not enough seats are available." }, { status: 409 });
}
throw error;
}
}

const cancelMatch = url.pathname.match(/^\/api\/reservations\/([^/]+)\/cancel$/);
if (request.method === "POST" && cancelMatch) {
let body: unknown;
try { body = await request.json(); } catch {
return Response.json({ error: "Invalid JSON" }, { status: 400 });
}
const cancelToken = typeof body === "object" && body !== null
? (body as Record<string, unknown>).cancelToken
: undefined;
if (typeof cancelToken !== "string" || cancelToken.length === 0) {
return Response.json({ error: "cancelToken is required" }, { status: 400 });
}
try {
const result = await reservationService.cancelReservation(env.ticket_db, cancelMatch[1], cancelToken);
return Response.json(result);
} catch (error) {
if (error instanceof Error && error.message === "RESERVATION_NOT_FOUND") {
return Response.json({ error: "Reservation not found" }, { status: 404 });
}
throw error;
}
}

return null;
}