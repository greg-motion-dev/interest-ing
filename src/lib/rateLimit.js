import dbConnect from "@/lib/dbConnect";
import RateLimit from "@/models/RateLimit";

const MAX_REQUESTS = 20;
const WINDOW_MS = 60 * 60 * 1000;

// Counts in MongoDB because serverless instances don't share memory.
// shortcut: limits per IP only, add a global daily cap if many IPs drain the quota
export async function isRateLimited(request) {
  await dbConnect();
  // Vercel overwrites this header, so clients can't fake it there
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  const window = Math.floor(Date.now() / WINDOW_MS);

  const { count } = await RateLimit.findOneAndUpdate(
    { _id: `${ip}:${window}` },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date((window + 1) * WINDOW_MS) },
    },
    { upsert: true, returnDocument: "after" },
  );
  return count > MAX_REQUESTS;
}
