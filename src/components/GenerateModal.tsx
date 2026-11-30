import { useState, useEffect, useRef } from "react";
import { Folder, FileText } from "lucide-react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useWorkspaceStore } from "@/store/workspace-store";
import { CustomSelect } from "@/components/ui/custom-select";
import { Button } from "@/components/ui/button";

interface GenerateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectName: string;
}

export function GenerateModal({ open, onOpenChange, projectName }: GenerateModalProps) {
  const projectPath = useWorkspaceStore((s) => s.projectPath);
  const recentExportDirs = useWorkspaceStore((s) => s.recentExportDirs);
  const setGeneratedOutputDir = useWorkspaceStore((s) => s.setGeneratedOutputDir);
  const generate = useWorkspaceStore((s) => s.generate);
  const config = useWorkspaceStore((s) => s.config);

  const [fileName, setFileName] = useState(`${projectName}_Snapshot`);
  const [selectedDir, setSelectedDir] = useState<string>("");
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setFileName(`${projectName}_Snapshot`);
      if (recentExportDirs && recentExportDirs.length > 0) {
        setSelectedDir(recentExportDirs[0]);
      } else {
        setSelectedDir(projectPath || "");
      }
    }
    wasOpenRef.current = open;
  }, [open, projectName, projectPath, recentExportDirs]);

  const handlePickFolder = async () => {
    const selected = await openDialog({
      directory: true,
      multiple: false,
      title: "Select Output Folder for Snapshot",
      defaultPath: selectedDir || projectPath || undefined,
    });

    if (selected && typeof selected === "string") {
      setSelectedDir(selected);
    }
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedDir || !fileName.trim()) return;
    setGeneratedOutputDir(selectedDir);
    onOpenChange(false);
    await generate({ outputFileName: fileName });
  };

  const extension = config.output_format === "markdown" ? ".md" : `.${config.output_format}`;

  const dirs = Array.from(new Set([selectedDir, projectPath, ...(recentExportDirs || [])].filter(Boolean) as string[]));

  const dirOptions = dirs.map((dir) => ({
    value: dir,
    label: dir,
    icon: <Folder className="h-4 w-4 shrink-0 text-accent" />,
    description: dir === projectPath ? "Project root directory" : "Recently used location",
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]">
        <form onSubmit={handleGenerate}>
          <DialogHeader>
            <DialogTitle>Generate Snapshot</DialogTitle>
            <DialogDescription>
              Choose where to save your snapshot and name the file.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-ink">Output Location</label>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <CustomSelect
                    value={selectedDir}
                    onChange={(val) => setSelectedDir(val)}
                    options={dirOptions}
                    placeholder="Select output folder..."
                    leftIcon={<Folder className="h-4 w-4 shrink-0 text-accent" />}
                    highlightArrow={true}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handlePickFolder}
                  className="h-[42px] shrink-0 whitespace-nowrap rounded-xl px-4"
                  title="Browse for new folder"
                >
                  New...
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="snapshot-filename-input" className="text-xs font-medium text-ink">
                File Name
              </label>
              <div className="flex items-center rounded-xl border border-hairline bg-field transition-colors focus-within:border-accent">
                <FileText className="ml-3 h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
                <input
                  id="snapshot-filename-input"
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  className="flex-1 bg-transparent px-2 py-2.5 text-sm text-ink placeholder:text-faint outline-none"
                  placeholder={`${projectName}_Snapshot`}
                />
                <span className="select-none pr-3 font-mono text-xs font-medium text-muted">{extension}</span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="primary"
              disabled={!selectedDir || !fileName.trim()}
            >
              Export
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
