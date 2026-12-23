"use client";

import { MotionConfig } from "framer-motion";
import { StoreHydrator } from "@/stores/hydration";
import { ThemeController } from "./ThemeController";
import { Announcer } from "./Announcer";
import { GlobalHotkeys } from "./GlobalHotkeys";
import { HashRouteRedirect } from "./HashRouteRedirect";

/** Always-mounted client services. `reducedMotion="user"` honours prefers-reduced-motion (7.6). */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <StoreHydrator />
      <ThemeController />
      <GlobalHotkeys />
      <HashRouteRedirect />
      <Announcer />
      {children}
    </MotionConfig>
  );
}
