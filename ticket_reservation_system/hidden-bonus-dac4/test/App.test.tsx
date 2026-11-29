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
  it("submits a valid three-seat reservation", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10 }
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
  });

  it("shows the availability error for HTTP 409", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 2 }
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
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10 }
    ]);

    render(<App />);
    const quantity = await screen.findByLabelText(/Number of seats/);
    await userEvent.clear(quantity);
    await userEvent.type(quantity, "6");
    await userEvent.click(screen.getByRole("button", { name: "Reserve seats" }));

    expect(api.createReservation).not.toHaveBeenCalled();
  });

  it("clears the private cancellation code after cancellation", async () => {
    api.getEvents.mockResolvedValue([
      { id: "E001", name: "MIU Music Festival", price: 30, availableTickets: 10 }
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
});
