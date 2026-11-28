import { useEffect, useSyncExternalStore } from "react";

function subscribe(notify: () => void) {
  document.addEventListener("fullscreenchange", notify);

  return () => document.removeEventListener("fullscreenchange", notify);
}

function readState() {
  if (!document.fullscreenEnabled) return "unsupported";

  return document.fullscreenElement ? "on" : "off";
}

const ignore = () => undefined;

function leave() {
  if (document.fullscreenElement) document.exitFullscreen().catch(ignore);
}

function toggle() {
  if (document.fullscreenElement) return leave();

  document.documentElement.requestFullscreen().catch(ignore);
}

export function useFullscreen() {
  const state = useSyncExternalStore(subscribe, readState, () => "unsupported");

  useEffect(() => leave, []);

  return {
    isSupported: state !== "unsupported",
    isFullscreen: state === "on",
    toggle,
  };
}
