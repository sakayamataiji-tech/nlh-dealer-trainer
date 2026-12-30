"use client";
import { useEffect } from "react";
import type { SuitName } from "@/components/Suit";

/** Browser chrome colour per cloth; same values as --room in globals.css. */
const ROOM: Record<SuitName | "room", string> = { room: "#0b0b0f", spade: "#0c0d12", heart: "#1b050c", diamond: "#070d29", club: "#03170f" };

/** Lays a cloth over the whole page: background, overscroll area and the browser's own bars. */
export function useCloth(suit: SuitName | null) {
  useEffect(() => {
    const key = suit ?? "room";
    document.documentElement.dataset.cloth = key;
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => (m.content = ROOM[key]));
    return () => {
      document.documentElement.dataset.cloth = "room";
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => (m.content = ROOM.room));
    };
  }, [suit]);
}
