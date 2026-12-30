import { vi } from "vitest";

export const ISSUER = "https://auth.localhost/auth/v1";
export const RESOURCE = "https://easysii.localhost/api";

export type Holder = { type: "profile" | "organization"; identifier: string };

const RSA = {
  name: "RSASSA-PKCS1-v1_5",
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: "SHA-256",
};

const BASE64 = (value: string | ArrayBuffer) => Buffer.from(value as ArrayBuffer).toString("base64url");

/**
 * AndCo, replaced at `fetch`: it signs tokens with its own key and answers each one with the Grant
 * that the test wrote for it. RS256 because it is what the SDK verifies; nothing here is secret.
 */
export async function fakeAndco() {
  const pair = await crypto.subtle.generateKey(RSA, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid: "k1", alg: "RS256", use: "sig" };
  const sign = async (claims: Record<string, unknown>) => {
    const body = { iss: ISSUER, jti: crypto.randomUUID(), exp: Math.floor(Date.now() / 1000) + 600, ...claims };
    const signing = `${BASE64(JSON.stringify({ alg: "RS256", kid: "k1", typ: "JWT" }))}.${BASE64(JSON.stringify(body))}`;
    const signature = await crypto.subtle.sign(RSA.name, pair.privateKey, new TextEncoder().encode(signing));
    return `${signing}.${BASE64(signature)}`;
  };

  const grants = new Map<string, object>();
  /** The people of this AndCo by authorization code, and their Companies by Profile id. */
  const people = new Map<string, { id: string; name: string }>();
  const companies = new Map<string, { id: string; name: string }[]>();
  /** Their RUT by Profile id, as AndCo stores it: no dots or hyphen. */
  const ruts = new Map<string, string>();
  const directoryTokens = new Map<string, string>();

  const seen = { state: "", details: "" };

  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    const bearer = request.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
    if (url.pathname.endsWith("/.well-known/jwks.json")) return Response.json({ keys: [jwk] });
    if (url.pathname.endsWith("/oauth/par")) {
      const pushed = new URLSearchParams(await request.text());
      seen.state = pushed.get("state") ?? "";
      seen.details = pushed.get("authorization_details") ?? "";
      return Response.json({ request_uri: "urn:ietf:params:oauth:request_uri:test", expires_in: 60 }, { status: 201 });
    }
    if (url.pathname.endsWith("/oauth/token")) {
      const person = people.get(new URLSearchParams(await request.text()).get("code") ?? "");
      if (!person) return Response.json({ error: "invalid_grant" }, { status: 400 });
      const access = await sign({ sub: person.id, aud: "authenticated" });
      const directory = await sign({ sub: person.id, aud: "https://api.andco.com" });
      directoryTokens.set(directory, person.id);
      return Response.json({
        access_token: access,
        token_type: "Bearer",
        expires_in: 600,
        scope: "openid email",
        additional_tokens: [
          {
            resource: "https://api.andco.com",
            access_token: directory,
            expires_in: 600,
            authorization_grant_id: crypto.randomUUID(),
          },
        ],
      });
    }
    if (url.pathname.endsWith("/userinfo")) {
      const id = JSON.parse(Buffer.from(bearer.split(".")[1] ?? "", "base64url").toString()).sub;
      const person = [...people.values()].find((candidate) => candidate.id === id);
      return Response.json({ sub: id, name: person?.name, email: `${id}@andco.test`, email_verified: true });
    }
    const directory = /\/profiles\/([^/]+)\/organizations$/.exec(url.pathname);
    if (directory) {
      if (directoryTokens.get(bearer) !== directory[1])
        return Response.json({ error: "invalid_token" }, { status: 401 });
      const edges = (companies.get(directory[1] ?? "") ?? []).map((node) => ({ cursor: node.id, node }));
      return Response.json({
        edges,
        pageInfo: { startCursor: null, endCursor: null, hasPreviousPage: false, hasNextPage: false },
      });
    }
    const identities = /\/profiles\/([^/]+)\/identities$/.exec(url.pathname);
    if (identities) {
      if (directoryTokens.get(bearer) !== identities[1])
        return Response.json({ error: "invalid_token" }, { status: 401 });
      const rut = ruts.get(identities[1] ?? "");
      const documents = [{ country: "PE", document_kind: "passport", document_value: "P1234567" }];
      if (rut) documents.push({ country: "CL", document_kind: "nin", document_value: rut });
      return Response.json({
        edges: documents.map((node) => ({ cursor: node.document_value, node })),
        pageInfo: { startCursor: null, endCursor: null, hasPreviousPage: false, hasNextPage: false },
      });
    }
    if (url.pathname.endsWith("/authorization")) {
      const grant = grants.get(bearer);
      return grant ? Response.json(grant) : Response.json({ error: "invalid_token" }, { status: 401 });
    }
    throw new Error(`The fake AndCo does not answer ${request.method} ${url}`);
  });

  return {
    seen,
    people,
    companies,
    ruts,
    /** A token for easySII whose live Grant holds these details for this holder. */
    async token(holder: Holder, details: Record<string, unknown>[], audience = RESOURCE) {
      const token = await sign({ sub: "carrier", aud: audience });
      grants.set(token, {
        active: true,
        actor: { type: "profile", id: "00000000-0000-0000-0000-000000000001" },
        clientId: "00000000-0000-0000-0000-000000000002",
        grantId: crypto.randomUUID(),
        holder,
        resource: RESOURCE,
        scopes: [],
        subject: { type: "application", id: "00000000-0000-0000-0000-000000000002" },
        authorizationDetails: details.map((detail) => ({ locations: [RESOURCE], subject: holder, ...detail })),
      });
      return token;
    },
  };
}
