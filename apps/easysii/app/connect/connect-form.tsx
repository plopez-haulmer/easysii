"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type ConnectState, connectSii } from "./actions";

const FIELD = "mt-1 w-full rounded border border-slate-300 px-3 py-2";

export function ConnectForm({ label, subject }: { label: string; subject: string }) {
  const [state, action, pending] = useActionState<ConnectState, FormData>(connectSii, {});
  return (
    <form action={action} className="space-y-4">
      {state.error && (
        <p role="alert" className="rounded bg-red-50 p-3 text-red-800">
          {state.error}
        </p>
      )}
      <div>
        ¿De quién?
        <p className="mt-1 font-medium">{label}</p>
        <input type="hidden" name="subject" value={subject} />
      </div>
      {/* The RUT of the person comes from AndCo, never from the form. */}
      {subject !== "profile" && (
        <label className="block">
          RUT
          <input name="rut" required defaultValue={state.rut} placeholder="76.543.210-3" className={FIELD} />
        </label>
      )}
      <label className="block">
        Clave SII
        <input name="password" type="password" required autoComplete="off" className={FIELD} />
      </label>
      <p className="text-sm text-slate-600">Es una demostración: no uses tu clave real. No la guardamos.</p>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="rounded bg-slate-900 px-4 py-2 text-white">
          Conectar
        </button>
        <Link href="/home" className="text-slate-600 underline">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
