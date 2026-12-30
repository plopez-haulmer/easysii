import { resource } from "~/lib/andco";
import { protect, reply, siiOf } from "~/lib/api";

/** Comuna, manzana and predio. The width of each part still needs a check against real data. */
const ROL = /^[0-9]{5}-[0-9]{5}-[0-9]{3}$/;

export async function GET(request: Request, { params }: { params: Promise<{ rol: string }> }) {
  const { rol } = await params;
  const grant = await protect(request, "real_estate");
  if (grant instanceof Response) return grant;

  // Neither `protect()` nor AndCo compares `identifier`: without this, one property opens them all.
  const covered = grant.authorizationDetails.some(
    (detail) =>
      detail.type === "real_estate" &&
      Array.isArray(detail.actions) &&
      detail.actions.includes("read") &&
      (detail.identifier === "*" || (detail.identifier === rol && ROL.test(rol))),
  );
  if (!covered) {
    return reply({ error: "insufficient_authorization" }, 403, {
      "WWW-Authenticate": `Bearer error="insufficient_authorization", resource_metadata="${resource.resourceMetadata}"`,
    });
  }

  const sii = siiOf(grant.holder);
  if (sii instanceof Response) return sii;
  const property = sii.properties.find((candidate) => candidate.rol === rol);
  if (!property) return reply({ error: "not_found" }, 404);
  return reply(property);
}
