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
"INSERT INTO reservations (id, event_id, email, status, cancel_token, total_price) VALUES (?, ?, ?, 'active', ?, ?)"
).bind(reservation.id, reservation.eventId, "", reservation.cancelToken, reservation.totalPrice);
const results = await db.batch([update, insert]);
if (results[0].meta.changes !== 1) return null;
return reservation;
},

async cancel(
db: D1Database,
id: string,
cancelToken: string
): Promise<number | null> {
const reservation = await db.prepare(
"SELECT event_id, status FROM reservations WHERE id = ? AND cancel_token = ?"
).bind(id, cancelToken).first<{ event_id: string; status: string }>();
if (!reservation || reservation.status !== "active") return null;
const results = await db.batch([
db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ? AND status = 'active'").bind(id),
db.prepare("UPDATE events SET available_tickets = available_tickets + 1 WHERE id = ?").bind(reservation.event_id)
]);
if (results[0].meta.changes !== 1) return null;
return 1;
}
};