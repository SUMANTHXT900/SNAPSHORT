import { useState, useMemo, memo, useRef, useCallback, useDeferredValue } from "react";
import { ChevronRight, ChevronDown, Folder, File, FileCode2, FileCog, Globe } from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn, formatBytes } from "@/lib/utils";
import { useWorkspaceStore, buildFileTree, type TreeNode } from "@/store/workspace-store";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const colGrid = "grid w-full grid-cols-[minmax(260px,1fr)_130px_100px_80px] gap-4";

// ── Checkbox ────────────────────────────────────────────────

function Checkbox({
  state,
  label,
  onChange,
}: {
  state: "selected" | "partial" | "unselected";
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === "partial" ? "mixed" : state === "selected"}
      aria-label={label}
      onClick={(e) => { e.stopPropagation(); onChange(); }}
      className={cn(
        "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
        state === "selected" && "border-accent bg-accent",
        state === "partial" && "border-accent bg-accent/20",
        state === "unselected" && "border-hairline bg-field hover:border-faint",
      )}
    >
      {state === "selected" && (
        <svg className="h-3 w-3 text-accent-foreground" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M2.5 6L5 8.5L9.5 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {state === "partial" && (
        <div className="h-2 w-2 rounded-sm bg-accent" aria-hidden="true" />
      )}
    </button>
  );
}

// ── Flat Tree Structures ─────────────────────────────────────

type WorkspaceFile = ReturnType<typeof useWorkspaceStore.getState>["effectiveFiles"][number];

type FlatNode = 
  | { type: 'root'; name: string; state: "selected" | "partial" | "unselected" }
  | { type: 'dir'; node: TreeNode; depth: number; path: string; open: boolean }
  | { type: 'file'; file: WorkspaceFile; depth: number };

// ── Highlight match helper (Fuzzy) ──────────────────────────

function isFuzzyMatch(text: string, query: string): boolean {
  const t = text.toLowerCase();
  const q = query.toLowerCase();
  let i = 0, j = 0;
  while (i < t.length && j < q.length) {
    if (t[i] === q[j]) j++;
    i++;
  }
  return j === q.length;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  
  const textLower = text.toLowerCase();
  const queryLower = query.toLowerCase();
  const matches = new Set<number>();
  
  // Prefer exact match first
  const exactIdx = textLower.indexOf(queryLower);
  if (exactIdx !== -1) {
    for (let k = 0; k < query.length; k++) matches.add(exactIdx + k);
  } else {
    // Fallback to fuzzy highlight
    let i = 0;
    let j = 0;
    while (i < textLower.length && j < queryLower.length) {
      if (textLower[i] === queryLower[j]) {
        matches.add(i);
        j++;
      }
      i++;
    }
    // If it didn't fully match, don't highlight anything
    if (j !== queryLower.length) return <>{text}</>;
  }

  const result: React.ReactNode[] = [];
  let currentGroup = "";
  let isHighlighting = false;

  for (let k = 0; k < text.length; k++) {
    if (matches.has(k)) {
      if (!isHighlighting) {
        if (currentGroup) result.push(currentGroup);
        currentGroup = "";
        isHighlighting = true;
      }
      currentGroup += text[k];
    } else {
      if (isHighlighting) {
        result.push(<mark key={k} className="rounded-sm bg-accent px-[1px] font-semibold text-accent-foreground">{currentGroup}</mark>);
        currentGroup = "";
        isHighlighting = false;
      }
      currentGroup += text[k];
    }
  }
  
  if (currentGroup) {
    if (isHighlighting) {
      result.push(<mark key="end" className="rounded-sm bg-accent px-[1px] font-semibold text-accent-foreground">{currentGroup}</mark>);
    } else {
      result.push(currentGroup);
    }
  }

  return <>{result}</>;
}

// ── Row Renderers ────────────────────────────────────────────

interface GlobalExcludeLookup {
  exact: Set<string>;
  suffixes: string[];
}

function isMatchedByGlobalExclude(name: string, lookup: GlobalExcludeLookup): boolean {
  if (lookup.exact.has(name)) return true;
  for (const suf of lookup.suffixes) {
    if (name.endsWith(suf)) return true;
  }
  return false;
}

const FileRow = memo(function FileRow({
  file,
  depth,
  style,
  searchQuery,
  onToggleRequest,
  excludeLookup,
}: {
  file: WorkspaceFile;
  depth: number;
  style?: React.CSSProperties;
  searchQuery?: string;
  onToggleRequest: (f: WorkspaceFile) => void;
  excludeLookup: GlobalExcludeLookup;
}) {
  const isIncluded = file.effectiveIncluded;
  const isIgnored = file.ignored;
  const checkboxState: "selected" | "unselected" = isIncluded ? "selected" : "unselected";

  const isGlobalIgnored = isIgnored && isMatchedByGlobalExclude(file.name, excludeLookup);

  const FileIcon = file.language === "TypeScript" || file.language === "TSX" ? FileCode2 :
                   file.language === "MD" || file.language === "Markdown" ? FileCog : File;

  const iconColor = file.language === "TypeScript" || file.language === "TSX" ? "text-sky-600 dark:text-cyan-300" :
                    file.language === "CSS" || file.language === "SCSS" ? "text-blue-600 dark:text-blue-400" :
                    file.is_binary ? "text-amber-600 dark:text-yellow-400" : "text-faint";

  return (
    <div
      className={cn(colGrid, "group cursor-pointer items-center rounded py-1.5 pr-4 transition-colors hover:bg-accent-muted", isIgnored && "opacity-60")}
      style={{ ...style, paddingLeft: `${depth * 24 + 28}px` }}
      onClick={() => onToggleRequest(file)}
    >
      <div className="flex items-center gap-2 truncate">
        <Checkbox
          state={checkboxState}
          label={`Toggle ${file.path}`}
          onChange={() => onToggleRequest(file)}
        />
        <span className="w-4" />
        <FileIcon className={cn("h-4 w-4 shrink-0", iconColor)} strokeWidth={1.75} aria-hidden="true" />
        <span className={cn("truncate font-mono text-sm", isIgnored ? "text-muted line-through" : "text-ink")}>
          <HighlightMatch text={file.name} query={searchQuery ?? ""} />
        </span>
      </div>
      <div className="flex items-center gap-1.5 text-xs">
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            isIncluded ? "bg-emerald-500 dark:bg-emerald-400" : isIgnored ? "bg-blue-500 dark:bg-blue-400" : "bg-faint",
          )}
          aria-hidden="true"
        />
        <span
          className={cn(
            "flex items-center gap-1 truncate",
            isIncluded ? "text-emerald-600 dark:text-emerald-400" : isIgnored ? "text-blue-600 dark:text-blue-400" : "text-muted",
          )}
        >
          {isIncluded ? "Included" : isIgnored ? (
            isGlobalIgnored ? (
              <>
                <Globe className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                <span title="Excluded by Global Ignore">Globally Ignored</span>
              </>
            ) : (
              <>
                <FileCog className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                <span title="Excluded as Structural Noise">Auto-Excluded</span>
              </>
            )
          ) : file.is_binary ? "Binary" : "Excluded"}
        </span>
      </div>
      <span className="truncate text-xs text-muted">{file.language}</span>
      <span className="text-right font-mono text-xs text-muted tabular-nums">
        {formatBytes(file.size_bytes)}
      </span>
    </div>
  );
});

const DirRow = memo(function DirRow({ node, depth, open, onToggleOpen, style, searchQuery }: { node: TreeNode; depth: number; open: boolean; onToggleOpen: () => void; style?: React.CSSProperties; searchQuery?: string }) {
  const toggleFolder = useWorkspaceStore((s) => s.toggleFolder);
  const hasContent = node.children.length > 0 || node.files.length > 0;

  return (
    <div
      className={cn(colGrid, "group cursor-pointer items-center rounded py-1.5 pr-4 transition-colors hover:bg-accent-muted")}
      style={{ ...style, paddingLeft: `${depth * 24 + 28}px` }}
      onClick={() => { if (hasContent) onToggleOpen(); }}
    >
      <div className="flex items-center gap-2 truncate">
        <Checkbox
          state={node.state}
          label={`Toggle folder ${node.path}`}
          onChange={() => toggleFolder(node.path)}
        />
        {hasContent ? (
          <div className="shrink-0 transition-transform duration-150" style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)" }}>
            <ChevronRight className="h-4 w-4 text-faint" aria-hidden="true" />
          </div>
        ) : (
          <span className="w-4" />
        )}
        <Folder className="h-4 w-4 shrink-0 text-amber-500 dark:text-yellow-400" strokeWidth={1.75} aria-hidden="true" />
        <span className="truncate font-mono text-sm font-medium text-ink">
          <HighlightMatch text={node.name} query={searchQuery ?? ""} />
        </span>
      </div>
      <div className="flex items-center gap-1.5 text-xs">
        {node.state === "selected" && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" aria-hidden="true" />}
        {node.state === "partial" && <span className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-yellow-400" aria-hidden="true" />}
        {node.state === "unselected" && <span className="h-1.5 w-1.5 rounded-full bg-faint" aria-hidden="true" />}
        <span className={node.state === "selected" ? "text-emerald-600 dark:text-emerald-400" : node.state === "partial" ? "text-amber-600 dark:text-yellow-400" : "text-muted"}>
          {node.state === "selected" ? "Selected" : node.state === "partial" ? "Partial" : "Unselected"}
        </span>
      </div>
      <span className="text-xs text-muted">Folder</span>
      <span className="text-right text-xs text-faint">—</span>
    </div>
  );
});

const RootRow = memo(function RootRow({ name, state, onToggle, style }: { name: string; state: "selected" | "partial" | "unselected"; onToggle: () => void; style?: React.CSSProperties }) {
  return (
    <div
      className={cn(colGrid, "group cursor-pointer items-center rounded py-1.5 pl-4 pr-4 transition-colors hover:bg-accent-muted")}
      style={style}
      onClick={onToggle}
    >
      <div className="flex items-center gap-2 truncate">
        <Checkbox state={state} label={`Toggle all files in ${name}`} onChange={onToggle} />
        <ChevronDown className="h-4 w-4 text-faint" aria-hidden="true" />
        <Folder className="h-4 w-4 shrink-0 text-amber-500 dark:text-yellow-400" strokeWidth={1.75} aria-hidden="true" />
        <span className="truncate font-mono text-sm font-medium text-ink">{name}</span>
      </div>
      <div className="flex items-center gap-1.5 text-xs">
        {state === "selected" && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" aria-hidden="true" />}
        {state === "partial" && <span className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-yellow-400" aria-hidden="true" />}
        {state === "unselected" && <span className="h-1.5 w-1.5 rounded-full bg-faint" aria-hidden="true" />}
        <span className={state === "selected" ? "text-emerald-600 dark:text-emerald-400" : state === "partial" ? "text-amber-600 dark:text-yellow-400" : "text-muted"}>
          {state === "selected" ? "Selected" : state === "partial" ? "Partial" : "Unselected"}
        </span>
      </div>
      <span className="text-xs text-muted">Folder</span>
      <span className="text-right text-xs text-faint">—</span>
    </div>
  );
});

export function FileTree({ rootName }: { rootName: string }) {
  const effectiveFiles = useWorkspaceStore((s) => s.effectiveFiles);
  const toggleFolder = useWorkspaceStore((s) => s.toggleFolder);
  const toggleFile = useWorkspaceStore((s) => s.toggleFile);
  const searchQuery = useWorkspaceStore((s) => s.searchQuery);
  const deferredQuery = useDeferredValue(searchQuery);
  const globalExcludes = useWorkspaceStore((s) => s.config.global_excludes);

  const excludeLookup = useMemo<GlobalExcludeLookup>(() => {
    const exact = new Set<string>();
    const suffixes: string[] = [];
    for (const item of globalExcludes || []) {
      exact.add(item);
      if (item.startsWith(".")) suffixes.push(item);
    }
    return { exact, suffixes };
  }, [globalExcludes]);

  const [forceIncludeFile, setForceIncludeFile] = useState<WorkspaceFile | null>(null);

  const handleToggleRequest = useCallback((file: WorkspaceFile) => {
    if ((file.ignored || file.is_binary) && !file.effectiveIncluded) {
      setForceIncludeFile(file);
    } else {
      toggleFile(file.path);
    }
  }, [toggleFile]);

  const trimmedQuery = deferredQuery.trim();

  // When searching, filter files using a combination of exact substring and fuzzy matching
  const filteredFiles = useMemo(() => {
    if (!trimmedQuery) return effectiveFiles;
    const q = trimmedQuery.toLowerCase();

    return effectiveFiles
      .map((f) => {
        const nameLower = f.name.toLowerCase();
        const pathLower = f.path.toLowerCase();
        let score = 0;

        if (nameLower.includes(q)) score += 100;
        else if (pathLower.includes(q)) score += 50;
        else if (isFuzzyMatch(nameLower, q)) score += 10;
        else if (isFuzzyMatch(pathLower, q)) score += 5;

        return { file: f, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.file);
  }, [effectiveFiles, trimmedQuery]);

  const tree = useMemo(() => buildFileTree(filteredFiles), [filteredFiles]);

  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});

  const toggleOpen = useCallback((path: string, defaultOpen: boolean) => {
    setExpandedFolders(prev => {
      const current = prev[path] ?? defaultOpen;
      return { ...prev, [path]: !current };
    });
  }, []);

  const flatNodes = useMemo(() => {
    const result: FlatNode[] = [];
    result.push({ type: "root", name: rootName, state: tree.state });

    const traverse = (node: TreeNode, depth: number, prefix: string, forceOpen: boolean) => {
      for (const child of node.children) {
        const path = prefix ? `${prefix}/${child.name}` : child.name;
        const defaultOpen = depth < 1;
        const isOpen = forceOpen || (expandedFolders[path] ?? defaultOpen);

        result.push({ type: "dir", node: child, depth, path, open: isOpen });

        if (isOpen) {
          traverse(child, depth + 1, path, forceOpen);
        }
      }
      for (const file of node.files) {
        result.push({ type: "file", file, depth });
      }
    };

    traverse(tree, 0, "", !!trimmedQuery);
    return result;
  }, [tree, expandedFolders, rootName, trimmedQuery]);

  const parentRef = useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: flatNodes.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 32,
    overscan: 20,
  });

  return (
    <>
      <div className="flex shrink-0 items-center border-b border-hairline bg-surface px-6 py-2 text-xs font-semibold uppercase tracking-wider text-muted">
        <div className={colGrid}>
          <span>
            Name
            {trimmedQuery && (
              <span className="ml-2 font-normal normal-case text-accent">
                — {filteredFiles.length} result{filteredFiles.length !== 1 ? "s" : ""}
              </span>
            )}
          </span>
          <span>Status</span>
          <span>Type</span>
          <span className="text-right">Size</span>
        </div>
      </div>

      {filteredFiles.length === 0 && trimmedQuery ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-muted">
          <span>No files match &ldquo;{trimmedQuery}&rdquo;</span>
        </div>
      ) : (
        <div ref={parentRef} className="relative flex-1 overflow-y-auto px-2 py-2 custom-scrollbar">
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualItem) => {
              const item = flatNodes[virtualItem.index];
              const style = {
                position: "absolute" as const,
                top: 0,
                left: 0,
                width: "100%",
                height: `${virtualItem.size}px`,
                transform: `translateY(${virtualItem.start}px)`,
              };

              if (item.type === "root") {
                return <RootRow key={virtualItem.key} name={item.name} state={item.state} onToggle={() => toggleFolder("")} style={style} />;
              } else if (item.type === "dir") {
                return <DirRow key={virtualItem.key} node={item.node} depth={item.depth} open={item.open} onToggleOpen={() => toggleOpen(item.path, item.depth < 1)} style={style} searchQuery={trimmedQuery} />;
              } else {
                return <FileRow key={virtualItem.key} file={item.file} depth={item.depth} style={style} searchQuery={trimmedQuery} onToggleRequest={handleToggleRequest} excludeLookup={excludeLookup} />;
              }
            })}
          </div>
        </div>
      )}

      <Dialog open={!!forceIncludeFile} onOpenChange={(open) => !open && setForceIncludeFile(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Force Include File?</DialogTitle>
            <DialogDescription className="mt-2 text-muted">
              <span className="font-mono text-sm text-ink">{forceIncludeFile?.name}</span> is excluded by default (e.g. it is a lockfile, binary, or ignored file).
              Including it will consume extra tokens and may generate massive, useless context noise for LLMs.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setForceIncludeFile(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                if (forceIncludeFile) {
                  toggleFile(forceIncludeFile.path);
                  setForceIncludeFile(null);
                }
              }}
            >
              Force Include
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
