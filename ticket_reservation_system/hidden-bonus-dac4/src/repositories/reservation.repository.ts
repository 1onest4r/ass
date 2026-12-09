export interface ReservationRecord {
id: string;
eventId: string;
seatCount: number;
totalPrice: number;
cancelToken: string;
}

export const reservationRepository = {
async create(
db: D1Database,
reservation: ReservationRecord
): Promise<ReservationRecord | null> {
const update = db.prepare(
"UPDATE events SET available_tickets = available_tickets - ? WHERE id = ? AND available_tickets >= ?"
).bind(reservation.seatCount, reservation.eventId, reservation.seatCount);
const insert = db.prepare(
"INSERT INTO reservations (id, event_id, email, seat_count, status, cancel_token, total_price) SELECT ?, ?, ?, ?, 'active', ?, ? WHERE changes() = 1"
).bind(reservation.id, reservation.eventId, "", reservation.seatCount, reservation.cancelToken, reservation.totalPrice);
const results = await db.batch([update, insert]);
if (results[0].meta.changes !== 1 || results[1].meta.changes !== 1) return null;
return reservation;
},

async cancel(
db: D1Database,
id: string,
cancelToken: string
): Promise<number | null> {
const reservation = await db.prepare(
"SELECT event_id, seat_count, status FROM reservations WHERE id = ? AND cancel_token = ?"
).bind(id, cancelToken).first<{ event_id: string; seat_count: number; status: string }>();
if (!reservation || reservation.status !== "active") return null;
const results = await db.batch([
db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ? AND cancel_token = ? AND status = 'active'").bind(id, cancelToken),
db.prepare("UPDATE events SET available_tickets = available_tickets + ? WHERE id = ? AND changes() = 1").bind(reservation.seat_count, reservation.event_id)
]);
if (results[0].meta.changes !== 1 || results[1].meta.changes !== 1) return null;
return reservation.seat_count;
}
};