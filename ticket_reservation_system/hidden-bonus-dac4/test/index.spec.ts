import { describe, expect, it } from "vitest";
import {
validateReservationInput,
MAX_SEATS
} from "../src/validation/reservation.validation";

describe("seatCount validation", () => {
for (const seatCount of [1, 3, 5]) {
it(`accepts ${seatCount} seats`, () => {
const result = validateReservationInput({ eventId: "E001", seatCount });
expect(result.valid).toBe(true);
if (result.valid) {
expect(result.value.seatCount).toBe(seatCount);
}
});
}

for (const seatCount of [0, 6, -1, 2.5, "3", null, undefined]) {
it(`rejects invalid seatCount ${String(seatCount)}`, () => {
const result = validateReservationInput({ eventId: "E001", seatCount });
expect(result.valid).toBe(false);
});
}

it("exposes the supported maximum", () => {
expect(MAX_SEATS).toBe(5);
});
});
