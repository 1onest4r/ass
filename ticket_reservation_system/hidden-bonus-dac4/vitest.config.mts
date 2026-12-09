import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
	plugins: [
		cloudflareTest(async () => {
			const migrations = await readD1Migrations(resolve(process.cwd(), "migrations"));
			return {
				wrangler: { configPath: "./wrangler.jsonc" },
				miniflare: { bindings: { TEST_MIGRATIONS: migrations } },
			};
		}),
	],
	test: {
		include: ["test/index.spec.ts"],
		setupFiles: ["./test/apply-migrations.ts"],
	}
});
