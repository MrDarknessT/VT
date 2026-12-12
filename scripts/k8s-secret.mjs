import { readFileSync, writeFileSync } from "node:fs";
const values = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((v) => v.includes("="))
    .map((v) => {
      const i = v.indexOf("=");
      return [v.slice(0, i), v.slice(i + 1)];
    }),
);
const data = Object.fromEntries(
  [
    "JWT_ACCESS_SECRET",
    "JWT_REFRESH_SECRET",
    "ADMIN_PASSWORD",
    "DEMO_PASSWORD",
  ].map((k) => [k, values[k]]),
);
writeFileSync(
  "k8s/secret.yaml",
  JSON.stringify(
    {
      apiVersion: "v1",
      kind: "Secret",
      metadata: { name: "shortko-secrets", namespace: "shortko" },
      type: "Opaque",
      stringData: data,
    },
    null,
    2,
  ),
);
