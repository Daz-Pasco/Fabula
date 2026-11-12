import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

onlineManager.setEventListener((setOnline) => {
  if (typeof window === "undefined") return;

  const read = () => setOnline(navigator.onLine);

  read();
  window.addEventListener("online", read);
  window.addEventListener("offline", read);

  return () => {
    window.removeEventListener("online", read);
    window.removeEventListener("offline", read);
  };
});

const subscribe = (notify: () => void) => onlineManager.subscribe(notify);

export function useOnline() {
  return useSyncExternalStore(
    subscribe,
    () => onlineManager.isOnline(),
    () => true,
  );
}
