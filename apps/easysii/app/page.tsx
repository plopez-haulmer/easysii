import Image from "next/image";
import logo from "./icon.png";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto max-w-md p-6 text-center">
      <Image src={logo} alt="" width={64} height={64} className="mx-auto mb-4 rounded-xl" />
      <h1 className="mb-4 text-2xl font-semibold">easySII</h1>
      <p className="mb-6">Conecta tus datos del SII con otras aplicaciones.</p>
      {error && (
        <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-red-800">
          No pudimos iniciar tu sesión con AndCo. Inténtalo de nuevo.
        </p>
      )}
      {/* A full navigation, never a prefetch: this GET starts an authorization. */}
      <a href="/login" className="inline-block rounded bg-slate-900 px-4 py-2 text-white">
        Iniciar sesión con AndCo
      </a>
    </main>
  );
}
