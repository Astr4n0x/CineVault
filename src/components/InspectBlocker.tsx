import { ShieldAlert } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function isBlockedShortcut(e: KeyboardEvent): boolean {
  const key = e.key.toUpperCase();
  if (e.key === "F12" || e.keyCode === 123) return true;

  // Ctrl+Shift+I/J/C/K/E (Windows/Linux) or Cmd+Option+I/J/C/U (macOS)
  if ((e.ctrlKey && e.shiftKey) || (e.metaKey && e.altKey)) {
    if (key === "I" || key === "J" || key === "C" || key === "K" || key === "E" || key === "U") {
      return true;
    }
  }

  // Ctrl+U / Cmd+U (View Source) and Ctrl+S / Cmd+S (Save Page)
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
    if (key === "U" || key === "S") return true;
  }

  return false;
}

function detectDevToolsOpen(): boolean {
  if (typeof window === "undefined") return false;

  // 1. Window outer vs inner dimension delta (desktop fine-pointer browsers)
  const isFinePointer =
    typeof window.matchMedia === "function" && window.matchMedia("(pointer: fine)").matches;

  if (isFinePointer && window.outerWidth > 0 && window.outerHeight > 0) {
    const widthDiff = window.outerWidth - window.innerWidth;
    const heightDiff = window.outerHeight - window.innerHeight;
    if (widthDiff > 180 || heightDiff > 180) {
      return true;
    }
  }

  // 2. Debugger timing trap (no-op when DevTools is closed; stalls when open)
  try {
    const start = performance.now();
    // eslint-disable-next-line no-new-func
    new Function("debugger")();
    if (performance.now() - start > 100) {
      return true;
    }
  } catch {
    // Ignore if CSP blocks Function constructor.
  }

  return false;
}

export function InspectBlocker({ children }: { children: ReactNode }) {
  const [inspectDetected, setInspectDetected] = useState(false);

  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlockedShortcut(e)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onSelectStart = (e: Event) => {
      if (!isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    const onDragStart = (e: DragEvent) => {
      if (!isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", onContextMenu, true);
    window.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("selectstart", onSelectStart, true);
    document.addEventListener("dragstart", onDragStart, true);

    const check = () => {
      setInspectDetected(detectDevToolsOpen());
    };

    check();
    const intervalId = window.setInterval(check, 1500);
    window.addEventListener("resize", check);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu, true);
      window.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("selectstart", onSelectStart, true);
      document.removeEventListener("dragstart", onDragStart, true);
      window.clearInterval(intervalId);
      window.removeEventListener("resize", check);
    };
  }, []);

  if (inspectDetected) {
    return (
      <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background px-6 text-center select-none">
        <div className="flex size-16 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
          <ShieldAlert className="size-8" />
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">
          Site Inspection Blocked
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Developer tools and site inspection are disabled on CineVault. Please close your browser
          developer tools to continue watching.
        </p>
      </div>
    );
  }

  return <div className="select-none">{children}</div>;
}
