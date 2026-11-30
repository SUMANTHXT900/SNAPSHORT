import { create } from "zustand";
import type { Update } from "@tauri-apps/plugin-updater";
import { isTauri } from "@/lib/tauri";

export type UpdaterStatus = "idle" | "downloading" | "installing" | "error";
export type UpdateCheckOutcome = "available" | "up-to-date" | "unavailable" | "busy";

interface UpdaterState {
  update: Update | null;
  isOpen: boolean;
  checking: boolean;
  status: UpdaterStatus;
  downloadedBytes: number;
  totalBytes: number;
  progress: number;
  errorMessage: string | null;
  dismissedVersion: string | null;

  checkForUpdates: (options?: { manual?: boolean }) => Promise<UpdateCheckOutcome>;
  installAndRestart: () => Promise<{ relaunched: boolean } | undefined>;
  dismiss: () => void;
  openModal: () => void;
}

let inFlightCheck: Promise<Update | null> | null = null;

export function formatUpdaterError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown error");
  if (raw.includes("did not respond with a successful status code") || raw.includes("404")) {
    return "Release endpoint unreachable (no published release yet or network offline).";
  }
  if (raw.toLowerCase().includes("signature")) {
    return "Update signature verification failed. Please download manually from GitHub Releases.";
  }
  return raw;
}

export const useUpdaterStore = create<UpdaterState>((set, get) => ({
  update: null,
  isOpen: false,
  checking: false,
  status: "idle",
  downloadedBytes: 0,
  totalBytes: 0,
  progress: 0,
  errorMessage: null,
  dismissedVersion: null,

  checkForUpdates: async (options) => {
    const manual = options?.manual ?? false;

    if (!isTauri()) {
      if (manual) {
        throw new Error("Update checks are only available inside the Snapshort desktop app.");
      }
      return "unavailable";
    }

    const { status, update: currentUpdate } = get();
    if (status === "downloading" || status === "installing") {
      if (manual) set({ isOpen: true });
      return "busy";
    }

    set({ checking: true });

    try {
      if (!inFlightCheck) {
        inFlightCheck = (async () => {
          const { check } = await import("@tauri-apps/plugin-updater");
          return check({ timeout: 15_000 });
        })().finally(() => {
          inFlightCheck = null;
        });
      }

      const found = await inFlightCheck;

      if (!found) {
        if (currentUpdate) {
          await currentUpdate.close().catch(() => {});
        }
        set({
          update: null,
          isOpen: false,
          checking: false,
          status: "idle",
          progress: 0,
          downloadedBytes: 0,
          totalBytes: 0,
          errorMessage: null,
        });
        return "up-to-date";
      }

      if (currentUpdate && currentUpdate.rid !== found.rid) {
        await currentUpdate.close().catch(() => {});
      }

      const shouldAutoOpen = manual || get().dismissedVersion !== found.version;
      set({
        update: found,
        isOpen: shouldAutoOpen,
        checking: false,
        status: "idle",
        progress: 0,
        downloadedBytes: 0,
        totalBytes: 0,
        errorMessage: null,
      });
      return "available";
    } catch (err) {
      set({ checking: false });
      throw err;
    }
  },

  installAndRestart: async () => {
    const { update, status } = get();
    if (!update || status === "downloading" || status === "installing") return;

    set({
      status: "downloading",
      progress: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      errorMessage: null,
    });

    try {
      let downloaded = 0;
      let total = 0;

      await update.downloadAndInstall((event) => {
        switch (event.event) {
          case "Started":
            total = event.data.contentLength ?? 0;
            set({ totalBytes: total, downloadedBytes: 0, progress: 0 });
            break;
          case "Progress": {
            downloaded += event.data.chunkLength ?? 0;
            const pct = total > 0 ? Math.min(Math.round((downloaded / total) * 100), 99) : 0;
            set({ downloadedBytes: downloaded, progress: pct });
            break;
          }
          case "Finished":
            set({ status: "installing", progress: 100 });
            break;
        }
      });

      // On Windows MSI, downloadAndInstall normally spawns msiexec and exits the app.
      // On macOS/Linux (or if still running), explicitly relaunch.
      try {
        const { relaunch } = await import("@tauri-apps/plugin-process");
        await relaunch();
        return { relaunched: true };
      } catch {
        return { relaunched: false };
      }
    } catch (err) {
      set({
        status: "error",
        errorMessage: formatUpdaterError(err),
      });
      throw err;
    }
  },

  dismiss: () => {
    const { status, update } = get();
    if (status === "downloading" || status === "installing") return;
    set({
      isOpen: false,
      status: "idle",
      errorMessage: null,
      dismissedVersion: update?.version ?? get().dismissedVersion,
    });
  },

  openModal: () => {
    const { update } = get();
    if (!update) return;
    set({ isOpen: true });
  },
}));
