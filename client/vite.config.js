import { defineConfig } from "vite";
export default defineConfig({server:{proxy:{"/api":"http://localhost:5174"}},test:{include:["src/**/*.test.js"]}});
