import { Button } from "@fabula/ui/primitives/button";
import { Field, FieldLabel } from "@fabula/ui/primitives/field";
import { Input } from "@fabula/ui/primitives/input";
import { surfaceVariants } from "@fabula/ui/variants/surface";
import { skipToken, useQuery } from "@tanstack/react-query";
import { UserSearch } from "lucide-react";
import { useState } from "react";
import { useApp } from "../../app/context";
import { ReaderRow } from "./reader-row";

export function FindReader() {
  const { orpc } = useApp();
  const [draft, setDraft] = useState("");
  const [wanted, setWanted] = useState<string | null>(null);
  const name = draft.trim();
  const { data, isError, isFetching, refetch } = useQuery(
    orpc.community.find.queryOptions({
      input: wanted === null ? skipToken : { name: wanted },
      retry: false,
    }),
  );

  function find() {
    if (!name) return;
    if (name === wanted) void refetch();
    else setWanted(name);
  }

  return (
    <div className="flex flex-col gap-3">
      <form action={find}>
        <Field>
          <FieldLabel>Add a friend</FieldLabel>
          <div className="flex gap-2">
            <Input
              value={draft}
              onValueChange={setDraft}
              maxLength={200}
              autoComplete="off"
              placeholder="Their full name"
            />
            <Button
              type="submit"
              disabled={!name || isFetching}
              focusableWhenDisabled
            >
              <UserSearch aria-hidden="true" />
              Find
            </Button>
          </div>
        </Field>
      </form>
      {isError && !isFetching ? (
        <p role="alert" className="text-sm text-destructive">
          Could not search for readers. Try again.
        </p>
      ) : null}
      {data?.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">
          Nobody on Fabula is called “{wanted}”. Write the whole name.
        </p>
      ) : null}
      {data?.length ? (
        <ul
          aria-label="Readers found"
          className={surfaceVariants({
            padding: "none",
            className: "divide-y divide-border",
          })}
        >
          {data.map((reader) => (
            <ReaderRow key={reader.id} reader={reader} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
