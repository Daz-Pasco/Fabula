import type { z } from "zod";

export function environmentReader<Schema extends z.ZodType>(schema: Schema) {
  let environment: z.output<Schema> | undefined;

  return () => {
    if (environment === undefined) {
      const parsed = schema.safeParse(process.env);

      if (!parsed.success) {
        const names = parsed.error.issues.map((issue) => issue.path.join("."));
        throw new Error(`Invalid configuration: ${names.join(", ")}`);
      }

      environment = parsed.data;
    }

    return environment;
  };
}
