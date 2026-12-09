import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { assertLocalWriteTarget } from "../scripts/local-url.mjs";

describe("local security guardrails", () => {
	it("accepts only the designated local Worker as a write target", () => {
		expect(assertLocalWriteTarget("http://127.0.0.1:8787").port).toBe("8787");
		expect(assertLocalWriteTarget("http://localhost:8787").hostname).toBe("localhost");
		expect(() => assertLocalWriteTarget("https://example.com")).toThrow();
		expect(() => assertLocalWriteTarget("http://127.0.0.1:8788")).toThrow();
	});

	it("does not persist cancellation codes in browser storage or console logs", async () => {
		const app = await readFile(new URL("../client/App.tsx", import.meta.url), "utf8");
		const api = await readFile(new URL("../client/api.ts", import.meta.url), "utf8");
		expect(`${app}\n${api}`).not.toMatch(/\b(?:localStorage|sessionStorage)\b/);
		expect(`${app}\n${api}`).not.toMatch(/console\.(?:log|debug)\s*\(/);
		expect(`${app}\n${api}`).not.toContain("ADMIN_TOKEN");
	});

	it("ignores local Wrangler state and development secrets", async () => {
		const gitignore = await readFile(new URL("../.gitignore", import.meta.url), "utf8");
		expect(gitignore).toContain(".dev.vars*");
		expect(gitignore).toContain(".wrangler/");
	});
});