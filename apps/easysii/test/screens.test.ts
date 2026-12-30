import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, expect, it, vi } from "vitest";
import { GET as authRoute } from "~/app/api/auth/[...all]/route";
import { connectSii, disconnectSii } from "~/app/connect/actions";
import ConnectPage from "~/app/connect/page";
import HomePage from "~/app/home/page";
import { GET as login } from "~/app/login/route";
import { POST as logout } from "~/app/logout/route";
import { andcoAuth, auth } from "~/lib/auth";
import { findConnection } from "~/lib/connections";
import { database } from "~/lib/database";
import { fakeAndco } from "./andco";

/** The cookies of the person who is browsing: what `next/headers` hands to pages and Server Actions. */
const browser = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => browser.headers }));

const ANA = "7c0e0000-0000-4000-8000-000000000001";
const BENI = "7c0e0000-0000-4000-8000-000000000002";
const ACME = { id: "42", name: "Acme SpA" };
const BETA = { id: "57", name: "Beta Ltda" };
const PASSWORD = "clave-del-sii-9c1f";

let andco: Awaited<ReturnType<typeof fakeAndco>>;
beforeAll(async () => {
  andco = await fakeAndco();
  andco.people.set("code-ana", { id: ANA, name: "Ana Pérez" });
  andco.people.set("code-beni", { id: BENI, name: "Beni Soto" });
  andco.companies.set(ANA, [ACME, BETA]);
  andco.companies.set(BENI, [ACME]);
  andco.ruts.set(ANA, "123456785");
  const { getMigrations } = await import("better-auth/db/migration");
  await (await getMigrations(auth.options)).runMigrations();
});

const COOKIES = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

/** The whole sign-in: `/login`, then the callback that AndCo would redirect to. */
async function signIn(code: string) {
  const started = await login(new Request("https://easysii.localhost/login"));
  expect(started.headers.get("Location")).toContain("https://auth.localhost/auth/v1/oauth/authorize");
  const callback = new URL("https://easysii.localhost/api/auth/callback/andco");
  callback.search = String(new URLSearchParams({ code, state: andco.seen.state }));
  const finished = await authRoute(new Request(callback, { headers: { cookie: COOKIES(started) } }));
  expect(finished.headers.get("Location")).toBe("/home");
  browser.headers = new Headers({ cookie: COOKIES(finished) });
}

const FORM = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};
const connect = (subject: string, rut: string, password = PASSWORD) => connectSii({}, FORM({ subject, rut, password }));
const home = async () => renderToStaticMarkup(await HomePage());

it("sends a person without a session back to the sign-in", async () => {
  await expect(HomePage()).rejects.toThrow("NEXT_REDIRECT");
  await expect(connect("profile", "12.345.678-5")).rejects.toThrow("NEXT_REDIRECT");
  await expect(disconnectSii(FORM({ subject: "profile" }))).rejects.toThrow("NEXT_REDIRECT");
});

it("lists the person and their Companies after the sign-in with AndCo", async () => {
  await signIn("code-ana");
  const page = await home();
  expect(JSON.parse(andco.seen.details)).toContainEqual(
    expect.objectContaining({ type: "identity", actions: ["read"], subject: { type: "profile" } }),
  );
  for (const text of [
    "Ana Pérez · 12.345.678-5",
    "Tú · 12.345.678-5",
    "Acme SpA",
    "Beta Ltda",
    "Sin conexión con el SII",
  ]) {
    expect(page).toContain(text);
  }
});

it("opens the form on the holder that the link names", async () => {
  const page = renderToStaticMarkup(
    await ConnectPage({ searchParams: Promise.resolve({ subject: "organization:42" }) }),
  );
  expect(page).toContain('name="subject" value="organization:42"');
  expect(page).toContain("Acme SpA");
  expect(page).not.toContain("Beta Ltda");
});

it("refuses a RUT with a wrong check digit, and an empty password", async () => {
  expect(await connect("organization:42", "76.543.210-9")).toMatchObject({ error: expect.stringContaining("RUT") });
  expect(await connect("profile", "12.345.678-5", "")).toMatchObject({ error: expect.stringContaining("clave") });
  expect(findConnection({ type: "profile", identifier: ANA })).toBeUndefined();
});

it("connects the person and two Companies, and disconnects one without touching the others", async () => {
  const logged = ["log", "info", "warn", "error", "debug"].map((level) =>
    vi.spyOn(console, level as "log").mockImplementation(() => {}),
  );
  for (const [subject, rut] of [
    ["profile", "76.543.210-3"], // ignored: the RUT of the person comes from AndCo
    ["organization:42", "76.543.210-3"],
    ["organization:57", "76.000.001-9"],
  ] as const) {
    await expect(connect(subject, rut)).rejects.toThrow("NEXT_REDIRECT");
  }
  let page = await home();
  for (const rut of ["12.345.678-5", "76.543.210-3", "76.000.001-9"]) expect(page).toContain(rut);
  expect(page).toContain("Propiedades: 2");

  await expect(disconnectSii(FORM({ subject: "organization:42" }))).rejects.toThrow("NEXT_REDIRECT");
  page = await home();
  expect(page).not.toContain("76.543.210-3");
  expect(page).toContain("12.345.678-5");
  expect(page).toContain("76.000.001-9");

  expect(JSON.stringify(database.prepare("select * from sii_connections").all())).not.toContain(PASSWORD);
  expect(JSON.stringify(logged.map((spy) => spy.mock.calls))).not.toContain(PASSWORD);
  for (const spy of logged) spy.mockRestore();
});

it("shows another member of the Company the same connection", async () => {
  await expect(connect("organization:42", "76.543.210-3")).rejects.toThrow("NEXT_REDIRECT");
  await signIn("code-beni");
  const page = await home();
  expect(page).toContain("76.543.210-3");
  expect(page).not.toContain("76.000.001-9");
});

it("refuses to connect or disconnect a Company that is not in the list of the person", async () => {
  // Beni is a member of Acme, not of Beta.
  expect(await connect("organization:57", "76.543.210-3")).toMatchObject({ error: expect.any(String) });
  await expect(disconnectSii(FORM({ subject: "organization:57" }))).rejects.toThrow("not a member");
  expect(findConnection({ type: "organization", identifier: "57" })).toEqual({ rut: "76.000.001-9" });
});

it("does not connect a person whose RUT AndCo does not give", async () => {
  expect(await connect("profile", "12.345.678-5")).toMatchObject({ error: expect.stringContaining("RUT") });
  expect(findConnection({ type: "profile", identifier: BENI })).toBeUndefined();
});

it("sends a person without a token of AndCo back to the sign-in", async () => {
  vi.spyOn(andcoAuth, "credentials").mockResolvedValueOnce(null);
  await expect(HomePage()).rejects.toThrow("NEXT_REDIRECT");
});

it("ends the session on «Salir»", async () => {
  const post = (origin?: string) => {
    const headers = new Headers(browser.headers);
    if (origin) headers.set("Origin", origin);
    return logout(new Request("https://easysii.localhost/logout", { method: "POST", headers }));
  };
  for (const origin of [undefined, "null", "https://evil.test"]) {
    const refused = await post(origin);
    expect(refused.status).toBe(403);
    expect(refused.headers.getSetCookie()).toEqual([]);
  }
  const response = await post("https://easysii.localhost");
  expect(response.status).toBe(303);
  await expect(HomePage()).rejects.toThrow("NEXT_REDIRECT");
});
