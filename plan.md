
# Kế hoạch triển khai SavvyNest

Chia làm 4 phase. Mỗi phase độc lập, có thể release sau mỗi phase. Tất cả dữ liệu vẫn lưu localStorage (mở rộng schema `finance-store`).

---

## Phase 1 — UX Polish (làm trước)

Mục tiêu: app mượt, dễ dùng, mobile ổn — nền tảng cho các feature mới.

1. **Mobile responsive**
   - Sidebar → off-canvas drawer dưới `lg`, hamburger trong topbar.
   - Bảng `MonthlyFiguresTable`, `StockHoldingsHistory`, `Transactions`: cuộn ngang + sticky first column.
   - Grid `md:grid-cols-2` → `sm:grid-cols-1` ở các card chính.

2. **Empty states**
   - Component `<EmptyState icon title description action />` dùng chung.
   - Áp dụng cho: chưa có transaction, chưa có holding, chưa có allocation, chưa có month data.

3. **Onboarding wizard** (dialog 4 bước, hiện lần đầu)
   - Bước 1: tên doanh nghiệp + currency.
   - Bước 2: nhập income/expense tháng hiện tại.
   - Bước 3: nhập số dư cash + assets hiện có.
   - Bước 4: chọn target allocation (preset Conservative/Balanced/Aggressive hoặc custom).
   - Skip → seed demo như hiện tại.

4. **Command palette** (`Cmd/Ctrl+K`)
   - cmdk: thêm transaction, đổi tháng, navigate tab, toggle theme, add stock.

5. **Number input UX**
   - Hook `useMoneyInput`: parse "1m"→1.000.000, "1.5b"→1.5 tỷ, "200k"→200.000.
   - Auto-format thousand separator khi blur.
   - Áp cho mọi nơi đang dùng `formatVNDInput`.

6. **Undo toast** (5s)
   - Sau khi delete transaction / deallocate / sell stock → toast "Undone" với nút Undo.
   - Store giữ 1 lệnh undo gần nhất (snapshot diff).

7. **Skeleton + animation polish**
   - Skeleton cho chart khi đang mount.
   - `framer-motion` cho list items (stagger), dialog (scale+fade), tab switch.

8. **Bug fixes phát hiện**
   - Hydration mismatch ở Sidebar / theme toggle: render theme-dependent UI sau mount (`useEffect` + `mounted` flag).
   - Dark mode: rà tooltip Recharts, dialog overlay, popover.

---

## Phase 2 — Quản lý thu chi B2B

Mục tiêu: nâng từ "ghi chép" lên "kế toán doanh nghiệp nhỏ".

1. **Contacts** (`src/lib/finance-store.ts` thêm `contacts`)
   - Type: `{ id, kind: 'customer'|'vendor', name, email, phone, taxId, note }`.
   - Tab mới **Contacts** trong sidebar: CRUD, danh sách, tìm kiếm.
   - Transaction gắn `contactId?` (optional dropdown trong `TransactionDialog`).
   - Báo cáo: doanh thu theo customer, chi phí theo vendor (bar chart top 10).

2. **Invoices**
   - Type: `{ id, number, contactId, issueDate, dueDate, lines: [{desc, qty, price, vatRate}], status: 'draft'|'sent'|'paid'|'overdue', paidTs?, paidTxId? }`.
   - Tab **Invoices**: list + filter status + tạo/sửa.
   - "Mark as paid" → sinh transaction income, cập nhật contact AR.
   - Cron client-side: invoice quá `dueDate` chưa paid → status `overdue`, badge cảnh báo trong topbar.
   - Card "Accounts Receivable" tổng outstanding trong Overview.

3. **Recurring transactions**
   - Type: `{ id, kind, amount, category, contactId?, frequency: 'monthly'|'quarterly', dayOfMonth, startDate, endDate?, lastGeneratedMonth }`.
   - Khi mở app / chuyển tháng → tự sinh transaction cho tháng còn thiếu.
   - UI: section "Recurring" trong tab Transactions, list + toggle active.

4. **VAT tracking**
   - Mỗi transaction có `vatRate` (0/5/8/10%) + `vatAmount` tính tự động.
   - Báo cáo VAT theo quý: VAT đầu ra (income) − VAT đầu vào (expense) = phải nộp.
   - Card trong Overview: "VAT quý này".

5. **Budgets**
   - `budgets: { category: { monthly: number } }`.
   - UI section trong Overview: progress bar mỗi category (spent/budget), màu warning khi >80%, danger khi >100%.

6. **Export**
   - Button "Export PDF" cho Invoice (jsPDF).
   - Button "Export CSV" cho Transactions theo khoảng tháng.
   - Button "Báo cáo P&L" PDF: income theo category, expense theo category, net, theo tháng đã chọn.

---

## Phase 3 — Stock Investment nâng cao

1. **Sell transaction**
   - `StockPurchase` thêm tab "Sell": chọn ticker → qty → giá bán → ghi nhận realized P&L (avg cost basis).
   - `holdings` schema: `{ ticker, shares, avgCost }` (đã có) + thêm `realizedPL` per ticker.
   - Record vào allocation log: "Sold X shares VNM @ Y → +Z cash".

2. **Dividends**
   - Action `recordDividend(ticker, perShare, ts)` → cash += shares*perShare, log riêng.
   - Total return = price return + dividend yield (hiển thị tách).

3. **Benchmark comparison**
   - Setting chọn benchmark (VN-Index / S&P500) + nhập giá định kỳ (hoặc CAGR giả định).
   - Trong PortfolioPrediction stock chart: overlay đường benchmark cùng base 100.

4. **Watchlist**
   - List ticker không hold + giá mục tiêu mua/bán + alert badge khi giá thật chạm (thủ công nhập giá hiện tại).

5. **Sector pie**
   - Mỗi stock có `sector` field. Pie chart sector allocation bên cạnh per-ticker pie.

6. **Risk metrics** (giả lập từ giá lịch sử nhập tay hoặc random walk từ growth ± volatility)
   - Volatility (std dev annualized), max drawdown, Sharpe (rf = 5%).
   - Card "Risk profile" trong Stock tab.

---

## Phase 4 — Portfolio Prediction nâng cao

1. **Monte Carlo simulation**
   - Mỗi asset có `expectedReturn` + `volatility`.
   - Chạy 1000 path × 30 năm, mỗi năm `r = N(μ, σ)`.
   - Chart: line P50 + ribbon P10–P90.
   - Toggle: "Compound đơn" vs "Monte Carlo".

2. **Scenario builder**
   - Tạo nhiều "Scenario": tên + target allocation + monthly contribution.
   - Chart so sánh: overlay 2–3 scenarios trên cùng axis.
   - Lưu vào localStorage `scenarios[]`.

3. **Inflation toggle**
   - Setting global `inflationRate` (default 4%).
   - Toggle "Real vs Nominal" trên prediction chart.

4. **FIRE / Withdrawal**
   - Input: target monthly withdrawal sau retire.
   - Output: tuổi đạt FI (4% rule), số năm trụ được sau khi rút.
   - Chart: portfolio value over time với withdrawal phase (đường giảm).

5. **Goal-based planning**
   - "Cần X tỷ sau N năm, hiện có Y, growth Z% → cần allocate bao nhiêu/tháng".
   - Slider tương tác.

---

## Technical Notes (cho dev đọc)

- **Schema migration**: `finance-store` thêm version field, migrate localStorage khi mở app mới (default empty arrays cho contacts/invoices/recurring/budgets/scenarios).
- **Component split**: tách `src/components/dashboard/` thành subfolder theo phase (`b2b/`, `stocks/`, `prediction/`) khi file > 300 dòng.
- **Lib mới**:
  - `src/lib/recurring.ts` — generator transaction định kỳ.
  - `src/lib/monte-carlo.ts` — simulation pure function.
  - `src/lib/pdf-export.ts` — jsPDF wrappers (invoice, P&L).
  - `src/lib/money-input.ts` — parser "1m/1.5b/200k".
- **Dependencies cần add**: `jspdf`, `jspdf-autotable`, `cmdk`, `framer-motion` (nếu chưa có).
- **Hydration fix**: thêm `useMounted()` hook, dùng cho mọi UI phụ thuộc theme/localStorage để tránh mismatch SSR.

---

## Thứ tự đề xuất

1. Phase 1 (UX polish + bug fix hydration) — release.
2. Phase 2.1 + 2.3 (Contacts + Recurring) — release nhỏ.
3. Phase 2.2 + 2.4 + 2.6 (Invoices + VAT + Export) — release lớn.
4. Phase 2.5 (Budgets) gộp với Phase 3.1–3.2 (Sell + Dividend) — release.
5. Phase 3 còn lại — release.
6. Phase 4 — release cuối.

Sau khi approve, tôi bắt đầu Phase 1.
