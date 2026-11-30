import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Settings, Plus, X, RotateCcw, Monitor, Moon, Sun } from "lucide-react";
import { DEFAULT_GLOBAL_EXCLUDES, useWorkspaceStore } from "@/store/workspace-store";
import { settingsService } from "@/services/settings";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTheme, type ThemePreference } from "@/theme/store";
import { cn } from "@/lib/utils";

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: typeof Monitor }[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "dark", label: "OLED Dark", icon: Moon },
  { value: "light", label: "Light", icon: Sun },
];

export function SettingsView() {
  const globalExcludes = useWorkspaceStore((s) => s.config.global_excludes);
  const setGlobalExcludes = useWorkspaceStore((s) => s.setGlobalExcludes);
  const hydrateFromSettings = useWorkspaceStore((s) => s.hydrateFromSettings);

  const preference = useTheme((s) => s.preference);
  const setPreference = useTheme((s) => s.setPreference);

  const [loading, setLoading] = useState(true);
  const [customExt, setCustomExt] = useState("");
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    settingsService
      .load()
      .then((s) => {
        hydrateFromSettings(s);
        if (s.global_excludes && s.global_excludes.length === 0) {
          setGlobalExcludes(DEFAULT_GLOBAL_EXCLUDES).catch(() => {});
        }
      })
      .catch((err) => {
        console.debug("[Snapshort:SettingsView] Using in-memory defaults:", err);
      })
      .finally(() => setLoading(false));
  }, [hydrateFromSettings, setGlobalExcludes]);

  const handleAddExclude = async () => {
    const cleaned = customExt.trim();
    if (!cleaned) return;
    if (globalExcludes.includes(cleaned)) {
      toast.error(`${cleaned} is already globally ignored.`);
      return;
    }
    try {
      await setGlobalExcludes([...globalExcludes, cleaned]);
      toast.success(`Added ${cleaned} to global ignores.`);
      setCustomExt("");
    } catch (e) {
      toast.error(String(e));
    }
  };

  const handleRemoveExclude = async (ext: string) => {
    try {
      await setGlobalExcludes(globalExcludes.filter((e) => e !== ext));
      toast.success(`Removed ${ext} from global ignores.`);
    } catch (e) {
      toast.error(String(e));
    }
  };

  const handleResetDefaults = async () => {
    try {
      await setGlobalExcludes(DEFAULT_GLOBAL_EXCLUDES);
      toast.success("Restored default ignore list.");
      setConfirmResetOpen(false);
    } catch (e) {
      toast.error(String(e));
    }
  };

  if (loading) {
    return <div className="text-sm text-faint">Loading settings...</div>;
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6 pb-8">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-muted">
          <Settings className="h-5 w-5 text-accent" aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-headline text-2xl font-bold tracking-tight text-ink">Settings</h1>
          <p className="mt-1 text-sm text-muted">Manage global configuration and appearance for Snapshort.</p>
        </div>
      </div>

      {/* ── Appearance ─────────────────────────────────────── */}
      <div className="rounded-xl border border-hairline bg-surface p-6 shadow-sm">
        <h2 className="text-base font-semibold text-ink">Appearance</h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          Choose between OLED True Black, Light mode, or follow your operating system.
        </p>
        <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Theme preference">
          {THEME_OPTIONS.map((opt) => {
            const active = preference === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPreference(opt.value)}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
                  active
                    ? "border-accent bg-accent-muted text-accent"
                    : "border-hairline bg-canvas text-muted hover:border-faint hover:text-ink",
                )}
              >
                <opt.icon className="h-4 w-4" aria-hidden="true" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Global Ignore Manager ─────────────────────────── */}
      <div className="rounded-xl border border-hairline bg-surface p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-ink">Global Ignore Manager</h2>
          <InfoTooltip icon="info" content="Extensions or folder names defined here are automatically skipped across all projects and snapshots in Snapshort." />
        </div>
        <div className="mt-1 mb-6 flex items-center justify-between gap-4">
          <p className="text-sm text-muted">
            File extensions or folder names listed here will be ignored by default across all projects.
          </p>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 rounded px-2 py-1"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restore Defaults
          </button>
        </div>

        <div className="mb-6 flex gap-3">
          <label htmlFor="global-exclude-input" className="sr-only">
            Extension or folder name to ignore
          </label>
          <input
            id="global-exclude-input"
            type="text"
            className="flex-1 rounded-lg border border-hairline bg-field px-4 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition-colors focus:border-accent"
            placeholder="e.g. .log, .tmp, node_modules"
            value={customExt}
            onChange={(e) => setCustomExt(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddExclude()}
          />
          <button
            type="button"
            onClick={handleAddExclude}
            disabled={!customExt.trim()}
            className="flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Ignore
          </button>
        </div>

        <div className="max-h-[300px] overflow-y-auto rounded-lg border border-hairline bg-canvas custom-scrollbar">
          {globalExcludes.length === 0 ? (
            <div className="p-8 text-center text-sm text-faint">No global ignores configured.</div>
          ) : (
            <div className="divide-y divide-hairline">
              {globalExcludes.map((ext) => (
                <div key={ext} className="flex items-center justify-between px-4 py-3 text-sm transition-colors hover:bg-elevated">
                  <span className="font-mono text-xs font-medium text-ink">{ext}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveExclude(ext)}
                    aria-label={`Remove ${ext} from global ignores`}
                    className="rounded-md p-1.5 text-faint transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50"
                    title={`Remove ${ext}`}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Restore Default Ignores?</DialogTitle>
            <DialogDescription>
              This will replace your current global ignore list with Snapshort&apos;s comprehensive defaults. Any custom entries you added will be removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => setConfirmResetOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleResetDefaults}>
              Restore Defaults
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
