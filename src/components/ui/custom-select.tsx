import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CustomSelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  description?: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  leftIcon?: React.ReactNode;
  highlightArrow?: boolean;
  className?: string;
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option...",
  leftIcon,
  highlightArrow = true,
  className,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (isOpen) {
      const idx = options.findIndex((o) => o.value === value);
      setHighlightedIndex(idx >= 0 ? idx : 0);
    }
  }, [isOpen, options, value]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return;
      if (event.key === "Escape") {
        setIsOpen(false);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setHighlightedIndex((i) => (i + 1) % Math.max(options.length, 1));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setHighlightedIndex((i) => (i - 1 + options.length) % Math.max(options.length, 1));
      } else if (event.key === "Enter" && highlightedIndex >= 0 && options[highlightedIndex]) {
        event.preventDefault();
        onChange(options[highlightedIndex].value);
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, options, highlightedIndex, onChange]);

  return (
    <div className={cn("relative w-full", className)} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={cn(
          "group flex w-full items-center justify-between gap-2.5 rounded-xl border bg-surface py-2.5 pl-3.5 pr-2 text-left text-sm text-ink shadow-sm outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-accent/60",
          isOpen
            ? "border-accent"
            : "border-hairline hover:border-faint",
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {selectedOption?.icon || leftIcon}
          <span className={cn("truncate font-medium", !selectedOption && "text-muted")}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-200",
            highlightArrow
              ? "bg-accent-soft text-accent group-hover:bg-accent/20"
              : "bg-transparent text-muted group-hover:text-ink",
            isOpen && "bg-accent/25 text-accent",
          )}
          aria-hidden="true"
        >
          <ChevronDown
            className={cn("h-3.5 w-3.5 transition-transform duration-200", isOpen && "rotate-180")}
          />
        </span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 right-0 top-full z-popover mt-2 max-h-60 overflow-y-auto rounded-xl border border-hairline bg-elevated p-1.5 shadow-lg custom-scrollbar"
          >
            <div className="space-y-0.5" role="listbox">
              {options.map((option, idx) => {
                const isSelected = option.value === value;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange(option.value);
                      setIsOpen(false);
                    }}
                    className={cn(
                      "group/opt my-0.5 flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors duration-150",
                      isSelected
                        ? "bg-accent-soft font-semibold text-accent"
                        : isHighlighted
                          ? "bg-accent-muted text-ink"
                          : "text-ink hover:bg-accent-muted",
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      {option.icon && (
                        <span
                          className={cn(
                            "shrink-0 transition-colors",
                            isSelected ? "text-accent" : "text-muted group-hover/opt:text-accent",
                          )}
                        >
                          {option.icon}
                        </span>
                      )}
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-medium">{option.label}</span>
                        {option.description && (
                          <span
                            className={cn(
                              "mt-0.5 truncate text-xs transition-colors",
                              isSelected ? "text-accent/85" : "text-muted",
                            )}
                          >
                            {option.description}
                          </span>
                        )}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="ml-2 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
