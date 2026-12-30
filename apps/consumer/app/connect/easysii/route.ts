import { andcoAuth, auth } from "~/lib/auth";
import { APP_ORIGIN, RESOURCE, ROLS } from "~/lib/config";

/**
 * Asks in AndCo for the permission to read easySII. Each consent replaces the whole Grant of its
 * subject, so this always sends the full list.
 */
export async function POST(request: Request) {
  if (!(await auth.api.getSession({ headers: request.headers }))) {
    return Response.redirect(new URL("/", APP_ORIGIN), 303);
  }
  const form = await request.formData();
  // Without an identifier: the person picks the Company in the consent of AndCo.
  const subject = { type: form.get("subject") === "organization" ? "organization" : "profile" } as const;
  const identifier = form.get("property") === "all" ? "*" : ROLS[0];
  try {
    const { url, cookies } = await andcoAuth.createAuthorizationURL({
      auth,
      headers: request.headers,
      callbackURL: "/home",
      // Better Auth adds `?error=access_denied` when the person refuses.
      errorCallbackURL: "/home",
      authorizations: [
        {
          // Only a local label: what AndCo reads is the resource URI.
          resourceServerId: "easysii",
          resource: RESOURCE,
          scopes: [],
          authorizationDetails: [
            { type: "taxpayer", actions: ["read"], subject },
            { type: "real_estate", actions: ["read"], identifier, subject },
          ],
        },
      ],
    });
    const headers = new Headers({ Location: url, "Cache-Control": "private, no-store" });
    for (const cookie of cookies) headers.append("Set-Cookie", cookie);
    return new Response(null, { status: 303, headers });
  } catch (error) {
    console.error("[POST /connect/easysii] AndCo did not start the authorization %o", error);
    return Response.redirect(new URL("/home?error=start", APP_ORIGIN), 303);
  }
}
