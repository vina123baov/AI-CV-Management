import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  cloneElement,
} from "react";

/* ================= Context ================= */

type PopoverContextType = {
  open: boolean;
  setOpen: (v: boolean) => void;
  triggerRef: React.RefObject<HTMLDivElement>;
};

const PopoverContext = createContext<PopoverContextType | null>(null);

/* ================= Popover ================= */

export function Popover({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);

  return (
    <PopoverContext.Provider value={{ open, setOpen, triggerRef }}>
      <div className="relative inline-block w-full">
        {children}
      </div>
    </PopoverContext.Provider>
  );
}

/* ================= PopoverTrigger ================= */

type PopoverTriggerProps = {
  children: ReactNode;
  asChild?: boolean;
};

export function PopoverTrigger({ children, asChild }: PopoverTriggerProps) {
  const ctx = useContext(PopoverContext);
  if (!ctx) {
    throw new Error("PopoverTrigger must be used inside Popover");
  }

  const { open, setOpen, triggerRef } = ctx;

  const triggerProps = {
    ref: triggerRef,
    onClick: () => setOpen(!open),
    className: `
      inline-flex items-center
      cursor-pointer
      rounded-md
      transition-colors
      hover:bg-gray-100
      focus:outline-none
      focus:ring-2 focus:ring-blue-500
    `,
  };

  if (asChild && typeof children === "object") {
    return cloneElement(children as any, triggerProps);
  }

  return (
    <div {...triggerProps}>
      {children}
    </div>
  );
}

/* ================= PopoverContent ================= */

type PopoverContentProps = {
  children: ReactNode;
  className?: string;
};

export function PopoverContent({
  children,
  className = "",
}: PopoverContentProps) {
  const ctx = useContext(PopoverContext);
  if (!ctx) {
    throw new Error("PopoverContent must be used inside Popover");
  }

  const { open, setOpen, triggerRef } = ctx;
  const contentRef = useRef<HTMLDivElement>(null);

  /* ---- Click outside to close ---- */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        contentRef.current &&
        !contentRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [setOpen, triggerRef]);

  if (!open) return null;

  return (
    <div
      ref={contentRef}
      className={`
        absolute z-50 mt-2 min-w-[200px]
        rounded-xl
        border border-gray-200
        bg-white
        shadow-xl

        p-4
        text-sm text-gray-700

        animate-popover
        origin-top

        ${className}
      `}
    >
      {children}
    </div>
  );
}
