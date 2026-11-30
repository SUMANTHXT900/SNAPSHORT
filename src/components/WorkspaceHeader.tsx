import { Folder, FileText, Hash, Database } from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";
import { WorkspaceNavigation } from "@/components/WorkspaceNavigation";
import { useWorkspaceStore } from "@/store/workspace-store";
import { SkeletonStats } from "@/components/SkeletonUI";

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function pct(part: number, total: number): string {
  if (total === 0) return "—";
  return `${((part / total) * 100).toFixed(2)}% of total`;
}

interface WorkspaceHeaderProps {
  onBack: () => void;
  projectName: string;
  projectPath: string;
  loading?: boolean;
}

export function WorkspaceHeader({ onBack, projectName, projectPath, loading }: WorkspaceHeaderProps) {
  const statistics = useWorkspaceStore((s) => s.statistics);
  const scannedFiles = useWorkspaceStore((s) => s.scannedFiles);

  const total = scannedFiles.length;
  const selected = statistics.selected_files;
  const ignored = statistics.ignored_files;
  const tokens = statistics.estimated_tokens;
  const sizeBytes = statistics.total_size_bytes;
  const tokensPerFile = selected > 0 ? `~ ${formatTokens(Math.round(tokens / selected))} per file` : "—";

  const statItems = [
    {
      label: "Selected Files",
      value: selected.toLocaleString(),
      sub: pct(selected, total),
      icon: Folder,
      color: "text-emerald-600 dark:text-emerald-400",
      dot: "bg-emerald-500 dark:bg-emerald-400",
    },
    {
      label: "Ignored Files",
      value: ignored.toLocaleString(),
      sub: pct(ignored, total),
      icon: FileText,
      color: "text-blue-600 dark:text-blue-400",
      dot: "bg-blue-500 dark:bg-blue-400",
    },
    {
      label: "Estimated Tokens",
      value: formatTokens(tokens),
      sub: tokensPerFile,
      icon: Hash,
      color: "text-violet-600 dark:text-violet-400",
      dot: "bg-violet-500 dark:bg-violet-400",
    },
    {
      label: "Output Size",
      value: formatBytes(sizeBytes),
      sub: "Snapshot",
      icon: Database,
      color: "text-amber-600 dark:text-yellow-400",
      dot: "bg-amber-500 dark:bg-yellow-400",
    },
  ];

  return (
    <header className="flex h-20 shrink-0 items-center justify-between gap-4 border-b border-hairline bg-canvas px-6">
      <WorkspaceNavigation
        projectName={projectName}
        projectPath={projectPath}
        onBack={onBack}
      />

      <div className="flex min-w-0 flex-1 items-center justify-end gap-5 lg:justify-center lg:gap-9">
        {loading
          ? <SkeletonStats />
          : statItems.map((stat, i) => (
              <div
                key={stat.label}
                className={cn("flex shrink-0 items-start gap-3", i > 0 && "border-l border-hairline pl-5 lg:pl-9")}
              >
                <div className={cn("mt-0.5", stat.color)}>
                  <stat.icon className="h-4 w-4 lg:h-5 lg:w-5" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="flex flex-col">
                  <span className="mb-1 font-label text-[10px] font-semibold uppercase tracking-wider text-muted lg:text-[11px]">
                    {stat.label}
                  </span>
                  <span className="tabular-nums text-lg font-semibold leading-none text-ink lg:text-xl">
                    {stat.value}
                  </span>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span className={cn("h-1.5 w-1.5 rounded-full lg:h-2 lg:w-2", stat.dot)} aria-hidden="true" />
                    <span className="whitespace-nowrap text-[11px] text-faint lg:text-xs">{stat.sub}</span>
                  </div>
                </div>
              </div>
            ))}
      </div>
    </header>
  );
}
