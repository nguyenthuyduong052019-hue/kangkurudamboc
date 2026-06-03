import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "@/components/site/Logo";
import { LayoutDashboard, Wallet, LineChart, Settings, LogOut, Building2 } from "lucide-react";
import { useUI, t, ui } from "@/lib/ui-store";
import { SettingsDialog } from "./SettingsDialog";
import { useMounted } from "@/hooks/use-mounted";

function SidebarInner({ onNavigate }: { onNavigate?: () => void }) {
  const { lang } = useUI();
  const loc = useLocation();
  const mounted = useMounted();
  const [hashTick, setHashTick] = useState(0);
  useEffect(() => {
    const fn = () => setHashTick((n) => n + 1);
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  const items = [
    { to: "/dashboard", hash: "overview",     label: t("overview", lang),     icon: LayoutDashboard },
    { to: "/dashboard", hash: "transactions", label: t("transactions", lang), icon: Wallet },
    { to: "/dashboard", hash: "departments",  label: "Departments",           icon: Building2 },
    { to: "/dashboard", hash: "investments",  label: t("investments", lang),  icon: LineChart },
  ];

  // Avoid hydration mismatch: until mounted, fall back to router hash (stable on server).
  const routerHash = (loc.hash || "").replace(/^#/, "");
  const clientHash = mounted && typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
  const currentHash = (mounted ? clientHash : routerHash) || "overview";
  void hashTick;

  return (
    <div className="flex h-full w-full flex-col p-4">
      <div className="px-2 py-2"><Logo /></div>
      <nav className="mt-6 flex flex-col gap-1">
        {items.map((it) => {
          const active = currentHash === it.hash;
          return (
            <Link
              key={it.hash}
              to={it.to}
              hash={it.hash}
              onClick={(e) => {
                if (loc.pathname === it.to) {
                  e.preventDefault();
                  window.location.hash = it.hash;
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
                onNavigate?.();
              }}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <it.icon className="h-4 w-4" />
              {it.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-1 border-t border-border/60 pt-4">
        <SettingsDialog>
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-muted-foreground hover:bg-accent hover:text-foreground">
            <Settings className="h-4 w-4" /> {t("settings", lang)}
          </button>
        </SettingsDialog>
        <Link to="/login" onClick={() => { ui.signOut(); onNavigate?.(); }} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">
          <LogOut className="h-4 w-4" /> {t("signOut", lang)}
        </Link>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 self-start overflow-y-auto border-r border-border/60 bg-card/40 lg:block">
      <SidebarInner />
    </aside>
  );
}

export { SidebarInner };
