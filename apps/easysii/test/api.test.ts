import { beforeAll, expect, it } from "vitest";
import { GET as metadata } from "~/app/.well-known/oauth-protected-resource/api/route";
import { GET as realEstate } from "~/app/api/real-estate/[rol]/route";
import { GET as taxpayer } from "~/app/api/taxpayer/route";
import { connectSubject, disconnectSubject } from "~/lib/connections";
import { fakeAndco, type Holder, RESOURCE } from "./andco";

const ACME: Holder = { type: "organization", identifier: "42" };
const BETA: Holder = { type: "organization", identifier: "57" };
const ROL = "13101-00123-045";
const OTHER_ROL = "13114-00456-012";
const MISSING_ROL = "99999-99999-999";

const ONE_ROL = (identifier?: unknown) => ({ type: "real_estate", actions: ["read"], identifier });
const TAXPAYER = { type: "taxpayer", actions: ["read"] };

let andco: Awaited<ReturnType<typeof fakeAndco>>;
beforeAll(async () => {
  andco = await fakeAndco();
  connectSubject(ACME, "76.543.210-3");
});

const REQUEST = (token?: string) =>
  new Request("http://localhost/api", { headers: token ? { Authorization: `Bearer ${token}` } : {} });
const readProperty = (rol: string, token?: string) => realEstate(REQUEST(token), { params: Promise.resolve({ rol }) });

it("publishes the metadata of the resource (RFC 9728)", async () => {
  expect(await metadata().json()).toMatchObject({
    resource: RESOURCE,
    authorization_servers: ["https://auth.localhost/auth/v1"],
    scopes_supported: ["sii.status", "sii.properties.status", "real_estate.list"],
  });
});

it("asks for a token of AndCo addressed to easySII", async () => {
  expect((await readProperty(ROL)).status).toBe(401);
  const other = await andco.token(ACME, [ONE_ROL(ROL)], "https://api.andco.com");
  expect((await readProperty(ROL, other)).status).toBe(401);
  expect((await taxpayer(REQUEST())).status).toBe(401);
});

it("answers the taxpayer and a property of the holder of the Grant", async () => {
  const token = await andco.token(ACME, [TAXPAYER, ONE_ROL(ROL)]);
  expect(await (await taxpayer(REQUEST(token))).json()).toEqual({
    rut: "76.543.210-3",
    name: "Ana Pérez",
    activities: ["Servicios de diseño"],
    started_at: "2019-03-01",
  });
  const property = await readProperty(ROL, token);
  expect(property.status).toBe(200);
  expect(property.headers.get("Cache-Control")).toBe("private, no-store");
  expect(await property.json()).toEqual({
    rol: ROL,
    address: "Av. Siempre Viva 123",
    comuna: "Santiago",
    fiscal_value: { amount: 85000000, currency: "CLP" },
    contributions_up_to_date: true,
  });
});

it("needs the type and the action that each route reads", async () => {
  const properties = await andco.token(ACME, [ONE_ROL(ROL)]);
  expect((await taxpayer(REQUEST(properties))).status).toBe(403);
  const onlyTaxpayer = await andco.token(ACME, [TAXPAYER]);
  expect((await readProperty(ROL, onlyTaxpayer)).status).toBe(403);
});

it("gives a Grant for one rol only that rol, whether the other one exists or not", async () => {
  const token = await andco.token(ACME, [ONE_ROL(ROL)]);
  for (const rol of [OTHER_ROL, MISSING_ROL, "*"]) {
    const response = await readProperty(rol, token);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "insufficient_authorization" });
  }
});

it('lets "*" read every rol, and answers 404 for one that does not exist', async () => {
  const token = await andco.token(ACME, [ONE_ROL("*")]);
  expect((await readProperty(ROL, token)).status).toBe(200);
  expect((await readProperty(OTHER_ROL, token)).status).toBe(200);
  const missing = await readProperty(MISSING_ROL, token);
  expect(missing.status).toBe(404);
  expect(await missing.json()).toEqual({ error: "not_found" });
});

it("reads nothing with a detail without identifier or with a wrong one", async () => {
  for (const identifier of [undefined, null, "", "13101", [ROL], "**"]) {
    const token = await andco.token(ACME, [ONE_ROL(identifier)]);
    expect((await readProperty(ROL, token)).status).toBe(403);
  }
  // The same text in the path and in the detail is still not a rol.
  const token = await andco.token(ACME, [ONE_ROL("13101")]);
  expect((await readProperty("13101", token)).status).toBe(403);
});

it("does not take the identifier from a detail that lacks the action", async () => {
  const token = await andco.token(ACME, [ONE_ROL(ROL), { ...ONE_ROL(OTHER_ROL), actions: [] }]);
  expect((await readProperty(OTHER_ROL, token)).status).toBe(403);
});

it("never reads the connection of another subject", async () => {
  for (const holder of [BETA, { type: "profile", identifier: "42" } as const]) {
    const token = await andco.token(holder, [TAXPAYER, ONE_ROL("*")]);
    expect((await taxpayer(REQUEST(token))).status).toBe(409);
    expect((await readProperty(ROL, token)).status).toBe(409);
  }
});

it("answers 409 with where to connect, before connecting and after disconnecting", async () => {
  const token = await andco.token(BETA, [TAXPAYER]);
  const before = await taxpayer(REQUEST(token));
  expect(before.status).toBe(409);
  expect(await before.json()).toEqual({
    error: "sii_not_connected",
    connect_url: "https://easysii.localhost/connect?subject=organization%3A57",
  });
  connectSubject(BETA, "76.000.001-9");
  expect((await (await taxpayer(REQUEST(token))).json()).rut).toBe("76.000.001-9");
  disconnectSubject(BETA);
  expect((await taxpayer(REQUEST(token))).status).toBe(409);
});
