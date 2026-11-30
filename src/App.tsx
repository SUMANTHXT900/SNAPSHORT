import { lazy, Suspense, useState } from "react";
import { AppLayout } from "./layouts/AppLayout";
import { Dashboard } from "./pages/Dashboard";
import { Splash } from "./pages/Splash";
import { UpdateNotifier } from "./components/UpdateNotifier";
import { Toaster } from "sonner";
import { useTheme } from "./theme/store";

const Workspace = lazy(() =>
  import("./pages/Workspace").then((m) => ({ default: m.Workspace })),
);

type View = "splash" | "dashboard" | "workspace";

export default function App() {
  const [view, setView] = useState<View>("splash");
  const [workspacePath, setWorkspacePath] = useState<string | null>(null);
  const theme = useTheme((s) => s.theme);

  return (
    <AppLayout>
      <Toaster theme={theme} position="bottom-right" />
      <UpdateNotifier />
      {view === "splash" && <Splash onDone={() => setView("dashboard")} />}
      {view === "dashboard" && (
        <Dashboard
          onStart={(path) => {
            setWorkspacePath(path);
            setView("workspace");
          }}
        />
      )}
      {view === "workspace" && (
        <Suspense fallback={null}>
          <Workspace
            projectPath={workspacePath ?? ""}
            onBack={() => {
              setView("dashboard");
              setWorkspacePath(null);
            }}
          />
        </Suspense>
      )}
    </AppLayout>
  );
}
