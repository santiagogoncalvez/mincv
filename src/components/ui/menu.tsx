"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const MenuCloseContext = createContext<() => void>(
  /* fuera de un menú: no hace nada */ () => undefined
);

interface MenuProps {
  /** Botón que abre el menú. Recibe las props de accesibilidad a aplicar. */
  trigger: (props: {
    "aria-expanded": boolean;
    "aria-haspopup": "menu";
    onClick: () => void;
    ref: React.Ref<HTMLButtonElement>;
  }) => React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Menú desplegable mínimo (sin dependencias): abre con clic, cierra con
 * clic afuera, Escape o al elegir un item. Los items van como hijos.
 */
export function Menu({ trigger, children, className }: MenuProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <MenuCloseContext.Provider value={close}>
      <div ref={wrapRef} className={cn("relative", className)}>
        {trigger({
          "aria-expanded": open,
          "aria-haspopup": "menu",
          onClick: () => setOpen((v) => !v),
          ref: triggerRef,
        })}
        {open && (
          <div
            role="menu"
            className="absolute right-0 top-full z-50 mt-1 min-w-44 overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
          >
            {children}
          </div>
        )}
      </div>
    </MenuCloseContext.Provider>
  );
}

interface MenuItemProps {
  onClick: () => void;
  children: React.ReactNode;
}

export function MenuItem({ onClick, children }: MenuItemProps) {
  const close = useContext(MenuCloseContext);

  return (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        close();
        onClick();
      }}
      className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </button>
  );
}
