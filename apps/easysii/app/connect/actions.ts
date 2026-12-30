"use server";

import { redirect } from "next/navigation";
import { connectSubject, disconnectSubject } from "~/lib/connections";
import { FORMAT_RUT } from "~/lib/rut";
import { ownSubject, viewer } from "~/lib/session";

/** What the form shows again after a refusal. The password is never part of it. */
export type ConnectState = { error?: string; subject?: string; rut?: string };

export async function connectSii(_previous: ConnectState, form: FormData): Promise<ConnectState> {
  const subject = await ownSubject(form.get("subject"));
  const typed = { subject: String(form.get("subject") ?? ""), rut: String(form.get("rut") ?? "") };
  if (!subject) return { ...typed, error: "No pudimos confirmar en AndCo que eres parte de esa Empresa." };

  let rut: string | null;
  if (subject.type === "profile") {
    rut = (await viewer()).rut;
    if (!rut) return { ...typed, error: "AndCo no nos entregó tu RUT. Sal e inicia sesión de nuevo." };
  } else {
    rut = FORMAT_RUT(typed.rut);
    if (!rut) return { ...typed, error: "El RUT no es válido: revisa el dígito verificador." };
  }
  // The simulated SII takes any password that is not empty. It ends here: never stored, logged or sent.
  if (!form.get("password")) return { ...typed, error: "Escribe la clave del SII." };

  connectSubject(subject, rut);
  redirect("/home");
}

export async function disconnectSii(form: FormData) {
  const subject = await ownSubject(form.get("subject"));
  if (!subject) throw new Error("This person is not a member of that Company");
  disconnectSubject(subject);
  redirect("/home");
}
