import { eventRepository } from "../repositories/event.repository";
import { reservationRepository } from "../repositories/reservation.repository";

export interface CreateReservationCommand {
eventId: string;
seatCount: number;
}

export const reservationService = {
async createReservation(db: D1Database, command: CreateReservationCommand) {
const event = await eventRepository.findById(db, command.eventId);
if (!event) throw new Error("EVENT_NOT_FOUND");
if (command.seatCount > event.availableTickets) {
throw new Error("NOT_ENOUGH_TICKETS");
}
const reservation = {
id: crypto.randomUUID(),
eventId: event.id,
seatCount: command.seatCount,
totalPrice: event.price * command.seatCount,
cancelToken: crypto.randomUUID()
};
const created = await reservationRepository.create(db, reservation);
if (!created) throw new Error("NOT_ENOUGH_TICKETS");
return created;
},

async cancelReservation(db: D1Database, id: string, cancelToken: string) {
const restoredSeats = await reservationRepository.cancel(db, id, cancelToken);
if (restoredSeats === null) throw new Error("RESERVATION_NOT_FOUND");
return { reservationId: id, restoredSeats };
}
};