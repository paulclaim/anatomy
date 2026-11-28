"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { SpeechController } from "./speech-controller";

export function useNarrator(language: string) {
  const [player] = useState(() => new SpeechController(language));
  const state = useSyncExternalStore(player.subscribe, player.getSnapshot, player.getServerSnapshot);

  useEffect(() => {
    let storage: Storage | null = null;
    try { storage = window.localStorage; } catch { /* Private browsing. */ }
    const supported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
    const disconnect = player.connect(
      supported ? window.speechSynthesis : null,
      supported ? (text) => new SpeechSynthesisUtterance(text) : null,
      storage,
    );
    const pauseInBackground = () => { if (document.hidden) player.pause(); };
    window.addEventListener("pagehide", player.stop);
    document.addEventListener("visibilitychange", pauseInBackground);
    return () => {
      window.removeEventListener("pagehide", player.stop);
      document.removeEventListener("visibilitychange", pauseInBackground);
      disconnect();
    };
  }, [player]);

  return { player, state };
}
