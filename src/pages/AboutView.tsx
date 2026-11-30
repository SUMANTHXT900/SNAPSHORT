import { Info, Github, Sparkles, Target, Globe, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import packageJson from "../../package.json";
import { formatUpdaterError, useUpdaterStore } from "@/services/updater";

export function AboutView() {
  const checking = useUpdaterStore((s) => s.checking);
  const checkForUpdates = useUpdaterStore((s) => s.checkForUpdates);

  const handleCheckForUpdates = async () => {
    try {
      const outcome = await checkForUpdates({ manual: true });
      if (outcome === "up-to-date") {
        toast.success("You are running the latest version of Snapshort!");
      }
    } catch (error) {
      console.error("Update check failed:", error);
      toast.error(`Update check failed: ${formatUpdaterError(error)}`);
    }
  };

  return (
    <div className="flex flex-col max-w-4xl mx-auto w-full pb-8">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-muted">
          <Info className="h-5 w-5 text-accent" />
        </div>
        <div>
          <h1 className="font-headline text-2xl font-bold tracking-tight text-ink">About Snapshort</h1>
          <p className="text-sm text-muted mt-1">Version {packageJson.version}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* ── Why Snapshort & Core Use Case ───────────────── */}
        <div className="relative overflow-hidden rounded-xl border border-accent/30 bg-surface p-6 shadow-sm md:col-span-2">
          <div className="pointer-events-none absolute -mr-20 -mt-20 right-0 top-0 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />

          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Target className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold text-ink">Why Snapshort? The Core Use Case</h2>
          </div>

          <p className="mb-4 text-sm font-medium leading-relaxed text-ink">
            Let&apos;s be candid: Snapshort is not designed for every single AI coding workflow.
          </p>

          <div className="space-y-3.5 text-sm leading-relaxed text-muted">
            <p>
              If you are developing directly inside an IDE equipped with native AI agent plugins or command-line autonomous agents that already have live read/write access to your local filesystem, you simply do not need to manually generate snapshots of your codebase.
            </p>

            <div className="my-4 rounded-xl border border-hairline bg-elevated p-4">
              <p className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-accent">
                <Globe className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                When Snapshort Becomes Indispensable:
              </p>
              <p className="text-sm leading-relaxed text-ink">
                When you want to perform deep architectural audits, comprehensive code reviews, complex refactoring, or bug hunting using <strong className="font-semibold text-ink">Web-based LLM Chats</strong> (such as <strong className="font-medium text-accent">Claude.ai, ChatGPT Web, Gemini Web, DeepSeek, or Google AI Studio</strong>) and cloud sandboxes that <strong className="underline decoration-accent/50 underline-offset-4">do not have direct access to your local computer&apos;s filesystem</strong>.
              </p>
            </div>

            <p>
              Instead of tediously copy-pasting dozens of scattered files one-by-one or uploading messy ZIP archives that overwhelm AI tokenizers, Snapshort compiles your entire coding project into a single, structured, token-optimized context document (Markdown or XML) in milliseconds—ready to drop straight into any browser chat window!
            </p>
          </div>
        </div>

        {/* ── The Ultimate LLM Context Builder ────────────── */}
        <div className="flex flex-col justify-between rounded-xl border border-hairline bg-surface p-6 shadow-sm">
          <div>
            <h2 className="mb-2 text-lg font-semibold text-ink">The Ultimate Context Packager</h2>
            <p className="mb-4 text-sm leading-relaxed text-muted">
              Snapshort operates on a strict &ldquo;Zero Trimming / No Hard Limits&rdquo; philosophy.
              It intelligently bundles your codebase while filtering out node_modules, binaries, and temporary build debris, ensuring high-fidelity recall across frontier AI models.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="https://github.com/SUMANTHXT900/SNAPSHORT.git"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-elevated px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-faint hover:text-accent"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              GitHub Repository
            </a>
            <button
              type="button"
              onClick={handleCheckForUpdates}
              disabled={checking}
              className="inline-flex items-center gap-2 rounded-lg border border-accent/25 bg-accent-soft px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:border-accent/40 hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} aria-hidden="true" />
              {checking ? "Checking..." : "Check for Updates"}
            </button>
          </div>
        </div>

        {/* ── Core Architecture ───────────────────────────── */}
        <div className="rounded-xl border border-hairline bg-surface p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-ink">Core Architecture</h2>
          <ul className="space-y-4">
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">✓</div>
              <div>
                <p className="text-sm font-medium text-ink">Blazing Fast Rust &amp; Tauri Core</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">Powered by Tauri v2 and high-speed parallel file tree scanning via Rust Rayon.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">✓</div>
              <div>
                <p className="text-sm font-medium text-ink">Intelligent Noise Filtering</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">Automatically respects .gitignore and strips binary assets, logs, and build packages.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">✓</div>
              <div>
                <p className="text-sm font-medium text-ink">Automated Context Chunking</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">Automatically partitions oversized codebases into numbered multi-part files when exceeding platform limits.</p>
              </div>
            </li>
          </ul>
        </div>

        {/* ── Roadmap: Version 2.0 ────────────────────────── */}
        <div className="rounded-xl border border-hairline bg-surface p-6 shadow-sm md:col-span-2">
          <div className="mb-2 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-ink">Roadmap: Coming in Version 2.0</h2>
          </div>
          <p className="mb-4 text-sm leading-relaxed text-muted">
            We are continuing to expand Snapshort&apos;s capabilities. Here is what we are bringing in our upcoming v2 release:
          </p>
          <div className="rounded-xl border border-hairline bg-elevated p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">Changes Snapshot (Incremental Git Diffs)</span>
              <span className="rounded-full border border-accent/30 bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">In Development</span>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Generate targeted snapshots containing exclusively files that have changed since your last reference baseline or Git commit. This feature is currently under active development and has been intentionally disabled in v1 to ensure absolute precision and seamless incremental AI discussions in v2.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
