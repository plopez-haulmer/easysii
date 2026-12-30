import { redirect } from "next/navigation";
import { viewer } from "~/lib/session";
import { ConnectForm } from "./connect-form";

export default async function ConnectPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const { holders } = await viewer();
  const { subject = "profile" } = await searchParams;
  const holder = holders.find(({ value }) => value === subject);
  if (!holder) redirect("/home");
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="mb-6 text-xl font-semibold">Conectar con el SII</h1>
      <ConnectForm label={holder.label} subject={holder.value} />
    </main>
  );
}
