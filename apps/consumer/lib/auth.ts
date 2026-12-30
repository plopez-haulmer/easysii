import { DatabaseSync } from "node:sqlite";
import { AndcoBetterAuthClient, andcoTokens } from "@andco/better-auth";
import { createAndcoInstanceForServer } from "@andco/sdk/server";
import { betterAuth } from "better-auth";
import { genericOAuth } from "better-auth/plugins";
import { APP_ORIGIN } from "~/lib/config";

export const andcoAuth = new AndcoBetterAuthClient({
  providerId: "andco",
  client: createAndcoInstanceForServer({
    // "not-configured" lets the build and the public pages work without an `.env.local`.
    clientId: process.env.ANDCO_CLIENT_ID || "not-configured",
    clientSecret: process.env.ANDCO_CLIENT_SECRET || "not-configured",
    endpointAuth: process.env.ANDCO_AUTH_ENDPOINT || "https://auth.localhost/auth/v1",
    endpointApi: process.env.ANDCO_API_ENDPOINT || "https://bank.localhost",
    transport: "par",
  }),
});

export const auth = betterAuth({
  advanced: { cookiePrefix: "easysii-demo", useSecureCookies: APP_ORIGIN.protocol === "https:" },
  baseURL: APP_ORIGIN.href,
  database: new DatabaseSync(process.env.DATABASE_FILE || "demo.sqlite", { timeout: 5000 }),
  // `next build` imports this module and signs nothing; a running server still needs a real secret.
  secret:
    process.env.NEXT_PHASE === "phase-production-build"
      ? "only-to-build-never-signs-anything-0123456789"
      : process.env.BETTER_AUTH_SECRET,
  // `andcoTokens()` keeps the token for easySII on the server.
  plugins: [genericOAuth({ config: [andcoAuth] }), andcoTokens({ provider: andcoAuth })],
});
