export interface EventRecord {
id: string;
name: string;
price: number;
availableTickets: number;
}

export const eventRepository = {
async findAll(db: D1Database): Promise<EventRecord[]> {
const result = await db.prepare(
"SELECT id, name, price, available_tickets FROM events ORDER BY name"
).all<{ id: string; name: string; price: number; available_tickets: number }>();
return (result.results ?? []).map(row => ({
id: row.id,
name: row.name,
price: row.price,
availableTickets: row.available_tickets
}));
},

async findById(db: D1Database, id: string): Promise<EventRecord | undefined> {
const row = await db.prepare(
"SELECT id, name, price, available_tickets FROM events WHERE id = ?"
).bind(id).first<{ id: string; name: string; price: number; available_tickets: number }>();
if (!row) return undefined;
return {
id: row.id,
name: row.name,
price: row.price,
availableTickets: row.available_tickets
};
}
};
