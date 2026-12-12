import { defineConfig } from "@playwright/test";
export default defineConfig({testDir:"e2e",use:{channel:process.env.PW_CHANNEL || undefined,baseURL:process.env.BASE_URL||"http://localhost:5173"},retries:0});
