import { type AndcoCredentials, AndcoError } from "@andco/sdk";
import { EASYSII_URL, RESOURCE, ROLS } from "~/lib/config";

type Taxpayer = { rut: string; name: string };
type Property = {
  rol: string;
  address: string;
  comuna: string;
  fiscal_value: { amount: number; currency: string };
};

export type Answer =
  | { state: "none" | "ended" | "unavailable" }
  | { state: "sii_not_connected"; connectUrl: string | null }
  | { state: "data"; taxpayer: Taxpayer | null; properties: Property[] };

/**
 * Asks easySII, from the server, for everything that this demo knows how to show. The Grant decides
 * what comes back: a `403` for one route only means that the person did not share that part.
 */
export async function readEasySii(credentials: AndcoCredentials): Promise<Answer> {
  let token: string | null;
  try {
    token = await credentials.accessTokenFor(RESOURCE);
  } catch (error) {
    if (error instanceof AndcoError && error.code === "no_token_for_resource") return { state: "none" };
    console.error("[readEasySii] no token for easySII %o", error);
    // `invalid_grant`: the person revoked the permission, so the token cannot be renewed.
    const refused = error instanceof AndcoError && error.details?.oauth_error === "invalid_grant";
    return { state: refused ? "ended" : "unavailable" };
  }
  if (!token) return { state: "none" };

  let responses: Response[];
  try {
    responses = await Promise.all(
      ["taxpayer", ...ROLS.map((rol) => `real-estate/${rol}`)].map((path) =>
        fetch(new URL(`/api/${path}`, EASYSII_URL), {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }),
      ),
    );
  } catch (error) {
    console.error("[readEasySii] easySII did not answer %o", error);
    return { state: "unavailable" };
  }

  const notConnected = responses.find((response) => response.status === 409);
  if (notConnected) {
    const body = (await notConnected.json()) as { connect_url?: string };
    return { state: "sii_not_connected", connectUrl: SAME_ORIGIN_LINK(body.connect_url) };
  }

  // Only a `403` means «not shared»: any other failure must not look like it.
  const failed = responses.find((response) => !response.ok && response.status !== 403);
  if (failed) return { state: failed.status === 401 ? "ended" : "unavailable" };

  const [taxpayer, ...properties] = responses;
  const data = {
    state: "data" as const,
    taxpayer: taxpayer?.ok ? ((await taxpayer.json()) as Taxpayer) : null,
    properties: (await Promise.all(
      properties.filter((response) => response.ok).map((response) => response.json()),
    )) as Property[],
  };
  // Nothing to show means that every route answered `403`.
  return data.taxpayer || data.properties.length ? data : { state: "ended" };
}

/** A link that easySII sends is followed only when it stays in easySII. */
function SAME_ORIGIN_LINK(link: string | undefined) {
  const url = link ? URL.parse(link) : null;
  return url?.origin === EASYSII_URL.origin ? url.href : null;
}
