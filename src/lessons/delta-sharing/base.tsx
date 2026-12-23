"use client";

import { PartnersBase } from "../campus-blueprint";
import { useShare } from "./store";

/*
 * The base world, drawn once under every step: the Campus Blueprint's partners zone (the provider campus with its pickup window, the road, the recipient campus and the
 * three data-mesh domains). It follows the store only: the recipient's type, the state of the grant, whether the share's catalog is mounted. Trucks, tickets, crates and
 * the domains' windows are time-driven and live in each step's Scene.
 */
export function Base({ n }: { n: number }) {
  const recipient = useShare((s) => s.recipient);
  const access = useShare((s) => s.access);
  const domains = n === 1 || n >= 6;
  return (
    <PartnersBase
      recipient={recipient}
      window={n === 3 && access === "revoked" ? "closed" : "open"}
      truck={false}
      recipientCatalog={(n === 4 || n === 5) && recipient === "fabrikam" ? "built" : "hidden"}
      domains={domains ? undefined : false}
      windows={n === 1 || n === 8}
    />
  );
}
