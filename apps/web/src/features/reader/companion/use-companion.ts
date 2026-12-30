import type { ReadableText } from "@fabula/contracts/reader";
import type { Answer, Question } from "@fabula/contracts/reader/companion";
import { createScrollAreaController } from "@fabula/ui/primitives/scroll-area";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../../../app/context";
import { hasCode } from "../../../shared/rpc-error";

export interface Exchange {
  id: string;
  question: Question;
  quote: string | null;
  answer?: Answer;
  error?: Error;
}

export function useCompanion(
  text: ReadableText,
  renew: () => Promise<ReadableText>,
) {
  const { orpc } = useApp();
  const request = useRef<AbortController | null>(null);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [scroll] = useState(createScrollAreaController);

  useEffect(() => () => request.current?.abort(), []);

  function finish(id: string, outcome: Pick<Exchange, "answer" | "error">) {
    setExchanges((current) =>
      current.map((exchange) =>
        exchange.id === id ? { ...exchange, ...outcome } : exchange,
      ),
    );
  }

  const { mutate, isPending } = useMutation({
    mutationFn: async ({ question }: Exchange) => {
      const controller = new AbortController();
      const { signal } = controller;
      const ask = ({ id, digest }: ReadableText) =>
        orpc.reader.ask.call({ textId: id, digest, ...question }, { signal });

      request.current = controller;

      try {
        return await ask(text);
      } catch (error) {
        if (!hasCode(error, "TEXT_VERSION_CHANGED")) throw error;

        const next = await renew();

        if (next.textDigest !== text.textDigest) throw error;

        return await ask(next);
      }
    },
  });

  return {
    exchanges,
    scroll,
    isPending,
    ask: (question: Question, quote: string | null, onFailed?: () => void) => {
      const exchange = { id: crypto.randomUUID(), question, quote };

      setExchanges((current) => [...current, exchange]);
      scroll.scrollToEnd({ behavior: "instant" });
      mutate(exchange, {
        onSuccess: (answer) => finish(exchange.id, { answer }),
        onError: (error) => {
          finish(exchange.id, { error });
          onFailed?.();
        },
      });
    },
    stop: () => request.current?.abort(),
  };
}
