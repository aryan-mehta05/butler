"use client";

import { useEffect, useRef, type JSX, type ReactNode } from "react";
import { X } from "lucide-react";

type ModalSize = "md" | "lg" | "xl" | "2xl";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  // Panel width. "md" (default) = max-w-lg; "lg" = max-w-4xl for wider content
  // like the side-by-side resume-extraction review; "xl" = max-w-6xl; "2xl" =
  // max-w-7xl (the app's max content width) for the roomy side-by-side resume
  // generate/edit + live preview (feature 08b / 08c).
  size?: ModalSize;
  children: ReactNode;
};

const SIZE_CLASS: Record<ModalSize, string> = {
  md: "max-w-lg",
  lg: "max-w-4xl",
  xl: "max-w-6xl",
  "2xl": "max-w-7xl",
};

// Native <dialog> in the top layer (no position: fixed). Esc + backdrop close.
export function Modal({
  open,
  onClose,
  title,
  size = "md",
  children,
}: Props): JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        // Backdrop click: the dialog element fills the viewport; clicks on the
        // panel are stopped below, so a click that reaches here is the backdrop.
        if (event.target === ref.current) onClose();
      }}
      className={`m-auto w-full ${SIZE_CLASS[size]} rounded-2xl border border-border bg-surface p-0 shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)] backdrop:bg-overlay/40`}
    >
      <div className="flex items-center justify-between border-b border-border px-6 py-4">
        <h2 className="text-base font-semibold text-text-primary">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="text-text-muted transition-colors hover:text-text-primary"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="px-6 py-5">{children}</div>
    </dialog>
  );
}
