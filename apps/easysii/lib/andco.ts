import { createAndcoInstanceForServer } from "@andco/sdk/server";
import { RESOURCE } from "~/lib/config";

export const andco = createAndcoInstanceForServer({
  // "not-configured" lets the build and the public pages work without an `.env.local`.
  clientId: process.env.ANDCO_CLIENT_ID || "not-configured",
  clientSecret: process.env.ANDCO_CLIENT_SECRET || "not-configured",
  endpointAuth: process.env.ANDCO_AUTH_ENDPOINT || "https://auth.localhost/auth/v1",
  endpointApi: process.env.ANDCO_API_ENDPOINT || "https://bank.localhost",
  transport: "par",
});

export const resource = andco.resource({ resource: RESOURCE });
