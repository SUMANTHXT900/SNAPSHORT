import packageJson from "../../package.json";
import { Layers, LayoutDashboard, History, Settings, Info, Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/theme/store";

interface NavItem {
  label: string;
  icon: typeof LayoutDashboard;
  active?: boolean;
}

const navItems: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "History", icon: History },
  { label: "Settings", icon: Settings },
  { label: "About", icon: Info },
];

interface SidebarProps {
  className?: string;
  activeView?: "dashboard" | "history" | "settings" | "about";
  onNavigate?: (view: SidebarProps["activeView"]) => void;
}

export function Sidebar({ className, activeView = "dashboard", onNavigate }: SidebarProps) {
  const theme = useTheme((s) => s.theme);
  const toggleTheme = useTheme((s) => s.toggle);

  return (
    <nav
      aria-label="Primary"
      className={cn(
        "fixed left-0 top-0 z-sticky flex h-screen w-64 flex-col justify-between border-r border-hairline bg-sidebar p-8",
        className,
      )}
    >
      <div>
        {/* Brand header */}
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface">
            <Layers className="h-4 w-4 text-ink" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-headline text-xl font-semibold text-ink">Snapshort</h1>
            <p className="mt-1 font-label text-xs font-medium text-muted tracking-wider">V {packageJson.version}</p>
          </div>
        </div>

        {/* Navigation links */}
        <div className="flex flex-col gap-1">
          {navItems.map((item) => {
            const viewKey = item.label.toLowerCase() as SidebarProps["activeView"];
            const active = viewKey === activeView;
            return (
              <button
                key={item.label}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onNavigate?.(viewKey)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-left font-label text-xs font-medium tracking-wider transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
                  active
                    ? "bg-accent-muted text-accent"
                    : "text-muted hover:text-ink hover:bg-accent-muted",
                )}
              >
                <item.icon className="h-4 w-4" strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Theme Switcher */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        className="flex items-center justify-between rounded-lg border border-hairline bg-surface px-3 py-2 font-label text-xs font-medium text-muted transition-colors hover:text-ink hover:border-faint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
      >
        <span className="flex items-center gap-2.5">
          {theme === "dark" ? (
            <Moon className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          ) : (
            <Sun className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          )}
          {theme === "dark" ? "OLED Dark" : "Light Mode"}
        </span>
        <span className="text-[10px] text-faint">Toggle</span>
      </button>
    </nav>
  );
}
