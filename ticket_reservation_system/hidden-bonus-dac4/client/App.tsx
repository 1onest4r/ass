import { useEffect, useMemo, useState } from "react";
import { cancelReservation, createReservation, getEvents, type EventRecord } from "./api";

const MAX_SEATS = 5;

export default function App() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [search, setSearch] = useState("");
  const [selectedEventId, setSelectedEventId] = useState("");
  const [seatCount, setSeatCount] = useState("1");
  const [cancelId, setCancelId] = useState("");
  const [cancelToken, setCancelToken] = useState("");
  const [reservationCancelToken, setReservationCancelToken] = useState("");
  const [reserving, setReserving] = useState(false);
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
  const selectedEvent = events.find((event) => event.id === selectedEventId);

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
    setReserving(true);
    try {
      const receipt = await createReservation(selectedEventId, quantity);
      setMessage(`Reserved ${receipt.seatCount} seat(s). Reservation ${receipt.reservationId}.`);
      setCancelId(receipt.reservationId);
      setCancelToken(receipt.cancelToken);
      setReservationCancelToken(receipt.cancelToken);
      try {
        await refreshEvents();
      } catch {
        setError("Reservation succeeded, but inventory refresh failed. Your reservation details are still available.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Reservation failed");
    } finally {
      setReserving(false);
    }
  };

  const handleCancel = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await cancelReservation(cancelId, cancelToken);
      setCancelId("");
      setCancelToken("");
      setReservationCancelToken("");
      setMessage("Reservation cancelled. The cancelled seats are available again.");
      try {
        await refreshEvents();
      } catch {
        setError("Cancellation succeeded, but inventory refresh failed. Refresh the event list before booking again.");
      }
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
          {filteredEvents.length === 0 ? <p>No matching events.</p> : filteredEvents.map((event) => (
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
              <span className="availability">
                <strong>{event.reservedSeats}</strong> reserved · {event.availableTickets} available
              </span>
            </button>
          ))}
        </section>

        <aside className="actions">
          <form noValidate onSubmit={handleReserve}>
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
            <button
              className="primary"
              type="submit"
              disabled={reserving || !selectedEvent || selectedEvent.availableTickets < 1 || !filteredEvents.some((event) => event.id === selectedEventId)}
            >
              {reserving ? "Reserving..." : "Reserve seats"}
            </button>
          </form>

          <form onSubmit={handleCancel}>
            <h2>Cancel reservation</h2>
            <label htmlFor="cancel-id">Reservation ID</label>
            <input id="cancel-id" required value={cancelId} onChange={(event) => setCancelId(event.target.value)} />
            <label htmlFor="cancel-token">Private cancellation code</label>
            <input id="cancel-token" type="password" required value={cancelToken} onChange={(event) => setCancelToken(event.target.value)} />
            <button type="submit">Cancel reservation</button>
          </form>

          {reservationCancelToken && (
            <p className="notice">
              Your private cancellation code: <code>{reservationCancelToken}</code>
            </p>
          )}
          {message && <p className="notice success" role="status">{message}</p>}
          {error && <p className="notice error" role="alert">{error}</p>}
        </aside>
      </section>
    </main>
  );
}
