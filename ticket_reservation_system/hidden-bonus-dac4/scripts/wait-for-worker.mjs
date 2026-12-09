import { assertLocalWriteTarget } from "./local-url.mjs";

const baseUrl = assertLocalWriteTarget(process.env.BASE_URL || "http://127.0.0.1:8787");
const healthUrl = new URL("/api/health", baseUrl);
const deadline = Date.now() + 30_000;

while (Date.now() < deadline) {
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(1_000) });
    if (response.status === 200) {
      console.log("Local Worker is ready.");
      process.exit(0);
    }
  } catch {}

  await new Promise((resolve) => setTimeout(resolve, 1_000));
}

console.error("Local Worker did not become healthy within 30 seconds.");
process.exit(1);