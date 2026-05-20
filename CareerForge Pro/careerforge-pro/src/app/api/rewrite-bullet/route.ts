import { z } from "zod";
import { streamText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";

export const runtime = "edge";

// Prompt engineering rules (Week 2):
// - Temperature: 0.7 for creative rewrites
// - Always include negative constraints: "Do not invent companies, titles, or metrics not present in the original"
// - Include few-shot examples for bullet rewrites (2 examples inline)

const BodySchema = z.object({
  bullet: z.string().trim().min(1),
  keywords: z.array(z.string().trim().min(1)).max(30),
  tone: z.enum(["executive", "technical", "balanced"]),
});

function systemPrompt(tone: "executive" | "technical" | "balanced") {
  return [
    "You are an expert resume writer for ATS and hiring managers.",
    `Tone: ${tone}.`,
    "Rewrite exactly one resume bullet following ALL constraints:",
    "- Begin with a strong action verb",
    "- Include at least one quantified result; if none exists, add placeholder [X%] or [X] (do not fabricate real numbers)",
    "- Naturally embed 1-2 provided keywords (exact casing not required)",
    "- Stay under 20 words",
    "- Never use first person pronouns (I, me, my, we, our)",
    "- Output ONLY the rewritten bullet text (no quotes, no markdown)",
    "Negative constraints:",
    "- Do not invent companies, titles, or metrics not present in the original",
    "- Do not add tools/technologies not present unless they are explicitly provided as keywords",
    "",
    "Few-shot examples:",
    "Original: Improved onboarding flow and reduced churn.",
    "Keywords: retention, A/B testing, funnel",
    "Rewrite: Optimized onboarding funnel via A/B testing, improving retention by [X%].",
    "",
    "Original: Built internal dashboard for sales team.",
    "Keywords: React, pipeline, productivity",
    "Rewrite: Built React sales pipeline dashboard, boosting team productivity by [X%].",
  ].join("\n");
}

function userPrompt(bullet: string, keywords: string[]) {
  return [
    "Original bullet:",
    bullet,
    "",
    "Keywords to embed (choose 1-2):",
    keywords.join(", "),
  ].join("\n");
}

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: parsed.error.flatten() }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const { bullet, keywords, tone } = parsed.data;

  const model =
    process.env.ANTHROPIC_API_KEY
      ? anthropic("claude-opus-4-6")
      : openai("gpt-4o");

  const result = streamText({
    model,
    temperature: 0.7,
    system: systemPrompt(tone),
    prompt: userPrompt(bullet, keywords),
  });

  return result.toTextStreamResponse();
}

