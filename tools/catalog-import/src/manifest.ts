import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import contract from "../../../services/recommender/openapi.json" with {
  type: "json",
};

const WORDS_PER_PAGE = 275;

const data = new URL("../../../data/", import.meta.url);

const text = z.string().trim().min(1);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const secureUrl = z.url({ protocol: /^https$/ });

const entrySchema = z
  .object({
    id: z.string().regex(/^S\d{6}$/),
    title: text,
    authors: z.array(text),
    genres: z.array(text),
    subjects: z.array(text),
    language: z.literal("en"),
    year: z.int(),
    wordCount: z.int().positive(),
    pages: z.int().positive(),
    isbn: z
      .string()
      .regex(/^\d{13}$/)
      .optional(),
    publisher: text,
    sourceUrl: secureUrl,
    downloadUrl: secureUrl,
    licenseUrl: secureUrl,
    rightsNote: text,
    sha256: digest,
    coverSha256: digest,
  })
  .refine(
    ({ pages, wordCount }) => pages === Math.ceil(wordCount / WORDS_PER_PAGE),
    { path: ["pages"] },
  );

const manifestSchema = z
  .array(entrySchema)
  .min(1)
  .refine(
    (entries) => new Set(entries.map(({ id }) => id)).size === entries.length,
  );

const workIdsSchema = z.record(z.string(), z.string().regex(/^OL\d+W$/));

export async function readManifest() {
  const [editions, mapping] = await Promise.all([
    readFile(new URL("catalog-editions.json", data)),
    readFile(new URL("canonical-work-map.json", data)),
  ]);
  const version = createHash("sha256")
    .update(editions)
    .update(mapping)
    .digest("hex");
  const expected =
    contract.components.schemas.RankRequest.properties.catalogVersion.const;

  if (version !== expected) {
    throw new Error(
      "The catalog differs from the ranking contract. Regenerate the contract and ranking index before importing.",
    );
  }

  const entries = manifestSchema.parse(JSON.parse(editions.toString("utf8")));
  const workIds = workIdsSchema.parse(JSON.parse(mapping.toString("utf8")));

  return entries.map((entry) => ({
    ...entry,
    workId: workIds[entry.id] ?? `book-${entry.id}`,
  }));
}

export type CatalogEntry = Awaited<ReturnType<typeof readManifest>>[number];
