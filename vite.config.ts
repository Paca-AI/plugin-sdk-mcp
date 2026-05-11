import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

export default defineConfig({
	build: {
		lib: {
			entry: "./src/index.ts",
			name: "PacaPluginSdkMcp",
			formats: ["es", "cjs"],
			fileName: (format) => `index.${format === "es" ? "js" : "cjs"}`,
		},
		rollupOptions: {
			external: ["@modelcontextprotocol/sdk"],
		},
	},
	plugins: [dts({ include: ["src"], rollupTypes: true })],
});
