import { SearchInput } from "@fabula/ui/components/search-input";
import { useState } from "react";

export function SearchForm({
  query,
  onChange,
}: {
  query: string;
  onChange: (query: string) => void;
}) {
  const [draft, setDraft] = useState({ query, text: query });

  if (draft.query !== query) setDraft({ query, text: query });

  function type(text: string) {
    setDraft({ query, text });

    if (!text && query) onChange("");
  }

  return (
    <search>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onChange(draft.text.trim());
        }}
      >
        <SearchInput
          variant="ghost"
          className="w-64 max-w-full flex-none transition-[width] duration-300 ease-glide has-[input:placeholder-shown:not(:focus)]:w-11 [&_input:placeholder-shown:not(:focus)]:cursor-pointer"
          aria-label="Search by title or author"
          name="query"
          enterKeyHint="search"
          maxLength={240}
          value={draft.text}
          onValueChange={type}
          placeholder="Search by title or author"
        />
      </form>
    </search>
  );
}
