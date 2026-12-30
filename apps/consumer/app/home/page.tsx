import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { andcoAuth, auth } from "~/lib/auth";
import { ROLS } from "~/lib/config";
import { readEasySii } from "~/lib/easysii";
import logo from "../icon.png";

const BUTTON = "inline-block rounded bg-slate-900 px-4 py-2 text-white";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ change?: string; error?: string }>;
}) {
  const request = { auth, headers: await headers() };
  const session = await auth.api.getSession(request);
  const credentials = await andcoAuth.credentials(request);
  if (!session || !credentials) redirect("/");
  const { change, error } = await searchParams;
  const answer = change ? null : await readEasySii(credentials);
  const showForm = !answer || answer.state === "none" || answer.state === "ended";

  return (
    <main className="mx-auto max-w-xl p-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-xl font-semibold">
          <Image src={logo} alt="" width={32} height={32} className="rounded-md" />
          Demo App
        </h1>
        <form action="/logout" method="post" className="text-sm">
          {session.user.name} ·{" "}
          <button type="submit" className="underline">
            Salir
          </button>
        </form>
      </header>

      {error && (
        <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-red-800">
          {error === "access_denied"
            ? "No aprobaste el permiso en AndCo. Puedes intentarlo de nuevo."
            : "No pudimos completar la conexión con easySII. Inténtalo de nuevo."}
        </p>
      )}
      {answer?.state === "ended" && (
        <p role="alert" className="mb-4 rounded bg-amber-50 p-3 text-amber-900">
          Demo App ya no tiene acceso a easySII. Conéctalo de nuevo.
        </p>
      )}

      {showForm && (
        <form action="/connect/easysii" method="post" className="space-y-4">
          <fieldset>
            <legend className="mb-1 font-medium">¿De quién son los datos?</legend>
            <label className="mr-6">
              <input type="radio" name="subject" value="profile" defaultChecked /> Míos
            </label>
            <label>
              <input type="radio" name="subject" value="organization" /> De una Empresa
            </label>
          </fieldset>
          <fieldset>
            <legend className="mb-1 font-medium">¿Qué propiedades?</legend>
            <label className="mr-6">
              <input type="radio" name="property" value="one" defaultChecked /> {ROLS[0]}
            </label>
            <label>
              <input type="radio" name="property" value="all" /> Todas
            </label>
          </fieldset>
          <button type="submit" className={BUTTON}>
            Conectar con easySII
          </button>
          {change && (
            <Link href="/home" className="ml-4 text-slate-600 underline">
              Cancelar
            </Link>
          )}
        </form>
      )}

      {answer?.state === "sii_not_connected" && (
        <section className="space-y-3">
          <h2 className="font-medium">Falta conectar el SII</h2>
          <p>easySII todavía no tiene la conexión con el SII de este titular.</p>
          {answer.connectUrl && (
            <a href={answer.connectUrl} className={BUTTON}>
              Completar en easySII
            </a>
          )}
        </section>
      )}

      {answer?.state === "unavailable" && (
        <p role="alert" className="mb-4 rounded bg-amber-50 p-3 text-amber-900">
          easySII no respondió. Inténtalo de nuevo en un momento.
        </p>
      )}

      {answer?.state === "data" && (
        <section className="space-y-4">
          {answer.taxpayer && (
            <div>
              <h2 className="font-medium">Contribuyente</h2>
              <p>
                {answer.taxpayer.name} · {answer.taxpayer.rut}
              </p>
            </div>
          )}
          {answer.properties.map((property) => (
            <div key={property.rol}>
              <h2 className="font-medium">Propiedad {property.rol}</h2>
              <p>
                {property.address}, {property.comuna}
              </p>
              <p>
                Avalúo fiscal{" "}
                {property.fiscal_value.amount.toLocaleString("es-CL", {
                  style: "currency",
                  currency: property.fiscal_value.currency,
                })}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Also the way out of «Falta conectar el SII», when the wrong holder was chosen. */}
      {!showForm && (
        <Link href="/home?change=1" className="mt-6 inline-block underline">
          Cambiar permisos
        </Link>
      )}
    </main>
  );
}
