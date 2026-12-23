"use client";

import { useUiStore } from "@/stores/ui";
import { Dialog } from "@/components/ui/Dialog";
import { Kbd } from "@/components/ui/Kbd";

/** Keyboard shortcuts — Visual Bible 11.6. */
const SHORTCUTS: Array<{ keys: string[]; action: string }> = [
  { keys: ["←", "→"], action: "Previous / next step" },
  { keys: ["1–9", "0"], action: "Jump to steps 1–9 (0 is step 10)" },
  { keys: ["Space"], action: "Play / pause (ambient motion too)" },
  { keys: ["R"], action: "Reset the step" },
  { keys: ["T"], action: "Switch Factory / Technical View" },
  { keys: ["S"], action: "Switch Synapse annotations on or off (where a lesson offers them)" },
  { keys: ["B"], action: "Lift the Break it cover (then B again to flip)" },
  { keys: ["I"], action: "Open Inspect for the focused object" },
  { keys: ["P"], action: "Jump to the Predict card" },
  { keys: ["G", "M"], action: "Go to the campus map" },
  { keys: ["⌘K", "Ctrl K"], action: "Search" },
  { keys: ["Esc"], action: "Close the drawer or a coach mark" },
  { keys: ["?"], action: "Show all shortcuts" },
];

export function ShortcutsDialog() {
  const open = useUiStore((s) => s.shortcutsOpen);
  const setOpen = useUiStore((s) => s.setShortcutsOpen);
  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Keyboard shortcuts" width={560}>
      <table className="w-full">
        <tbody>
          {SHORTCUTS.map((s) => (
            <tr key={s.action} className="border-b border-border-subtle last:border-0">
              <td className="w-40 py-2.5 pl-6">
                <span className="flex flex-wrap items-center gap-1">
                  {s.keys.map((k, i) => (
                    <span key={k} className="flex items-center gap-1">
                      {i > 0 && <span className="type-body-s text-text-secondary">{s.keys[0] === "G" ? "then" : "/"}</span>}
                      <Kbd>{k}</Kbd>
                    </span>
                  ))}
                </span>
              </td>
              <td className="py-2.5 pr-6 type-body-s text-text-primary">{s.action}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Dialog>
  );
}
