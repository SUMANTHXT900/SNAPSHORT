import { Folder, ChevronRight, Archive } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWorkspaceStore } from "@/store/workspace-store";

interface RecentProjectsProps {
  onSelect?: (path: string) => void;
  /** Maximum rows to show. Defaults to 5. */
  limit?: number;
}

export function RecentProjects({ onSelect, limit = 5 }: RecentProjectsProps) {
  const projects = useWorkspaceStore((s) => s.projects);
  // Dashboard shows the top N most-recently opened projects
  const visible = projects.slice(0, limit);

  const formatName = (path: string) =>
    path.split(/[/\\]/).filter(Boolean).pop() || "Project";

  if (visible.length === 0) {
    return (
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-headline text-ink">Recent Projects</h3>
        </div>
        <div className="-mx-2 px-2 py-4 text-sm text-muted">No recent projects</div>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h3 className="font-headline text-headline text-ink">Recent Projects</h3>
        {projects.length > limit && (
          <span className="font-label text-xs text-muted">
            +{projects.length - limit} more in History
          </span>
        )}
      </div>

      <div className="-mx-2">
        {visible.map((project, i) => (
          <button
            key={project.id}
            type="button"
            onClick={() => onSelect?.(project.project_path)}
            className={cn(
              "group flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-3 text-left transition-colors hover:bg-accent-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
              i < visible.length - 1 && "border-b border-hairline",
            )}
          >
            <div className="flex min-w-0 items-center gap-4">
              {project.has_snapshot ? (
                <Archive className="h-5 w-5 shrink-0 text-accent/70 transition-colors group-hover:text-accent" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Folder className="h-5 w-5 shrink-0 text-muted transition-colors group-hover:text-ink" strokeWidth={2} aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="font-sans text-sm font-medium text-ink truncate">
                  {formatName(project.project_path)}
                </p>
                <p className="mt-1 max-w-[420px] truncate font-label text-xs text-muted">
                  {project.project_path}
                </p>
              </div>
            </div>
            <ChevronRight
              className={cn(
                "h-4 w-4 shrink-0 text-muted opacity-0",
                "-translate-x-2 transform transition-all duration-200",
                "group-hover:translate-x-0 group-hover:opacity-100",
              )}
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </section>
  );
}
