import { globSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { check, compile } from "tla";
import { expect, test } from "vitest";

const models = globSync("{apps,packages}/*/test/*.tla.ts");

test.each(models)(
  "%s",
  async (path) => {
    const fileName = resolve(path);
    const model = await compile({
      source: await readFile(fileName, "utf8"),
      fileName,
    });
    const { status, violation } = await check({
      ...model,
      workers: 1,
      onPrint: () => {},
    });
    expect(violation?.name).toBeUndefined();
    expect(status).toBe("success");
  },
  120_000,
);
