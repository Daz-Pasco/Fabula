import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@fabula/ui/primitives/table";
import { cn } from "@fabula/ui/utils/cn";
import { Link } from "@tanstack/react-router";
import { memo, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "./code-block";

const linkStyle =
  "font-medium text-link underline decoration-link/40 underline-offset-2 transition-colors hover:decoration-link";

function MarkdownLink({
  href,
  children,
}: {
  href?: string;
  children?: ReactNode;
}) {
  if (!href) return children;

  return href.startsWith("/") && !href.startsWith("//") ? (
    <Link to={href} className={linkStyle}>
      {children}
    </Link>
  ) : (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={linkStyle}
    >
      {children}
    </a>
  );
}

const components: Components = {
  h1: ({ children }) => (
    <h3 className="pt-1 text-base font-semibold">{children}</h3>
  ),
  h2: ({ children }) => <h4 className="pt-1 text-section">{children}</h4>,
  h3: ({ children }) => <h5 className="pt-0.5 text-section">{children}</h5>,
  h4: ({ children }) => <h6 className="pt-0.5 text-section">{children}</h6>,
  p: ({ children }) => <p className="wrap-anywhere">{children}</p>,
  a: MarkdownLink,
  strong: ({ children }) => (
    <strong className="font-semibold text-foreground">{children}</strong>
  ),
  del: ({ children }) => (
    <del className="text-muted-foreground line-through">{children}</del>
  ),
  code: ({ children }) => (
    <code className="rounded-md bg-muted px-1.5 py-0.5 text-xs text-foreground">
      {children}
    </code>
  ),
  pre: ({ node }) => {
    const block = node?.children[0];
    if (block?.type !== "element") return null;

    const [text] = block.children;
    const [language] = [block.properties.className].flat();

    return (
      <CodeBlock
        language={String(language ?? "code").replace("language-", "")}
        code={text?.type === "text" ? text.value.trimEnd() : ""}
      />
    );
  },
  hr: () => <hr className="my-2.5" />,
  blockquote: ({ children }) => (
    <blockquote className="space-y-2 border-l-2 border-primary/40 pl-3 text-muted-foreground">
      {children}
    </blockquote>
  ),
  ul: ({ children }) => (
    <ul className="list-disc space-y-1.5 pl-4.5 marker:text-muted-foreground">
      {children}
    </ul>
  ),
  ol: ({ children, start }) => (
    <ol
      start={start}
      className="list-decimal space-y-1.5 pl-4.5 marker:text-muted-foreground"
    >
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="space-y-1.5 pl-0.5 [&>:is(ul,ol)]:mt-1">{children}</li>
  ),
  table: ({ children }) => (
    <div className="my-2 overflow-hidden rounded-lg border">
      <Table className="text-xs">{children}</Table>
    </div>
  ),
  thead: ({ children }) => (
    <TableHeader className="bg-muted/50">{children}</TableHeader>
  ),
  tbody: ({ children }) => <TableBody>{children}</TableBody>,
  tr: ({ children }) => <TableRow>{children}</TableRow>,
  th: ({ children, style }) => <TableHead style={style}>{children}</TableHead>,
  td: ({ children, style }) => (
    <TableCell style={style} className="align-top">
      {children}
    </TableCell>
  ),
};

const plugins = [remarkGfm, remarkBreaks];

const refused = ["img"];

export const Markdown = memo(function Markdown({
  text,
  isWriting,
}: {
  text: string;
  isWriting: boolean;
}) {
  return (
    <div
      className={cn(
        "space-y-2 text-sm leading-relaxed text-foreground",
        isWriting && "stream-caret",
      )}
    >
      <ReactMarkdown
        components={components}
        remarkPlugins={plugins}
        disallowedElements={refused}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
});
