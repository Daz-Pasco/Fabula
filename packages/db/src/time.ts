import { count, gt, type SQL, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

interface Span {
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
}

const interval = ({ days = 0, hours = 0, minutes = 0, seconds = 0 }: Span) =>
  sql`make_interval(days => ${days}, hours => ${hours}, mins => ${minutes}, secs => ${seconds})`;

export const now = sql<Date>`now()`;

export const ago = (span: Span) => sql<Date>`${now} - ${interval(span)}`;

export const fromNow = (span: Span) => sql<Date>`${now} + ${interval(span)}`;

export function countAfter(
  column: AnyPgColumn<{ data: Date }>,
  cutoff: SQL<Date>,
) {
  return count().append(sql` filter (where ${gt(column, cutoff)})`);
}
