import { protect, reply, siiOf } from "~/lib/api";

export async function GET(request: Request) {
  const grant = await protect(request, "taxpayer");
  if (grant instanceof Response) return grant;
  const sii = siiOf(grant.holder);
  if (sii instanceof Response) return sii;
  return reply(sii.taxpayer);
}
