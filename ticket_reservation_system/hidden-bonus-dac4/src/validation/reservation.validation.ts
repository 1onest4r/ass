export interface ReservationInput {
eventId: string;
seatCount: number;
}

export const MAX_SEATS = 5;

export function validateReservationInput(
data: unknown
):
| { valid: true; value: ReservationInput }
| { valid: false; error: string } {
if (typeof data !== "object" || data === null) {
return { valid: false, error: "Request body must be an object" };
}
const body = data as Record<string, unknown>;
if (typeof body.eventId !== "string" || body.eventId.trim().length === 0) {
return { valid: false, error: "eventId is required" };
}
const seatCount = body.seatCount;
if (typeof seatCount !== "number" || !Number.isInteger(seatCount)) {
return { valid: false, error: "seatCount must be an integer" };
}
if (seatCount < 1 || seatCount > MAX_SEATS) {
return {
valid: false,
error: `Choose a whole number of seats from 1 to ${MAX_SEATS}.`
};
}
return {
valid: true,
value: { eventId: body.eventId, seatCount }
};
}