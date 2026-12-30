import { useRouter } from "@tanstack/react-router";

export function useApp() {
  return useRouter().options.context;
}
