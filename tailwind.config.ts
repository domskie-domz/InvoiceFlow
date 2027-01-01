import type { Config } from "tailwindcss";
export default { content: ["./src/**/*.{ts,tsx}"], theme: { extend: { colors: { ink: "#0f1e3d", brand: { DEFAULT: "#4f46e5", dark: "#3730a3", light: "#eef2ff" } }, fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] } } }, plugins: [] } satisfies Config;
