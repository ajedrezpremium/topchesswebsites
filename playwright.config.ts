import { defineConfig, devices } from "@playwright/test";

const isCI = Boolean(process.env.CI);

// The E2E run must never touch the real database: override the local .env
// values (Next gives process.env priority) with harmless placeholders.
const placeholderEnv = {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder-anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "placeholder-service-role-key",
  CRON_SECRET: "placeholder-cron-secret",
  GROQ_API_KEY: "",
  OPENROUTER_API_KEY: "",
  GEMINI_API_KEY: "",
};

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 60_000,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run build && npm run start",
    url: "http://localhost:3000/en",
    reuseExistingServer: false,
    timeout: 300_000,
    env: placeholderEnv,
  },
});
