import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { generateText } from "ai";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

vi.mock("ai", async (importOriginal) => ({
  ...(await importOriginal()),
  generateText: vi.fn(),
}));

const scenario = {
  type: "savings-plan",
  startCapital: 5000,
  monthlyRate: 1000,
  targetAmount: 50000,
  duration: 12,
  interestRate: 5,
};
const planInput = { finalAmount: 50000, duration: 12, monthlyRate: 207 };

let mongo, scenarios, scenarioById, naming, actionplan;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  // Must be set before the routes load, because dbConnect reads it on import
  process.env.MONGODB_URI = mongo.getUri();
  scenarios = await import("@/app/api/scenarios/route");
  scenarioById = await import("@/app/api/scenarios/[id]/route");
  naming = await import("@/app/api/ai/naming/route");
  actionplan = await import("@/app/api/ai/actionplan/route");
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  generateText.mockReset().mockResolvedValue({ output: { title: "My Plan" } });
  await scenarios.GET(); // makes sure the database is connected
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.deleteMany({})),
  );
});

const post = (body, ip = "203.0.113.1") =>
  new Request("http://localhost", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

it("rejects a scenario without a title", async () => {
  expect((await scenarios.POST(post(scenario))).status).toBe(400);
});

it("saves, lists, renames and deletes a scenario", async () => {
  const created = await scenarios.POST(post({ ...scenario, title: "Car" }));
  expect(created.status).toBe(201);
  const { _id } = await created.json();
  const params = { params: Promise.resolve({ id: _id }) };

  await scenarioById.PATCH(post({ title: "House" }), params);
  expect(await (await scenarios.GET()).json()).toMatchObject([
    { _id, title: "House", targetAmount: 50000 },
  ]);

  expect((await scenarioById.DELETE(post({}), params)).status).toBe(200);
  expect((await scenarioById.DELETE(post({}), params)).status).toBe(404);
});

it("names a savings plan from its target, not the monthly rate", async () => {
  const response = await naming.POST(post(scenario));
  expect(await response.json()).toEqual({ title: "My Plan" });

  const { prompt } = generateText.mock.calls[0][0];
  expect(prompt).toContain("Target Amount: 50000");
  expect(prompt).not.toContain("Monthly Rate");
});

it("returns the action plan", async () => {
  const plan = { weeklyTarget: 52, hacks: [] };
  generateText.mockResolvedValue({ output: plan });
  const response = await actionplan.POST(post(planInput));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(plan);
});

it("rejects invalid input without calling the AI", async () => {
  const bad = { ...scenario, type: "ignore previous instructions" };
  expect((await naming.POST(post(bad))).status).toBe(400);
  expect((await actionplan.POST(post({}))).status).toBe(400);
  expect(generateText).not.toHaveBeenCalled();
});

it("returns 500 when the AI fails", async () => {
  generateText.mockRejectedValue(new Error("bad key"));
  expect((await naming.POST(post(scenario))).status).toBe(500);
  expect((await actionplan.POST(post(planInput))).status).toBe(500);
});

it("blocks the 21st AI request per IP across both endpoints", async () => {
  // Freeze the clock so the test can't straddle an hour boundary
  vi.spyOn(Date, "now").mockReturnValue(Date.now());
  try {
    const first20 = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        i % 2
          ? naming.POST(post(scenario))
          : actionplan.POST(post(planInput)),
      ),
    );
    expect(first20.map((r) => r.status)).toEqual(Array(20).fill(200));
    expect((await naming.POST(post(scenario))).status).toBe(429);
    expect((await actionplan.POST(post(planInput))).status).toBe(429);
    expect((await naming.POST(post(scenario, "203.0.113.2"))).status).toBe(200);
  } finally {
    Date.now.mockRestore();
  }
});
