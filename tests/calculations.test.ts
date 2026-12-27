import { describe, expect, it } from "vitest";
import calculateCompoundInterest, {
  calculateSavingsPlan,
} from "@/lib/calculations";

describe("calculateCompoundInterest", () => {
  it("compounds the start capital monthly", () => {
    // 1000 * (1 + 0.12 / 12) ^ 12
    const { finalCapital } = calculateCompoundInterest(1000, 0, 1, 12);
    expect(finalCapital).toBeCloseTo(1126.83, 2);
  });

  it("adds deposits at the start of each month", () => {
    // 100 * ((1.01 ^ 12 - 1) / 0.01) * 1.01
    const { finalCapital } = calculateCompoundInterest(0, 100, 1, 12);
    expect(finalCapital).toBeCloseTo(1280.93, 2);
  });

  it("only sums the deposits at 0% interest", () => {
    const { finalCapital, yearlyData } = calculateCompoundInterest(
      1000,
      100,
      2,
      0,
    );
    expect(finalCapital).toBe(3400);
    expect(yearlyData.at(-1)).toEqual({
      year: 2,
      totalPrincipal: 3400,
      totalInterest: 0,
    });
  });

  it("returns the start capital for 0 years", () => {
    const { finalCapital, yearlyData } = calculateCompoundInterest(
      1000,
      100,
      0,
      5,
    );
    expect(finalCapital).toBe(1000);
    expect(yearlyData).toHaveLength(1);
  });
});

describe("calculateSavingsPlan", () => {
  it("finds a monthly rate that reaches the target", () => {
    const plan = calculateSavingsPlan(50000, 5000, 12, 5);
    expect(plan.requiredMonthlyRate).toBeCloseTo(207, 0);
    expect(plan.finalCapital).toBeCloseTo(50000, 2);
  });

  it("splits the gap evenly at 0% interest", () => {
    expect(calculateSavingsPlan(2200, 1000, 1, 0).requiredMonthlyRate).toBe(100);
  });

  it.each([0, 5])("needs no savings once the goal is reached (%i%%)", (rate) => {
    expect(calculateSavingsPlan(1000, 2000, 10, rate).requiredMonthlyRate).toBe(
      0,
    );
  });

  it("handles 0 years", () => {
    const plan = calculateSavingsPlan(50000, 5000, 0, 5);
    expect(plan.requiredMonthlyRate).toBe(0);
    expect(plan.finalCapital).toBe(5000);
  });
});
