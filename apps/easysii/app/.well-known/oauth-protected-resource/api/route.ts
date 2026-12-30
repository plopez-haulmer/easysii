import { resource } from "~/lib/andco";

export function GET() {
  return Response.json(
    resource.metadata({ scopesSupported: ["sii.status", "sii.properties.status", "real_estate.list"] }),
  );
}
