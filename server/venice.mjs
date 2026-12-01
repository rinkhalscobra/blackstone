import OpenAI from "openai";

// Import this module only from Node/server code, never from src/.
export function createVeniceClient() {
  const apiKey = process.env.VENICE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Set VENICE_API_KEY in .env before calling Venice.");
  }

  return new OpenAI({
    apiKey,
    baseURL: process.env.VENICE_BASE_URL || "https://api.venice.ai/api/v1",
    timeout: 90_000,
    maxRetries: 0,
  });
}

export async function chatWithVenice(messages) {
  const client = createVeniceClient();
  return client.chat.completions.create({
    model: process.env.VENICE_MODEL || "venice-uncensored-1-2",
    messages,
    max_tokens: 2048,
  });
}
