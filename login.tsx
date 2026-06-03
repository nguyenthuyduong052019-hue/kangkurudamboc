import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Logo } from "@/components/site/Logo";
import { ui, useUI, t } from "@/lib/ui-store";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — finly" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { lang } = useUI();
  const [mode, setMode] = useState<"intro" | "form">("intro");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !password) return;
    ui.signIn(name);
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-hero px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-border/60 bg-card p-8 shadow-card">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="inline-flex items-center gap-1 rounded-full bg-mint/10 px-2 py-1 text-[10px] font-semibold text-mint">
            <Sparkles className="h-3 w-3" /> Demo
          </span>
        </div>

        {mode === "intro" ? (
          <>
            <h1 className="mt-6 text-2xl font-bold tracking-tight">{t("welcomeBack", lang)} 👋</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {lang === "vi"
                ? "Đăng nhập để xem dashboard tài chính doanh nghiệp của bạn."
                : "Sign in to access your business finance dashboard."}
            </p>
            <button
              onClick={() => setMode("form")}
              className="mt-6 w-full rounded-xl bg-navy-gradient py-2.5 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-90"
            >
              {t("signIn", lang)}
            </button>
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              {lang === "vi" ? "Phiên bản demo — dữ liệu lưu trong trình duyệt." : "Demo build — data stored in your browser."}
            </p>
          </>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <h1 className="text-2xl font-bold tracking-tight">{t("welcomeBack", lang)} 👋</h1>
            <label className="block">
              <span className="text-xs font-medium text-muted-foreground">User</span>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === "vi" ? "Tên của bạn" : "Your name"}
                className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm outline-none focus:border-foreground/40"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-muted-foreground">Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm outline-none focus:border-foreground/40"
              />
            </label>
            <button
              type="submit"
              disabled={!name.trim() || !password}
              className="w-full rounded-xl bg-navy-gradient py-2.5 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-90 disabled:opacity-50"
            >
              {lang === "vi" ? "Đăng nhập" : "Sign in"}
            </button>
            <p className="text-center text-[11px] text-muted-foreground">
              {lang === "vi" ? "Không cần email — demo lưu cục bộ." : "No email needed — local demo only."}
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
