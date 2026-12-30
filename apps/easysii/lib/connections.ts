import { database } from "~/lib/database";

/** A person or a Company of AndCo, as the `holder` of a Grant names it. */
export type Subject = { type: "profile" | "organization"; identifier: string };

/** How a form and `/connect?subject=` write a subject: `profile` or `organization:<id>`. */
export const SUBJECT_VALUE = ({ type, identifier }: Subject) => (type === "profile" ? type : `${type}:${identifier}`);

export function findConnection({ type, identifier }: Subject): { rut: string } | undefined {
  return database
    .prepare("select rut from sii_connections where subject_type = ? and subject_identifier = ?")
    .get(type, identifier) as { rut: string } | undefined;
}

export function connectSubject({ type, identifier }: Subject, rut: string) {
  database.prepare("insert or replace into sii_connections values (?, ?, ?, ?)").run(type, identifier, rut, Date.now());
}

export function disconnectSubject({ type, identifier }: Subject) {
  database
    .prepare("delete from sii_connections where subject_type = ? and subject_identifier = ?")
    .run(type, identifier);
}
