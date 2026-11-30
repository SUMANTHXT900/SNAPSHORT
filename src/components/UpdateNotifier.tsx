import { useEffect } from "react";
import { Sparkles, Download, RefreshCw, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";
import { useUpdaterStore } from "@/services/updater";

export function UpdateNotifier() {
  const update = useUpdaterStore((s) => s.update);
  const isOpen = useUpdaterStore((s) => s.isOpen);
  const status = useUpdaterStore((s) => s.status);
  const progress = useUpdaterStore((s) => s.progress);
  const downloadedBytes = useUpdaterStore((s) => s.downloadedBytes);
  const totalBytes = useUpdaterStore((s) => s.totalBytes);
  const errorMessage = useUpdaterStore((s) => s.errorMessage);
  const checkForUpdates = useUpdaterStore((s) => s.checkForUpdates);
  const installAndRestart = useUpdaterStore((s) => s.installAndRestart);
  const dismiss = useUpdaterStore((s) => s.dismiss);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      checkForUpdates({ manual: false }).catch((err) => {
        console.debug("Auto-update check skipped:", err);
      });
    }, 3000);

    return () => clearTimeout(timer);
  }, [checkForUpdates]);

  const isBusy = status === "downloading" || status === "installing";

  const handleInstallAndRestart = async () => {
    try {
      const res = await installAndRestart();
      if (res?.relaunched) {
        toast.success("Update installed! Restarting Snapshort...");
      } else {
        toast.info("Update downloaded. Please restart Snapshort if it does not relaunch automatically.");
      }
    } catch {
      toast.error("Could not complete update. Please try again.");
    }
  };

  if (!update) return null;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isBusy) dismiss();
      }}
    >
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle>New Update Available</DialogTitle>
              <DialogDescription className="mt-0.5 font-semibold text-accent">
                v{update.currentVersion} → v{update.version}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="my-2 max-h-40 overflow-y-auto rounded-xl border border-hairline bg-elevated p-4 custom-scrollbar">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
            Release Notes
          </p>
          <p className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink">
            {update.body || "A new, optimized version of Snapshort is ready with performance enhancements and fixes."}
          </p>
        </div>

        {isBusy ? (
          <div className="mt-2 space-y-2">
            <div className="flex justify-between text-xs font-medium text-muted">
              <span className="flex items-center gap-1.5 text-accent">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                {status === "installing"
                  ? "Launching installer..."
                  : totalBytes > 0
                    ? `Downloading (${formatBytes(downloadedBytes)} / ${formatBytes(totalBytes)})`
                    : `Downloading (${formatBytes(downloadedBytes)})`}
              </span>
              <span className="tabular-nums">
                {status === "installing" || totalBytes > 0 ? `${progress}%` : ""}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-field">
              <div
                className="h-full bg-accent transition-all duration-300 ease-out"
                style={{
                  width: `${status === "installing" ? 100 : totalBytes > 0 ? progress : 100}%`,
                  opacity: totalBytes === 0 && status === "downloading" ? 0.65 : 1,
                }}
              />
            </div>
          </div>
        ) : status === "error" && errorMessage ? (
          <div className="mt-2 flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-3 text-xs text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <DialogFooter className="mt-4">
          {!isBusy && (
            <Button type="button" variant="ghost" onClick={dismiss}>
              Skip for Now
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            onClick={handleInstallAndRestart}
            disabled={isBusy}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {status === "installing"
              ? "Installing..."
              : status === "downloading"
                ? "Downloading..."
                : status === "error"
                  ? "Retry Update"
                  : "Install & Restart"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
