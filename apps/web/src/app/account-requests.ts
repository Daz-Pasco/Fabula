import type { Session } from "@fabula/contracts/identity";
import { SESSION_HEADER } from "@fabula/contracts/identity/session-check";
import { assertAccepted, authClient } from "./auth-client";

function forSession(session: Pick<Session, "id">) {
  return { headers: { [SESSION_HEADER]: session.id } };
}

export async function signOut(session: Pick<Session, "id">) {
  await assertAccepted(
    authClient.signOut({ fetchOptions: forSession(session) }),
  );
  window.location.replace("/login");
}

export async function deleteAccount(session: Pick<Session, "id">) {
  await assertAccepted(
    authClient.deleteUser({ fetchOptions: forSession(session) }),
  );
  window.location.replace("/login");
}
