import { z } from "zod";

const blockSchema = z.looseObject({ type: z.string() });

const messageSchema = z.looseObject({
  role: z.string(),
  content: z.union([z.string(), z.array(blockSchema)]),
});

const requestSchema = z.looseObject({ messages: z.array(messageSchema) });

type Message = z.infer<typeof messageSchema>;

const toolResults = ({ content }: Message) =>
  typeof content === "string"
    ? []
    : content.filter(({ type }) => type === "tool_result");

export function boundRequest(body: string, maxBytes: number) {
  const request = requestSchema.parse(JSON.parse(body));
  const { messages } = request;
  const write = () => {
    const text = JSON.stringify(request);

    return Buffer.byteLength(text) <= maxBytes ? text : null;
  };
  let past = messages.findLastIndex(
    (message) => message.role === "user" && toolResults(message).length === 0,
  );
  let fitting = write();

  while (!fitting && past >= 2) {
    messages.splice(0, 2);
    past -= 2;
    fitting = write();
  }

  for (const result of messages.flatMap(toolResults)) {
    if (fitting) break;

    result.content = JSON.stringify({ error: "omitted_to_fit" });
    fitting = write();
  }

  return fitting;
}
