import { andcoAuth, auth } from "~/lib/auth";
import { APP_ORIGIN } from "~/lib/config";

/** Signs in with AndCo: identity only. The permission for easySII is a later, separate consent. */
export async function GET(request: Request) {
  try {
    const { url, cookies } = await andcoAuth.createAuthorizationURL({
      auth,
      headers: request.headers,
      callbackURL: "/home",
      errorCallbackURL: "/?error=login",
    });
    const headers = new Headers({ Location: url, "Cache-Control": "private, no-store" });
    for (const cookie of cookies) headers.append("Set-Cookie", cookie);
    return new Response(null, { status: 302, headers });
  } catch (error) {
    console.error("[GET /login] AndCo did not start the authorization %o", error);
    return Response.redirect(new URL("/?error=login", APP_ORIGIN), 302);
  }
}
