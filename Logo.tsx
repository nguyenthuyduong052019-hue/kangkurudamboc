import { Link } from "@tanstack/react-router";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-semibold text-foreground">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-navy-gradient shadow-soft">
        <span className="absolute inset-1 rounded-lg bg-mint-gradient opacity-90" />
        <span className="relative text-[13px] font-bold text-navy-deep">f.</span>
      </span>
      <span className="tracking-tight">finly</span>
    </Link>
  );
}