export function assertLocalWriteTarget(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("BASE_URL must be an absolute local URL");
  }

  if (
    url.protocol !== "http:" ||
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    url.port !== "8787"
  ) {
    throw new Error("Write target must be http://localhost:8787 or http://127.0.0.1:8787");
  }

  return url;
}