import type { ReadableText } from "@fabula/contracts/reader";
import { hasPoint, progressOf } from "@fabula/contracts/reader/outline";
import type { Position } from "@fabula/contracts/reader/reading";
import type { TextPoint } from "@fabula/contracts/reader/text";
import { ORPCError } from "@orpc/client";

export function aText(changes: Partial<ReadableText> = {}): ReadableText {
  return {
    id: "text-1",
    digest: "files-1",
    textDigest: "words-1",
    source: { kind: "catalog", editionId: "edition-1", workId: "work-1" },
    title: "Dracula",
    authors: ["Bram Stoker"],
    outline: {
      language: "en",
      start: { section: 0, offset: 0 },
      sections: [{ length: 1000 }, { length: 1000 }, { length: 1000 }],
      contents: [],
    },
    ...changes,
  };
}

interface Save {
  operationId: string;
  expectedRevision: number | null;
  at: TextPoint;
  digest: string;
}

export function createPositionServer(text = aText()) {
  const receipts = new Map<string, Position>();
  const server = {
    text: text as ReadableText | null,
    position: null as Position | null,
    saves: [] as Save[],
    losesAnswers: 0,
    losesRequests: 0,
    write(at: TextPoint) {
      server.position = {
        at,
        progress: server.text ? progressOf(server.text.outline, at) : 0,
        revision: (server.position?.revision ?? 0) + 1,
        savedAt: "2026-12-27T10:00:00.000Z",
      };
      return server.position;
    },
    async save(
      update: Omit<Save, "digest">,
      digest: string,
    ): Promise<Position> {
      server.saves.push({ ...update, digest });

      if (server.losesRequests > 0) {
        server.losesRequests -= 1;
        throw new TypeError("Failed to fetch");
      }
      if (!server.text) throw new ORPCError("NOT_FOUND");

      const known = receipts.get(update.operationId);

      if (known) return known;
      if (server.text.digest !== digest) {
        throw new ORPCError("TEXT_VERSION_CHANGED");
      }
      if (!hasPoint(server.text.outline, update.at)) {
        throw new ORPCError("NOT_FOUND");
      }
      if ((server.position?.revision ?? null) !== update.expectedRevision) {
        throw new ORPCError("CONFLICT");
      }

      const saved = server.write(update.at);

      receipts.set(update.operationId, saved);

      if (server.losesAnswers > 0) {
        server.losesAnswers -= 1;
        throw new TypeError("Failed to fetch");
      }

      return saved;
    },
    async read() {
      if (!server.text) throw new ORPCError("NOT_FOUND");

      return server.position;
    },
    async readText() {
      if (!server.text) throw new ORPCError("NOT_FOUND");

      return server.text;
    },
  };

  return server;
}
