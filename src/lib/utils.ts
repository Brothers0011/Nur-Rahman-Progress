import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// نعرّف tailwind-merge بأسماء نظام التصميم (tailwind.config.ts) حتى لا يحذف مثلاً text-foreground
// ظناً أن text-h2 لون، أو يُبقي rounded-xl مع rounded-control معاً.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "display-lg", "h2", "h3", "body-lg", "body", "label", "meta"] }],
      rounded: [{ rounded: ["control", "card", "panel", "panel-lg"] }],
      shadow: [{ shadow: ["e1", "e2", "e3", "paper"] }],
      z: [{ z: ["nav", "player", "dialog", "toast"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
