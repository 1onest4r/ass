import { assertLocalWriteTarget } from "./local-url.mjs";

const baseUrl = assertLocalWriteTarget(process.env.BASE_URL || "http://127.0.0.1:8787");

for (const path of ["/", "/api/health", "/api/events"]) {
  const response = await fetch(new URL(path, baseUrl), { signal: AbortSignal.timeout(2_000) });
  if (!response.ok) {
    throw new Error(`Local read-only check failed for ${path}: HTTP ${response.status}`);
  }
  console.log(`${path}: HTTP ${response.status}`);
}