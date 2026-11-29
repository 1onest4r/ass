CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  available_tickets INTEGER NOT NULL CHECK (available_tickets >= 0)
);

CREATE TABLE IF NOT EXISTS reservations (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  cancel_token TEXT NOT NULL,
  total_price INTEGER NOT NULL,
  FOREIGN KEY (event_id) REFERENCES events(id)
);

INSERT OR IGNORE INTO events (id, name, price, available_tickets) VALUES
  ('E001', 'MIU Music Festival', 30, 100),
  ('E002', 'AI Conference', 50, 50);
