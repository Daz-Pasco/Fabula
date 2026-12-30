import { expect, test } from "vitest";
import { boundRequest } from "../src/integrations/claude/bounded-request";

const long = "x".repeat(1_000);
const question = { role: "user", content: "What should I read?" };
const past = [
  { role: "user", content: long },
  { role: "assistant", content: long },
];
const search = (id: string) => [
  { role: "assistant", content: [{ type: "tool_use", id }] },
  {
    role: "user",
    content: [{ type: "tool_result", tool_use_id: id, content: long }],
  },
];

const bound = (messages: object[], maxBytes: number) => {
  const body = boundRequest(JSON.stringify({ messages }), maxBytes);

  return body && JSON.parse(body).messages;
};

test("a long chat loses its oldest exchanges, then its oldest results", () => {
  const current = [question, ...search("a"), ...search("b")];

  expect(bound([...past, ...past, ...current], 5_000)).toEqual([
    ...past,
    ...current,
  ]);
  expect(bound([...past, ...current], 1_600)).toEqual([
    question,
    current[1],
    {
      role: "user",
      content: [
        {
          type: "tool_result",
          tool_use_id: "a",
          content: JSON.stringify({ error: "omitted_to_fit" }),
        },
      ],
    },
    ...search("b"),
  ]);
  expect(bound([{ role: "user", content: long }], 500)).toBeNull();
});
