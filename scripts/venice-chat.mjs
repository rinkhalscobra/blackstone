import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { chatWithVenice } from "../server/venice.mjs";

const prompt = process.argv.slice(2).join(" ").trim() || "Hello! Reply in one short sentence.";

try {
  // This project's explicit Venice settings take precedence over stale shell values.
  try {
    const localEnv = parseEnv(await readFile(new URL("../.env", import.meta.url), "utf8"));
    for (const name of ["VENICE_API_KEY", "VENICE_BASE_URL", "VENICE_MODEL"]) {
      if (Object.hasOwn(localEnv, name)) process.env[name] = localEnv[name];
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const completion = await chatWithVenice([{ role: "user", content: prompt }]);
  const answer = completion.choices?.[0]?.message?.content;
  if (!answer?.trim()) {
    throw new Error("Venice returned no answer. Check the model and token limit.");
  }
  console.log(answer);
  if (completion.choices[0].finish_reason === "length") {
    console.error("Response reached the token limit and may be incomplete.");
  }
} catch (error) {
  const key = process.env.VENICE_API_KEY;
  const message = error instanceof Error ? error.message : "Unknown API error";
  console.error(`Venice request failed: ${key ? message.replaceAll(key, "[redacted]") : message}`);
  process.exitCode = 1;
}
