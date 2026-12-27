import { generateText, Output } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { NextResponse } from "next/server";
import { isRateLimited } from "@/lib/rateLimit";

const inputSchema = z.object({
  finalAmount: z.number(),
  duration: z.number(),
  monthlyRate: z.number(),
});

const budgetHackerSchema = z.object({
  weeklyTarget: z.number().describe("Roughly the monthly rate divided by 4"),
  hacks: z
    .array(
      z.object({
        icon: z.string(),
        title: z.string(),
        description: z.string(),
      }),
    )
    .length(3),
});

export async function POST(request) {
  try {
    if (await isRateLimited(request)) {
      return NextResponse.json({ error: "Too many AI requests" }, { status: 429 });
    }

    const input = inputSchema.safeParse(await request.json());
    if (!input.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    const { finalAmount, duration, monthlyRate } = input.data;

    const systemPrompt = `You are a practical, encouraging financial coach for a European audience. You do NOT give financial advice. Write in clear, objective English. Always return valid JSON matching the schema. 
    CRITICAL: For the "icon" field in each hack, you MUST provide a single relevant emoji character (e.g., "☕", "🥗", "🚲", "💡"), NEVER write text words like "coffee" or "utensils".`;

    const userPrompt = `The user needs to save ${monthlyRate} € every month for ${duration} years to reach their goal of ${finalAmount} €.
      
    Generate a practical action plan:
    1. Calculate the weekly target (monthlyRate / 4).
    2. Provide exactly 3 realistic, everyday lifestyle "hacks" to free up this weekly amount. Use modern European contexts (e.g., swapping a specialty flat white for home-brewed coffee, cooking dinner instead of ordering takeout). Keep descriptions to ONE sentence.`;

    const { output } = await generateText({
      model: google("gemini-3.6-flash"),
      system: systemPrompt,
      prompt: userPrompt,
      output: Output.object({ schema: budgetHackerSchema }),
    });

    return NextResponse.json(output, { status: 200 });
  } catch (error) {
    console.error("AI Coach Error:", error);
    return NextResponse.json(
      { error: "Failed to generate AI insights" },
      { status: 500 },
    );
  }
}
