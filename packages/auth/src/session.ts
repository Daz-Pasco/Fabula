import type { Session } from "@fabula/contracts/identity";
import { getAuth } from "./auth";

export async function readSession(headers: Headers): Promise<Session | null> {
  const current = await getAuth().api.getSession({ headers });

  if (!current) return null;

  const { session, user } = current;

  return {
    id: session.id,
    expiresAt: session.expiresAt.toISOString(),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image ?? null,
    },
  };
}
