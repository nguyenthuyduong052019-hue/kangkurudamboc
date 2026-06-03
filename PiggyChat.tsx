import { useEffect, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import { useFinance, fmtVND, monthlyBuckets, portfolioValue } from "@/lib/finance-store";
import { useUI } from "@/lib/ui-store";

type Msg = { role: "user" | "piggy"; text: string };

function piggyReply(q: string, ctx: { cash: number; net: number; income: number; expense: number; portfolio: number; goals: number }, lang: "en" | "vi") {
  const t = q.toLowerCase();
  const vi = lang === "vi";
  const runway = ctx.expense > 0 ? (ctx.cash / ctx.expense).toFixed(1) : "∞";
  const margin = ctx.income > 0 ? Math.round((ctx.net / ctx.income) * 100) : 0;
  const burn = ctx.expense;

  if (/cash|tiền mặt|số dư|balance|quỹ/.test(t))
    return vi
      ? `Quỹ tiền mặt doanh nghiệp hiện tại: ${fmtVND(ctx.cash)}. Với mức chi ${fmtVND(burn)}/tháng, runway ước tính ~${runway} tháng.`
      : `Current company cash reserve: ${fmtVND(ctx.cash)}. At ${fmtVND(burn)}/month burn, estimated runway is ~${runway} months.`;
  if (/runway|burn|đốt|trụ được|cầm cự/.test(t))
    return vi
      ? `Burn rate tháng này: ${fmtVND(burn)}. Runway hiện tại ~${runway} tháng. Khuyến nghị giữ tối thiểu 6 tháng dự phòng.`
      : `Monthly burn rate: ${fmtVND(burn)}. Current runway ~${runway} months. Recommend keeping at least 6 months of reserves.`;
  if (/expense|chi phí|cost|opex/.test(t))
    return vi
      ? `Chi phí vận hành tháng này: ${fmtVND(burn)}. Bạn có muốn mình phân tích theo nhóm (nhân sự, marketing, vận hành) để tìm điểm tối ưu không?`
      : `Operating expenses this month: ${fmtVND(burn)}. Want me to break it down by category (payroll, marketing, ops) to find optimization opportunities?`;
  if (/revenue|doanh thu|income|thu/.test(t))
    return vi
      ? `Doanh thu tháng: ${fmtVND(ctx.income)} · Lợi nhuận ròng: ${fmtVND(ctx.net)} · Biên lợi nhuận: ${margin}%.`
      : `Monthly revenue: ${fmtVND(ctx.income)} · Net profit: ${fmtVND(ctx.net)} · Margin: ${margin}%.`;
  if (/margin|profit|lợi nhuận|biên/.test(t))
    return vi
      ? `Biên lợi nhuận ròng hiện tại: ${margin}%. ${margin < 10 ? "Khá mỏng — cân nhắc tăng giá hoặc cắt chi phí cố định." : margin < 20 ? "Ổn định, có thể tái đầu tư mở rộng." : "Rất tốt — phù hợp để mở rộng quy mô."}`
      : `Current net margin: ${margin}%. ${margin < 10 ? "Thin — consider price increases or fixed cost cuts." : margin < 20 ? "Healthy, room to reinvest." : "Excellent — ready to scale."}`;
  if (/target|mục tiêu|kpi|goal/.test(t))
    return vi
      ? `Tiến độ mục tiêu doanh thu: ${fmtVND(ctx.goals)} đã đạt. Mình có thể giúp dự báo khi nào hoàn thành dựa trên tốc độ hiện tại.`
      : `Revenue target progress: ${fmtVND(ctx.goals)} achieved. I can forecast completion date based on current pace.`;
  if (/invest|đầu tư|portfolio|danh mục|treasury/.test(t))
    return vi
      ? `Danh mục đầu tư công ty: ${fmtVND(ctx.portfolio)}. Khuyến nghị giữ ≤30% tiền nhàn rỗi vào tài sản rủi ro, ưu tiên thanh khoản cao.`
      : `Company portfolio: ${fmtVND(ctx.portfolio)}. Recommend ≤30% of idle cash in risk assets, prioritize liquidity.`;
  if (/forecast|dự báo|plan|kế hoạch/.test(t))
    return vi
      ? `Theo xu hướng hiện tại: doanh thu ${fmtVND(ctx.income)}/tháng, chi ${fmtVND(burn)}/tháng. Nếu giữ nguyên, lợi nhuận quý tới ~${fmtVND(ctx.net * 3)}.`
      : `Based on current trend: ${fmtVND(ctx.income)}/mo revenue, ${fmtVND(burn)}/mo spend. Holding steady, next quarter profit ~${fmtVND(ctx.net * 3)}.`;
  if (/help|làm gì|how|gợi ý|hỏi gì/.test(t))
    return vi
      ? `Thử hỏi mình:\n• "Runway còn bao nhiêu tháng?"\n• "Biên lợi nhuận tháng này?"\n• "Phân tích chi phí vận hành"\n• "Dự báo lợi nhuận quý tới"\n• "Doanh nghiệp nên đầu tư quỹ nhàn rỗi thế nào?"`
      : `Try asking:\n• "What's our runway?"\n• "How's our profit margin?"\n• "Analyze operating costs"\n• "Forecast next quarter profit"\n• "How should we deploy idle cash?"`;
  return vi
    ? `Mình là AI Financial Analyst 🐷 — chuyên phân tích tài chính doanh nghiệp.\nDoanh thu: ${fmtVND(ctx.income)} · Lợi nhuận: ${fmtVND(ctx.net)} · Runway: ~${runway} tháng.\nHỏi mình về runway, biên lợi nhuận, chi phí, dự báo, hoặc chiến lược treasury.`
    : `I'm your AI Financial Analyst 🐷 — built for business finance.\nRevenue: ${fmtVND(ctx.income)} · Profit: ${fmtVND(ctx.net)} · Runway: ~${runway} months.\nAsk me about runway, margins, costs, forecasts, or treasury strategy.`;
}

export function PiggyChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { lang } = useUI();
  const { cash, transactions, incomeSources, holdings, goals } = useFinance();
  const buckets = monthlyBuckets(transactions, incomeSources, 1);
  const cur = buckets[0] ?? { net: 0, income: 0, expense: 0 };
  const ctx = { cash, net: cur.net, income: cur.income, expense: cur.expense, portfolio: portfolioValue(holdings), goals: goals.reduce((s, g) => s + g.current, 0) };

  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "piggy", text: lang === "vi"
      ? "Xin chào! Mình là AI Financial Analyst 🐷 — hỏi mình về runway, biên lợi nhuận, chi phí vận hành hay dự báo doanh thu của doanh nghiệp."
      : "Hi! I'm your AI Financial Analyst 🐷 — ask about runway, profit margin, operating costs, or revenue forecasts for your business." },
  ]);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { scroller.current?.scrollTo({ top: 9999, behavior: "smooth" }); }, [msgs, open]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim(); if (!q) return;
    const reply = piggyReply(q, ctx, lang);
    setMsgs((m) => [...m, { role: "user", text: q }, { role: "piggy", text: reply }]);
    setInput("");
  };

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[460px] w-[340px] flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-card">
          <div className="flex items-center gap-2 border-b border-border/60 bg-mint-gradient p-3">
            <span className="text-xl">🐷</span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-navy-deep">AI Financial Analyst</p>
              <p className="text-[10px] text-navy-deep/70">{lang === "vi" ? "Cố vấn tài chính doanh nghiệp" : "Business finance advisor"}</p>
            </div>
            <button onClick={() => setOpen(false)} className="text-navy-deep/70 hover:text-navy-deep"><X className="h-4 w-4" /></button>
          </div>
          <div ref={scroller} className="flex-1 space-y-2 overflow-y-auto p-3">
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-accent text-foreground"}`}>
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-border/60 p-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={lang === "vi" ? "Hỏi Piggy…" : "Ask Piggy…"}
              className="flex-1 rounded-xl border border-border/60 bg-background px-3 py-2 text-sm outline-none focus:border-foreground/30"
            />
            <button type="submit" className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-gradient text-primary-foreground"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        title="Chat with Piggy"
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-mint-gradient text-2xl shadow-glow transition-transform hover:scale-110"
      >
        🐷
      </button>
    </>
  );
}