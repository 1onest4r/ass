export interface EventRecord {
  id: string;
  name: string;
  price: number;
  availableTickets: number;
  reservedSeats: number;
}

export interface ReservationReceipt {
  reservationId: string;
  seatCount: number;
  cancelToken: string;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => ({}));
  const record = typeof body === "object" && body !== null
    ? body as Record<string, unknown>
    : {};
  if (!response.ok) {
    throw new Error(typeof record.error === "string" ? record.error : "Request failed");
  }
  return body as T;
}

export async function getEvents(): Promise<EventRecord[]> {
  const response = await fetch("/api/events");
  return parseResponse<EventRecord[]>(response);
}

export async function createReservation(eventId: string, seatCount: number): Promise<ReservationReceipt> {
  const response = await fetch("/api/reservations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventId, seatCount })
  });
  return parseResponse<ReservationReceipt>(response);
}

export async function cancelReservation(reservationId: string, cancelToken: string): Promise<{ restoredSeats: number }> {
  const response = await fetch(`/api/reservations/${encodeURIComponent(reservationId)}/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cancelToken })
  });
  return parseResponse<{ restoredSeats: number }>(response);
}
