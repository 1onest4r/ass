export interface EventRecord {
id: string;
name: string;
price: number;
availableTickets: number;
reservedSeats: number;
}

export const eventRepository = {
async findAll(db: D1Database): Promise<EventRecord[]> {
const result = await db.prepare(
"SELECT events.id, events.name, events.price, events.available_tickets, " +
"COALESCE((SELECT SUM(seat_count) FROM reservations WHERE event_id = events.id AND status = 'active'), 0) AS reserved_seats " +
"FROM events ORDER BY events.name"
).all<{ id: string; name: string; price: number; available_tickets: number; reserved_seats: number }>();
return (result.results ?? []).map(row => ({
id: row.id,
name: row.name,
price: row.price,
availableTickets: row.available_tickets,
reservedSeats: row.reserved_seats
}));
},

async findById(db: D1Database, id: string): Promise<EventRecord | undefined> {
const row = await db.prepare(
"SELECT events.id, events.name, events.price, events.available_tickets, " +
"COALESCE((SELECT SUM(seat_count) FROM reservations WHERE event_id = events.id AND status = 'active'), 0) AS reserved_seats " +
"FROM events WHERE events.id = ?"
).bind(id).first<{ id: string; name: string; price: number; available_tickets: number; reserved_seats: number }>();
if (!row) return undefined;
return {
id: row.id,
name: row.name,
price: row.price,
availableTickets: row.available_tickets,
reservedSeats: row.reserved_seats
};
}
};
