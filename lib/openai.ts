import OpenAI from "openai";

// Shared server-side OpenAI client. The architecture mandates calling OpenAI
// GPT-4o directly (not the InsForge/OpenRouter boilerplate); the key lives in
// OPENAI_API_KEY. Server-only — never import this from a client component.
// Reused by resume extraction (07) and, later, generation/matching/research.

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  throw new Error("Missing OPENAI_API_KEY");
}

export const openai = new OpenAI({ apiKey });

// Model string is always "gpt-4o" across the project — never hardcode elsewhere.
export const GPT_MODEL = "gpt-4o";
