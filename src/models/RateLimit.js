import mongoose from "mongoose";

const RateLimitSchema = new mongoose.Schema({
  _id: String,
  count: { type: Number, default: 0 },
  // MongoDB deletes the document once this date has passed
  expiresAt: { type: Date, index: { expireAfterSeconds: 0 } },
});

export default mongoose.models.RateLimit ||
  mongoose.model("RateLimit", RateLimitSchema);
