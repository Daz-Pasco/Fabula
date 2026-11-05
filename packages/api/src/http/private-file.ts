import { readSession } from "@fabula/auth/session";
import { getDatabase, type Transaction } from "@fabula/db/connection";
import { databaseFailureKind, describeFailure } from "@fabula/db/errors";
import { failureCode } from "../platform/failures";
import {
  privateFileResponse,
  privateResponse,
} from "../platform/private-response";

interface PrivateFile {
  name: string;
  open: (
    transaction: Transaction,
    readerId: string,
  ) => Promise<Blob | { personal: Blob } | null | undefined>;
  disposition: "attachment" | "inline";
}

async function answer(request: Request, { open, disposition }: PrivateFile) {
  if (request.method !== "GET") {
    return privateResponse(
      new Response(null, { status: 405, headers: { Allow: "GET" } }),
    );
  }

  const session = await readSession(request.headers);

  if (!session) return privateResponse(new Response(null, { status: 401 }));

  const file = await getDatabase().transaction(
    (transaction) => open(transaction, session.user.id),
    { accessMode: "read only" },
  );

  if (!file) return privateResponse(new Response(null, { status: 404 }));

  const isPersonal = "personal" in file;
  const blob = isPersonal ? file.personal : file;
  const response = new Response(blob, {
    headers: {
      "Content-Type": blob.type,
      "Content-Length": String(blob.size),
      "Content-Disposition": disposition,
    },
  });

  return isPersonal ? privateResponse(response) : privateFileResponse(response);
}

function failureStatus(error: unknown) {
  if (failureCode(error) === "NOT_FOUND") return 404;

  return databaseFailureKind(error) ? 503 : 500;
}

export async function handlePrivateFile(request: Request, file: PrivateFile) {
  try {
    return await answer(request, file);
  } catch (error) {
    const status = failureStatus(error);

    if (status !== 404) console.error(file.name, describeFailure(error));

    return privateResponse(new Response(null, { status }));
  }
}
