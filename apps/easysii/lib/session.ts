import { headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { andco } from "~/lib/andco";
import { andcoAuth, auth } from "~/lib/auth";
import { SUBJECT_VALUE, type Subject } from "~/lib/connections";
import { FORMAT_RUT } from "~/lib/rut";

/**
 * The signed-in person and the holders they may act for right now: themself and the Companies that
 * AndCo lists. `/` without a session. `companiesUnread` says that AndCo did not answer the list.
 * `rut` is the one AndCo holds for the person, or null: a passport has none, and the read can fail.
 */
export async function viewer() {
  const request = { auth, headers: await headers() };
  const session = await auth.api.getSession(request);
  const account = await andcoAuth.account(request);
  if (!session || !account) redirect("/");
  const profile = account.accountId;

  let rut: string | null = null;
  let companies: { id: string; name: string }[] | null = [];
  try {
    const credentials = await andcoAuth.credentials(request);
    if (!credentials) redirect("/");
    const { rest } = andco.with(credentials);

    const identities = await rest.http.GET("/profiles/{profile_id}/identities", {
      params: { path: { profile_id: profile } },
    });
    if (identities.error) console.error("[viewer] AndCo did not give the RUT %o", identities.error);
    const document = identities.data?.edges.find(({ node }) => node.country === "CL" && node.document_kind === "nin");
    if (document) rut = FORMAT_RUT(document.node.document_value);

    let after: string | undefined;
    do {
      const { data, error } = await rest.http.GET("/profiles/{profile_id}/organizations", {
        params: { path: { profile_id: profile }, query: { after } },
      });
      if (error) throw error;
      companies.push(...data.edges.map((edge) => edge.node));
      after = data.pageInfo.hasNextPage ? (data.pageInfo.endCursor ?? undefined) : undefined;
    } while (after);
  } catch (error) {
    unstable_rethrow(error);
    console.error("[viewer] AndCo did not list the Companies %o", error);
    companies = null;
  }
  const holders = [
    { label: rut ? `Tú · ${rut}` : "Tú", subject: { type: "profile", identifier: profile } as Subject },
    ...(companies ?? []).map(({ id, name }) => ({
      label: name,
      subject: { type: "organization", identifier: id } as Subject,
    })),
  ].map((holder) => ({ ...holder, value: SUBJECT_VALUE(holder.subject) }));
  return { name: session.user.name, rut, holders, companiesUnread: companies === null };
}

/**
 * The subject that a form names, if this person may act for it. The Profile id comes from the
 * session and the Company must be in the list, so a caller cannot name somebody else.
 */
export async function ownSubject(value: FormDataEntryValue | null): Promise<Subject | null> {
  const { holders } = await viewer();
  return holders.find((holder) => holder.value === value)?.subject ?? null;
}
