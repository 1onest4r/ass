// @vitest-environment jsdom

import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../client/App";

const api = vi.hoisted(() => ({
  getEvents: vi.fn(),
  createReservation: vi.fn(),
  cancelReservation: vi.fn()
}));

vi.mock("../client/api", () => api);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("React group reservation", () => {
  it("trims and matches event searches case-insensitively and supports selection", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10, reservedSeats: 0 },
      { id: "E002", name: "AI Conference", price: 50, availableTickets: 10, reservedSeats: 0 }
    ]);

    render(<App />);
    await screen.findByLabelText(/Number of seats/);
    await userEvent.type(screen.getByRole("textbox", { name: "Search events" }), " CON ");

    expect(screen.getByRole("button", { name: /AI Conference/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /MIU Music Festival/ })).toBeNull();
    await userEvent.clear(screen.getByRole("textbox", { name: "Search events" }));
    await userEvent.click(screen.getByRole("button", { name: /MIU Music Festival/ }));
    expect(screen.getByRole("button", { name: /MIU Music Festival/ }).className).toContain("selected");
  });

  it("shows active reserved seats alongside remaining availability", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 7, reservedSeats: 3 }
    ]);

    render(<App />);

    const reservedSeats = await screen.findByText("3", { selector: ".availability strong" });
    expect(reservedSeats.parentElement?.textContent).toContain("7 available");
  });

  it("shows an explicit empty-search state", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10, reservedSeats: 0 }
    ]);

    render(<App />);
    await screen.findByLabelText(/Number of seats/);
    await userEvent.type(screen.getByRole("textbox", { name: "Search events" }), "unknown event");

    expect(screen.getByText("No matching events.")).toBeTruthy();
  });

  it("renders event names as text instead of interpreting markup", async () => {
    const unsafeName = '<img src=x onerror=alert(1)>';
    api.getEvents.mockResolvedValue([
      { id: "E001", name: unsafeName, price: 30, availableTickets: 10, reservedSeats: 0 }
    ]);

    render(<App />);

    expect(await screen.findAllByText(unsafeName)).toHaveLength(2);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows a loading state while the initial event request is pending", () => {
    api.getEvents.mockReturnValue(new Promise(() => {}));

    render(<App />);

    expect(screen.getByText("Loading events...")).toBeTruthy();
  });

  it("disables reserve while a reservation request is in progress", async () => {
    let resolveReservation!: (receipt: { reservationId: string; seatCount: number; cancelToken: string }) => void;
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10, reservedSeats: 0 }
    ]);
    api.createReservation.mockReturnValue(new Promise((resolve) => {
      resolveReservation = resolve;
    }));

    render(<App />);
    const quantity = await screen.findByLabelText(/Number of seats/);
    await userEvent.clear(quantity);
    await userEvent.type(quantity, "3");
    await userEvent.click(screen.getByRole("button", { name: "Reserve seats" }));

    const pendingButton = screen.getByRole("button", { name: "Reserving..." }) as HTMLButtonElement;
    expect(pendingButton.disabled).toBe(true);
    resolveReservation({ reservationId: "RES-PENDING", seatCount: 3, cancelToken: "PRIVATE-PENDING-CODE" });
    await screen.findByText(/Reserved 3 seat/);
    expect((screen.getByRole("button", { name: "Reserve seats" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("disables reserve when the selected event has no remaining seats", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 0, reservedSeats: 10 }
    ]);

    render(<App />);
    await screen.findByLabelText(/Number of seats/);

    expect((screen.getByRole("button", { name: "Reserve seats" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("submits a valid three-seat reservation", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10, reservedSeats: 0 }
    ]);
    api.createReservation.mockResolvedValue({
      reservationId: "RES-3",
      seatCount: 3,
      cancelToken: "PRIVATE-TEST-CODE"
    });

    render(<App />);
    const quantity = await screen.findByLabelText(/Number of seats/);
    await userEvent.clear(quantity);
    await userEvent.type(quantity, "3");
    await userEvent.click(screen.getByRole("button", { name: "Reserve seats" }));

    expect(api.createReservation).toHaveBeenCalledWith("E001", 3);
    expect(await screen.findByText(/Reserved 3 seat/)).toBeTruthy();
    expect(await screen.findByText("PRIVATE-TEST-CODE")).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Cancel reservation" }));
    expect(api.cancelReservation).toHaveBeenCalledWith("RES-3", "PRIVATE-TEST-CODE");
    expect(await screen.findByText(/Reservation cancelled/)).toBeTruthy();
    expect(screen.queryByText("PRIVATE-TEST-CODE")).toBeNull();
  });

  it("preserves the reservation receipt when inventory refresh fails", async () => {
    api.getEvents
      .mockResolvedValueOnce([
        { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10, reservedSeats: 0 }
      ])
      .mockRejectedValueOnce(new Error("refresh unavailable"));
    api.createReservation.mockResolvedValue({
      reservationId: "RES-7",
      seatCount: 1,
      cancelToken: "PRIVATE-REFRESH-CODE"
    });

    render(<App />);
    await screen.findByLabelText(/Number of seats/);
    await userEvent.click(screen.getByRole("button", { name: "Reserve seats" }));

    expect(await screen.findByText(/Reserved 1 seat/)).toBeTruthy();
    expect((screen.getByLabelText("Reservation ID") as HTMLInputElement).value).toBe("RES-7");
    expect((screen.getByLabelText("Private cancellation code") as HTMLInputElement).value).toBe("PRIVATE-REFRESH-CODE");
    expect((await screen.findByRole("alert")).textContent).toContain("inventory refresh failed");
  });

  it("shows the availability error for HTTP 409", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 2, reservedSeats: 8 }
    ]);
    api.createReservation.mockRejectedValue(new Error("Not enough seats are available."));

    render(<App />);
    const quantity = await screen.findByLabelText(/Number of seats/);
    await userEvent.clear(quantity);
    await userEvent.type(quantity, "3");
    await userEvent.click(screen.getByRole("button", { name: "Reserve seats" }));

    expect((await screen.findByRole("alert")).textContent).toContain("Not enough seats are available.");
  });

  it("rejects invalid quantity without calling the API", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10, reservedSeats: 0 }
    ]);

    render(<App />);
    const quantity = await screen.findByLabelText(/Number of seats/);
    await userEvent.clear(quantity);
    await userEvent.type(quantity, "6");
    await userEvent.click(screen.getByRole("button", { name: "Reserve seats" }));

    expect(api.createReservation).not.toHaveBeenCalled();
    expect((await screen.findByRole("alert")).textContent).toContain("whole number of seats");
  });

  for (const [status, message] of [
    [400, "Choose a whole number of seats from 1 to 5."],
    [404, "Event not found"],
    [500, "Internal Server Error"]
  ] as const) {
    it(`shows the API error message for HTTP ${status}`, async () => {
      api.getEvents.mockResolvedValue([
        { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10, reservedSeats: 0 }
      ]);
      api.createReservation.mockRejectedValue(new Error(message));

      render(<App />);
      await screen.findByLabelText(/Number of seats/);
      await userEvent.click(screen.getByRole("button", { name: "Reserve seats" }));

      expect((await screen.findByRole("alert")).textContent).toContain(message);
    });
  }

  it("clears the private cancellation code after cancellation", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10, reservedSeats: 0 }
    ]);
    api.cancelReservation.mockResolvedValue({ restoredSeats: 3 });

    render(<App />);
    await screen.findByLabelText(/Reservation ID/);
    await userEvent.type(screen.getByLabelText(/Reservation ID/), "RES-3");
    const code = screen.getByLabelText(/Private cancellation code/);
    await userEvent.type(code, "PRIVATE-TEST-CODE");
    await userEvent.click(screen.getByRole("button", { name: "Cancel reservation" }));

    expect(api.cancelReservation).toHaveBeenCalledWith("RES-3", "PRIVATE-TEST-CODE");
    expect((code as HTMLInputElement).value).toBe("");
  });

  it("shows an invalid cancellation response and clears the entered code", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10, reservedSeats: 0 }
    ]);
    api.cancelReservation.mockRejectedValue(new Error("Reservation not found"));

    render(<App />);
    await screen.findByLabelText(/Reservation ID/);
    await userEvent.type(screen.getByLabelText(/Reservation ID/), "RES-UNKNOWN");
    const code = screen.getByLabelText(/Private cancellation code/);
    await userEvent.type(code, "wrong-code");
    await userEvent.click(screen.getByRole("button", { name: "Cancel reservation" }));

    expect((await screen.findByRole("alert")).textContent).toContain("Reservation not found");
    expect((code as HTMLInputElement).value).toBe("");
  });
});
