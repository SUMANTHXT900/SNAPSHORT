import React, { useState, useRef, useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { HelpCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  placement?: "top" | "bottom" | "left" | "right";
  className?: string;
}

export function Tooltip({ content, children, placement = "top", className }: TooltipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltipId = useId();
  const [coords, setCoords] = useState<{ top: number; left: number; position: string }>({
    top: 0,
    left: 0,
    position: placement,
  });

  const updateCoords = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const tooltipWidth = 250;
    const tooltipHeight = 80;

    let top = rect.top - 8;
    let left = rect.left + rect.width / 2;
    let actualPosition = placement;

    if (placement === "top") {
      top = rect.top - 8;
      if (top < tooltipHeight) {
        actualPosition = "bottom";
        top = rect.bottom + 8;
      }
    } else if (placement === "bottom") {
      top = rect.bottom + 8;
      if (window.innerHeight - top < tooltipHeight) {
        actualPosition = "top";
        top = rect.top - 8;
      }
    }

    if (left - tooltipWidth / 2 < 14) {
      left = tooltipWidth / 2 + 14;
    } else if (left + tooltipWidth / 2 > window.innerWidth - 14) {
      left = window.innerWidth - tooltipWidth / 2 - 14;
    }

    setCoords({ top, left, position: actualPosition });
  };

  const handleOpen = () => {
    updateCoords();
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const toggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    updateCoords();
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleScrollOrResize = () => updateCoords();
    const handleOutsideClick = (e: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="More information"
        aria-describedby={isOpen ? tooltipId : undefined}
        onMouseEnter={handleOpen}
        onMouseLeave={handleClose}
        onFocus={handleOpen}
        onBlur={handleClose}
        onClick={toggleOpen}
        className="inline-flex items-center rounded-full cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
      >
        {children}
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                id={tooltipId}
                role="tooltip"
                initial={{ opacity: 0, scale: 0.95, y: coords.position === "top" ? 4 : -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: coords.position === "top" ? 4 : -4 }}
                transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  top: `${coords.top}px`,
                  left: `${coords.left}px`,
                  transform: `translate(-50%, ${coords.position === "top" ? "-100%" : "0%"})`,
                }}
                className={cn(
                  "pointer-events-auto fixed z-tooltip w-[250px] rounded-xl border border-hairline bg-elevated p-3.5 text-xs font-normal leading-relaxed text-ink shadow-lg",
                  className,
                )}
                onMouseEnter={() => setIsOpen(true)}
                onMouseLeave={() => setIsOpen(false)}
              >
                {content}
                <div
                  className={cn(
                    "absolute left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-hairline bg-elevated",
                    coords.position === "top"
                      ? "-bottom-1 border-b border-r"
                      : "-top-1 border-l border-t",
                  )}
                />
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

interface InfoTooltipProps {
  content: React.ReactNode;
  icon?: "help" | "info";
  className?: string;
  iconSize?: string;
}

export function InfoTooltip({ content, icon = "help", className, iconSize = "h-4 w-4" }: InfoTooltipProps) {
  const IconComponent = icon === "info" ? Info : HelpCircle;
  return (
    <Tooltip content={content} className={className}>
      <span className="inline-flex items-center justify-center rounded-full p-0.5 text-faint transition-colors duration-150 hover:bg-accent-soft hover:text-accent">
        <IconComponent className={iconSize} strokeWidth={1.75} aria-hidden="true" />
      </span>
    </Tooltip>
  );
}
