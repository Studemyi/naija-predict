import { calculatePayout } from "./payout";

test("calculatePayout computes floor(stake * odds)", () => {
  expect(calculatePayout(1000, 1.8)).toBe(1800);
  expect(calculatePayout(1234, 2.1)).toBe(Math.floor(1234 * 2.1));
});

test("calculatePayout handles non-positive inputs", () => {
  expect(calculatePayout(0, 2)).toBe(0);
  expect(calculatePayout(1000, 0)).toBe(0);
});

