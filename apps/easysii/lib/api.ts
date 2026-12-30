import type { AndcoGrantAuthorization } from "@andco/sdk";
import { resource } from "~/lib/andco";
import { APP_ORIGIN } from "~/lib/config";
import { findConnection, SUBJECT_VALUE, type Subject } from "~/lib/connections";
import { READ_SII } from "~/lib/sii";

export function reply(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store", ...headers } });
}

/** The data of the SII of the holder that the Grant names, or the 409 that says where to connect it. */
export function siiOf(holder: Subject) {
  const connection = findConnection(holder);
  if (!connection) {
    const url = new URL("/connect", APP_ORIGIN);
    url.searchParams.set("subject", SUBJECT_VALUE(holder));
    return reply({ error: "sii_not_connected", connect_url: url.href }, 409);
  }
  return READ_SII(connection);
}

/**
 * `protect()` checks the token, its audience, the live Grant, the type and the action. It does not
 * look at any other field of a detail: a route that has one must check it.
 */
export async function protect(request: Request, type: "taxpayer" | "real_estate") {
  const outcome = await resource.protect({ authorizationDetails: [{ type, actions: ["read"] }] })(request);
  // Every rejection is a Response already: what is left carries the live Grant.
  return outcome instanceof Response ? outcome : (outcome.data as AndcoGrantAuthorization);
}
