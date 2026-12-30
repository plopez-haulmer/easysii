import { type AndcoCredentials, AndcoError } from "@andco/sdk";
import { expect, it, vi } from "vitest";
import { readEasySii } from "~/lib/easysii";

const CREDENTIALS = { accessTokenFor: async () => "token" } as unknown as AndcoCredentials;

/** easySII, replaced at `fetch`: the taxpayer route answers one thing and both properties another. */
function answer(taxpayer: [number, unknown], properties: [number, unknown] = [200, { rol: "1" }]) {
  vi.stubGlobal("fetch", async (url: URL) => {
    const [status, body] = url.pathname === "/api/taxpayer" ? taxpayer : properties;
    return Response.json(body, { status });
  });
  return readEasySii(CREDENTIALS);
}

it("drops a link to connect the SII that leaves easySII", async () => {
  const state = "sii_not_connected";
  const inside = "https://easysii.localhost/connect?subject=profile";
  expect(await answer([409, { connect_url: inside }])).toEqual({ state, connectUrl: inside });
  expect(await answer([409, { connect_url: "https://evil.test/connect" }])).toEqual({ state, connectUrl: null });
});

it("says that the access ended when the Grant was revoked", async () => {
  expect(await answer([401, {}], [401, {}])).toEqual({ state: "ended" });
  vi.spyOn(console, "error").mockImplementation(() => {});
  const revoked = async () => {
    throw new AndcoError("refresh_failed", { details: { oauth_error: "invalid_grant" } });
  };
  expect(await readEasySii({ accessTokenFor: revoked } as unknown as AndcoCredentials)).toEqual({ state: "ended" });
});

it("takes only a 403 as «not shared», never another failure of one route", async () => {
  expect(await answer([403, {}])).toMatchObject({ state: "data", taxpayer: null });
  expect(await answer([401, {}])).toEqual({ state: "ended" });
  for (const status of [404, 500, 503]) {
    expect(await answer([status, {}])).toEqual({ state: "unavailable" });
  }
});
