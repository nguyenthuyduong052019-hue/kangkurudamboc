import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Settings as SettingsIcon, Sun, Moon, LogOut, RotateCcw } from "lucide-react";
import { useUI, ui, t } from "@/lib/ui-store";
import { finance } from "@/lib/finance-store";
import { useNavigate } from "@tanstack/react-router";

export function SettingsDialog({ children }: { children: React.ReactNode }) {
  const { lang, theme, user } = useUI();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const nav = useNavigate();

  useEffect(() => { setName(user?.name ?? ""); }, [user, open]);

  const saveAll = () => {
    if (name.trim()) ui.signIn(name.trim());
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><SettingsIcon className="h-4 w-4" /> {t("settingsTitle", lang)}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <section>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("profile", lang)}</p>
            {user ? (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("yourName", lang)}
                className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-sm outline-none focus:border-foreground/40"
              />
            ) : (
              <p className="text-xs text-muted-foreground">{t("notSignedIn", lang)}</p>
            )}
          </section>

          <section>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("appearance", lang)}</p>
            <p className="mb-1 text-[11px] text-muted-foreground">{t("theme", lang)}</p>
            <div className="flex rounded-lg border border-border/60 p-0.5">
              <button
                onClick={() => theme !== "light" && ui.toggleTheme()}
                className={`flex flex-1 items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs ${theme === "light" ? "bg-foreground text-background" : ""}`}
              ><Sun className="h-3 w-3" /> {t("light", lang)}</button>
              <button
                onClick={() => theme !== "dark" && ui.toggleTheme()}
                className={`flex flex-1 items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs ${theme === "dark" ? "bg-foreground text-background" : ""}`}
              ><Moon className="h-3 w-3" /> {t("dark", lang)}</button>
            </div>
          </section>

          <section>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("data", lang)}</p>
            <button
              onClick={() => { if (confirm(t("resetConfirm", lang))) finance.reset(); }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 px-3 py-1.5 text-xs hover:bg-accent"
            >
              <RotateCcw className="h-3 w-3" /> {t("resetData", lang)}
            </button>
          </section>

          {user && (
            <button
              onClick={() => { ui.signOut(); setOpen(false); nav({ to: "/login" }); }}
              className="inline-flex items-center gap-1.5 text-xs text-warning hover:underline"
            >
              <LogOut className="h-3 w-3" /> {t("signOut", lang)}
            </button>
          )}
        </div>

        <DialogFooter>
          <button onClick={() => setOpen(false)} className="rounded-lg border border-border/60 px-3 py-1.5 text-sm">{t("close", lang)}</button>
          <button onClick={saveAll} className="rounded-lg bg-navy-gradient px-3 py-1.5 text-sm font-semibold text-primary-foreground">{t("save", lang)}</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
