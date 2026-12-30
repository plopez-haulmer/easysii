import Image from "next/image";
import Link from "next/link";
import { disconnectSii } from "~/app/connect/actions";
import { findConnection } from "~/lib/connections";
import { viewer } from "~/lib/session";
import { READ_SII } from "~/lib/sii";
import logo from "../icon.png";

export default async function HomePage() {
  const { name, rut, holders, companiesUnread } = await viewer();
  return (
    <main className="mx-auto max-w-xl p-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-xl font-semibold">
          <Image src={logo} alt="" width={32} height={32} className="rounded-md" />
          easySII
        </h1>
        <form action="/logout" method="post" className="text-sm">
          {rut ? `${name} · ${rut}` : name} ·{" "}
          <button type="submit" className="underline">
            Salir
          </button>
        </form>
      </header>
      {companiesUnread && (
        <p role="alert" className="mb-4 rounded bg-amber-50 p-3 text-amber-900">
          No pudimos leer tus Empresas en AndCo.{" "}
          <a href="/login" className="underline">
            Volver a intentarlo
          </a>
        </p>
      )}
      <ul className="divide-y divide-slate-200 rounded border border-slate-200">
        {holders.map(({ label, value, subject }) => {
          const connection = findConnection(subject);
          const sii = connection && READ_SII(connection);
          return (
            <li key={value} className="p-4">
              <h2 className="font-medium">{label}</h2>
              {sii ? (
                <>
                  <p className="flex justify-between">
                    <span>{!label.includes(sii.taxpayer.rut) && sii.taxpayer.rut}</span>
                    <span className="text-green-700">● Conectado</span>
                  </p>
                  <p className="text-sm text-slate-600">
                    {sii.taxpayer.name} · {sii.taxpayer.activities.join(", ")}
                  </p>
                  <form action={disconnectSii} className="flex justify-between text-sm">
                    <span className="text-slate-600">Propiedades: {sii.properties.length}</span>
                    <input type="hidden" name="subject" value={value} />
                    <button type="submit" className="underline">
                      Desconectar
                    </button>
                  </form>
                </>
              ) : (
                <p className="flex justify-between">
                  <span className="text-slate-600">Sin conexión con el SII</span>
                  <Link href={{ pathname: "/connect", query: { subject: value } }} className="underline">
                    Conectar
                  </Link>
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
