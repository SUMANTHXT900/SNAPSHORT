import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface WorkspaceNavigationProps {
  projectName: string;
  projectPath: string;
  onBack: () => void;
}

export function WorkspaceNavigation({ projectName, projectPath, onBack }: WorkspaceNavigationProps) {
  const handleCopyPath = async () => {
    if (!projectPath) return;
    try {
      await navigator.clipboard.writeText(projectPath);
      toast.success("Copied project path");
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="flex min-w-0 items-center gap-3">
      {/* Back / Exit button */}
      <button
        type="button"
        onClick={onBack}
        className={cn(
          "group flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5",
          "font-label text-xs font-semibold tracking-wide transition-all duration-150",
          "text-danger/80 hover:bg-danger/10 hover:text-danger",
          "active:scale-95",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50",
        )}
        aria-label="Back to Dashboard"
        title="Exit workspace — return to Dashboard"
      >
        <ChevronLeft
          className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>Dashboard</span>
      </button>

      {/* Breadcrumb separator */}
      <span className="select-none text-sm font-light text-muted/40" aria-hidden="true">/</span>

      {/* Workspace identity pill — click to copy path */}
      <button
        type="button"
        onClick={handleCopyPath}
        className={cn(
          "group flex min-w-0 flex-col rounded-lg px-2 py-1.5 text-left",
          "transition-colors duration-150 hover:bg-accent-muted",
          "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
        )}
        aria-label={`Copy project path for ${projectName}`}
        title={`Click to copy: ${projectPath}`}
      >
        <span className="truncate font-headline text-base font-semibold text-ink transition-colors duration-150 group-hover:text-accent">
          {projectName}
        </span>
        <span className="max-w-[260px] truncate font-mono text-xs text-faint">
          {projectPath}
        </span>
      </button>
    </div>
  );
}
