import { useEffect, useMemo, useState } from "react";
import { cancelReservation, createReservation, getEvents, type EventRecord } from "./api";

const MAX_SEATS = 1;

export default function App() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [search, setSearch] = useState("");
  const [selectedEventId, setSelectedEventId] = useState("");
  const [seatCount, setSeatCount] = useState("1");
  const [cancelId, setCancelId] = useState("");
  const [cancelToken, setCancelToken] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const refreshEvents = async () => {
    setEvents(await getEvents());
  };

  useEffect(() => {
    refreshEvents()
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load events"))
      .finally(() => setLoading(false));
  }, []);

  const filteredEvents = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return keyword
      ? events.filter((event) => event.name.toLowerCase().includes(keyword) || event.id.toLowerCase().includes(keyword))
      : events;
  }, [events, search]);

  useEffect(() => {
    if (!selectedEventId && filteredEvents.length > 0) setSelectedEventId(filteredEvents[0].id);
  }, [filteredEvents, selectedEventId]);

  const handleReserve = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    setError("");
    const quantity = Number(seatCount);
    if (seatCount.trim() === "" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_SEATS) {
      setError(`Choose a whole number of seats from 1 to ${MAX_SEATS}.`);
      return;
    }
    if (!selectedEventId) {
      setError("Choose an event.");
      return;
    }
    try {
      const receipt = await createReservation(selectedEventId, quantity);
      await refreshEvents();
      setMessage(`Reserved ${receipt.seatCount} seat(s). Reservation ${receipt.reservationId}.`);
      setCancelId(receipt.reservationId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Reservation failed");
    }
  };

  const handleCancel = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await cancelReservation(cancelId, cancelToken);
      setCancelToken("");
      await refreshEvents();
      setMessage("Reservation cancelled. The cancelled seats are available again.");
    } catch (cause) {
      setCancelToken("");
      setError(cause instanceof Error ? cause.message : "Cancellation failed");
    }
  };

  if (loading) return <main className="shell"><p>Loading events...</p></main>;

  return (
    <main className="shell">
      <header className="masthead">
        <div>
          <p className="eyebrow">Galactic Gateway</p>
          <h1>Event ticket reservation</h1>
        </div>
        <label className="search">
          <span>Search events</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Destination or event" />
        </label>
      </header>

      <section className="workspace">
        <section className="event-list" aria-label="Events">
          {filteredEvents.map((event) => (
            <button
              type="button"
              className={selectedEventId === event.id ? "event-row selected" : "event-row"}
              key={event.id}
              onClick={() => setSelectedEventId(event.id)}
            >
              <span>
                <strong>{event.name}</strong>
                <small>{event.id}</small>
              </span>
              <span className="availability">{event.availableTickets} seats</span>
            </button>
          ))}
        </section>

        <aside className="actions">
          <form onSubmit={handleReserve}>
            <h2>Reserve seats</h2>
            <label htmlFor="event-id">Event</label>
            <select id="event-id" value={selectedEventId} onChange={(event) => setSelectedEventId(event.target.value)}>
              {filteredEvents.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}
            </select>
            <label htmlFor="seat-count">Number of seats (1–{MAX_SEATS})</label>
            <input
              id="seat-count"
              type="number"
              min="1"
              max={MAX_SEATS}
              step="1"
              required
              value={seatCount}
              onChange={(event) => setSeatCount(event.target.value)}
            />
            <button className="primary" type="submit">Reserve seats</button>
          </form>

          <form onSubmit={handleCancel}>
            <h2>Cancel reservation</h2>
            <label htmlFor="cancel-id">Reservation ID</label>
            <input id="cancel-id" required value={cancelId} onChange={(event) => setCancelId(event.target.value)} />
            <label htmlFor="cancel-token">Private cancellation code</label>
            <input id="cancel-token" type="password" required value={cancelToken} onChange={(event) => setCancelToken(event.target.value)} />
            <button type="submit">Cancel reservation</button>
          </form>

          {message && <p className="notice success" role="status">{message}</p>}
          {error && <p className="notice error" role="alert">{error}</p>}
        </aside>
      </section>
    </main>
  );
}
