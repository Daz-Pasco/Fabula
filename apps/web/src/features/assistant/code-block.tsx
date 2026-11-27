import { Check, Copy } from "lucide-react";
import { CopyButton } from "./copy-button";

const copyLabels = {
  ready: (
    <>
      <Copy aria-hidden="true" />
      Copy
    </>
  ),
  copied: (
    <>
      <Check aria-hidden="true" className="text-status-success" />
      Copied
    </>
  ),
};

export function CodeBlock({
  language,
  code,
}: {
  language: string;
  code: string;
}) {
  return (
    <div className="my-2 overflow-hidden rounded-lg border bg-muted/50">
      <div className="flex items-center justify-between border-b px-2.5 py-1 text-2xs text-muted-foreground">
        <span>{language}</span>
        <CopyButton
          text={code}
          label="Copy code"
          copiedLabel="Copied code"
          size="xs"
          options={copyLabels}
        />
      </div>
      <pre className="overflow-x-auto p-2.5 text-xs leading-relaxed text-foreground">
        <code>{code}</code>
      </pre>
    </div>
  );
}
