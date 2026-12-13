"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { X } from "lucide-react";

type DrawerProps = {
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  triggerClassName?: string;
};

const widths = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export default function Drawer({
  trigger,
  title,
  description,
  children,
  size = "lg",
  triggerClassName,
  open: controlledOpen,
  onOpenChange,
}: DrawerProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      {trigger && <div className={triggerClassName} onClickCapture={() => setOpen(true)}>{trigger}</div>}
      {open && (
        <div className="fixed inset-0 z-[100]">
          <button
            type="button"
            aria-label="Close drawer"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default animate-[drawer-backdrop-in_160ms_ease-out] bg-black/70 backdrop-blur-[2px]"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            className={`absolute inset-y-0 right-0 flex w-full ${widths[size]} animate-[drawer-in_180ms_ease-out] flex-col border-l border-white/10 bg-[#15171b] shadow-2xl shadow-black/50`}
          >
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[.08] px-5 py-5 sm:px-7">
              <div className="min-w-0">
                <h2 id={titleId} className="text-base font-semibold text-[#f5f3ee]">{title}</h2>
                {description && <p id={descriptionId} className="mt-1.5 text-xs leading-5 text-white/45">{description}</p>}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close drawer"
                className="shrink-0 rounded-lg border border-white/10 p-2 text-white/55 transition hover:border-white/20 hover:text-white"
              >
                <X size={17} />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">{children}</div>
          </section>
        </div>
      )}
    </>
  );
}
