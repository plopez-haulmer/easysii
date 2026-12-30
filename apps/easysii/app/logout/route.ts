import { auth } from "~/lib/auth";
import { APP_ORIGIN } from "~/lib/config";

export async function POST(request: Request) {
  // A form of another site could post here, and the browser would apply the cookies that clear the session.
  if (request.headers.get("Origin") !== APP_ORIGIN.origin) return new Response(null, { status: 403 });
  const signedOut = await auth.api.signOut({ headers: request.headers, asResponse: true });
  const headers = new Headers({ Location: new URL("/", APP_ORIGIN).href });
  for (const cookie of signedOut.headers.getSetCookie()) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
