import { DatabaseSync } from "node:sqlite";

export const database = new DatabaseSync(process.env.DATABASE_FILE || "easysii.sqlite", { timeout: 5000 });

database.exec(`
  create table if not exists sii_connections (
    subject_type text not null,        -- 'profile' | 'organization'
    subject_identifier text not null,  -- the id that AndCo puts in the Grant
    rut text not null,
    connected_at integer not null,
    primary key (subject_type, subject_identifier)
  )
`);
