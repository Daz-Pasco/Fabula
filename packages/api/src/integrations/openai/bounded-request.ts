import { z } from "zod";

const itemSchema = z.looseObject({
  role: z.string().optional(),
  type: z.string().optional(),
});

const requestSchema = z.looseObject({
  input: z.union([z.array(itemSchema), z.string()]),
});

type RequestItem = z.infer<typeof itemSchema>;

const isPairAt = (input: RequestItem[], start: number) =>
  input[start]?.role === "user" &&
  input[start + 1]?.role === "assistant" &&
  input[start + 2]?.role === "user";

export function boundRequest(body: string, maxBytes: number) {
  const request = requestSchema.parse(JSON.parse(body));
  const input = typeof request.input === "string" ? [] : request.input;
  const write = () => {
    const text = JSON.stringify(request);

    return Buffer.byteLength(text) <= maxBytes ? text : null;
  };
  const oldest = input.findIndex(({ role }) => role === "user");
  let fitting = write();

  while (!fitting && isPairAt(input, oldest)) {
    input.splice(oldest, 2);
    fitting = write();
  }

  for (const item of input) {
    if (fitting) break;
    if (item.type !== "function_call_output") continue;

    item.output = JSON.stringify({ error: "omitted_to_fit" });
    fitting = write();
  }

  return fitting;
}
