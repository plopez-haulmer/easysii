import { viewer } from "~/lib/session";
import { ConnectForm } from "./connect-form";

export default async function ConnectPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const { holders } = await viewer();
  const { subject = "profile" } = await searchParams;
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="mb-6 text-xl font-semibold">Conectar con el SII</h1>
      <ConnectForm options={holders} subject={subject} />
    </main>
  );
}
