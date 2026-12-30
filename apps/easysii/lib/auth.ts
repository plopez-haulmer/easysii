import { AndcoBetterAuthClient, andcoTokens } from "@andco/better-auth";
import { betterAuth } from "better-auth";
import { genericOAuth } from "better-auth/plugins";
import { andco } from "~/lib/andco";
import { APP_ORIGIN } from "~/lib/config";
import { database } from "~/lib/database";

export const andcoAuth = new AndcoBetterAuthClient({ providerId: "andco", client: andco });

export const auth = betterAuth({
  advanced: { cookiePrefix: "easysii", useSecureCookies: APP_ORIGIN.protocol === "https:" },
  baseURL: APP_ORIGIN.href,
  database,
  // `next build` imports this module and signs nothing; a running server still needs a real secret.
  secret:
    process.env.NEXT_PHASE === "phase-production-build"
      ? "only-to-build-never-signs-anything-0123456789"
      : process.env.BETTER_AUTH_SECRET,
  // `andcoTokens()` keeps the token of the AndCo API, which gives the RUT of the person and lists their Companies.
  plugins: [genericOAuth({ config: [andcoAuth] }), andcoTokens({ provider: andcoAuth })],
});
