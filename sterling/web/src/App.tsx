import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  LayoutDashboard, TrendingUp, TrendingDown, Wallet, PiggyBank, Target,
  Receipt, Settings as SettingsIcon, Plus, Pencil, Trash2, X, Search,
  Download, Upload, Moon, Sun, Menu, ArrowUpRight, ArrowDownRight,
  CalendarDays, Coins, BarChart3, Compass, AlertTriangle, Check, RotateCcw,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { loadState, saveState } from "./storage";
import { AccountButton } from "./auth";
import "./styles.css";

/* ============================================================================
   Sterling — a personal finance & investment manager.
   Offline-first: data is cached in the browser and, when signed in, synced to
   the Sterling API so it follows you across devices. See ./storage.ts.
   ========================================================================== */

const CUR = "£";

/* ---------- helpers ---------- */
const uid = () => Math.random().toString(36).slice(2, 10);
const num = (v) => (Number.isFinite(+v) ? +v : 0);
const fmt = (n) =>
  CUR + num(n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt0 = (n) =>
  CUR + Math.round(num(n)).toLocaleString("en-GB");
const todayISO = () => new Date().toISOString().slice(0, 10);
const monthKey = (iso) => (iso || "").slice(0, 7); // YYYY-MM
const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const monthLabel = (key) => {
  const [y, m] = key.split("-");
  return new Date(+y, +m - 1, 1).toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
};
const cx = (...a) => a.filter(Boolean).join(" ");
const sum = (arr, f) => arr.reduce((s, x) => s + num(f ? f(x) : x), 0);

/* ---------- domain constants ---------- */
const INCOME_CATEGORIES = ["Salary", "Bonus", "Freelance", "Rental Income", "Dividends", "Interest", "Business", "Refund", "Other"];
const PAYMENT_METHODS = ["Bank Transfer", "Debit Card", "Credit Card", "Direct Debit", "Standing Order", "Cash", "PayPal", "Other"];
const DEFAULT_EXPENSE_CATEGORIES = [
  "Rent / Mortgage", "Council Tax", "Electricity", "Gas", "Water", "Internet", "Phone Bill",
  "Groceries", "Restaurants", "Fuel", "Car Maintenance", "Public Transport", "Insurance",
  "Shopping", "Entertainment", "Travel", "Gym", "Healthcare", "Education", "Gifts",
  "Subscriptions", "Taxes", "Investments", "Charity", "Miscellaneous",
];
const INVEST_TYPES = [
  { key: "pension", label: "Pension" },
  { key: "sipp", label: "SIPP" },
  { key: "isa", label: "Stocks & Shares ISA" },
  { key: "gia", label: "General Account" },
  { key: "crypto", label: "Cryptocurrency" },
  { key: "savings", label: "Savings" },
];

/* ---------- theme ---------- */
const THEMES = {
  dark: {
    bg: "#0B1015", surface: "#131B23", surface2: "#19232D", inset: "#0E161D",
    ink: "#E8EDF2", muted: "#8593A1", faint: "#5C6975", border: "#222E39",
    accent: "#17A98C", accentSoft: "rgba(23,169,140,0.14)", gold: "#D9A441",
    danger: "#E25A4D", positive: "#1FB67E", grid: "#1E2A35", axis: "#7A8794",
    shadow: "0 1px 2px rgba(0,0,0,.4), 0 8px 24px rgba(0,0,0,.28)",
  },
  light: {
    bg: "#F5F7F9", surface: "#FFFFFF", surface2: "#FBFCFD", inset: "#F0F3F6",
    ink: "#10202C", muted: "#5C6B79", faint: "#93A1AD", border: "#E4E9EF",
    accent: "#0E7C66", accentSoft: "rgba(14,124,102,0.10)", gold: "#B6831F",
    danger: "#C2453B", positive: "#0E9F6E", grid: "#EBEFF3", axis: "#8A98A6",
    shadow: "0 1px 2px rgba(16,32,44,.06), 0 10px 30px rgba(16,32,44,.07)",
  },
};
const PIE = ["#17A98C", "#D9A441", "#5B8DEF", "#E25A4D", "#9B6FE0", "#3FB7B0", "#E08A3F", "#7AA34A", "#C95C8A", "#5C6975"];

/* ============================================================================
   Sample data — light, UK-flavoured. Cleared with one click in Settings.
   ========================================================================== */
function sampleData() {
  const now = new Date();
  const mAgo = (i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 12);
    return d.toISOString().slice(0, 10);
  };
  const income = [];
  const expenses = [];
  for (let i = 5; i >= 0; i--) {
    income.push({ id: uid(), date: mAgo(i).slice(0, 8) + "28", amount: 2640, category: "Salary", source: "EDF Energy", method: "Bank Transfer", notes: "Monthly net pay" });
    if (i % 3 === 0) income.push({ id: uid(), date: mAgo(i).slice(0, 8) + "15", amount: 120, category: "Interest", source: "Chase Saver", method: "Bank Transfer", notes: "" });
    const base = [
      ["Rent / Mortgage", 850, "Property"], ["Groceries", 240, "Tesco"], ["Council Tax", 142, "Gloucester CC"],
      ["Electricity", 78, "Octopus"], ["Internet", 32, "BT"], ["Phone Bill", 18, "Smarty"],
      ["Fuel", 95, "Shell"], ["Gym", 32, "PureGym"], ["Restaurants", 64, "Local"], ["Shopping", 70, "Amazon"],
    ];
    base.forEach(([cat, amt, merch], j) => {
      expenses.push({ id: uid(), date: mAgo(i).slice(0, 8) + String(3 + j).padStart(2, "0"), amount: amt + Math.round((Math.random() - 0.5) * amt * 0.18), category: cat, merchant: merch, method: j % 2 ? "Debit Card" : "Direct Debit", notes: "" });
    });
  }
  return {
    income,
    expenses,
    investments: {
      pension: [{ id: uid(), provider: "Nest (Workplace)", value: 18450, monthly: 220, employer: 165, growth: 6.8, notes: "" }],
      sipp: [{ id: uid(), provider: "Vanguard SIPP", value: 9200, monthly: 150, annual: 1800, returnPct: 7.2, notes: "FTSE Global All Cap" }],
      isa: [{ id: uid(), provider: "Trading 212 ISA", value: 11300, contributions: 9500, returnPct: 18.9, allocation: "iShares NASDAQ 100 (CNX1)" }],
      gia: [{ id: uid(), provider: "InvestEngine", investType: "ETF", value: 2100, pl: 180, notes: "" }],
      crypto: [
        { id: uid(), coin: "BTC", quantity: 0.045, buyPrice: 38000, currentPrice: 61000, notes: "" },
        { id: uid(), coin: "ETH", quantity: 0.9, buyPrice: 2100, currentPrice: 2950, notes: "" },
      ],
      savings: [
        { id: uid(), bank: "Chase Saver", balance: 6200, rate: 4.1 },
        { id: uid(), bank: "Emergency (Marcus)", balance: 3400, rate: 4.55 },
      ],
    },
    budgets: { "Groceries": 280, "Restaurants": 90, "Shopping": 80, "Fuel": 110, "Entertainment": 60 },
    bills: [
      { id: uid(), name: "Netflix", amount: 10.99, dueDay: 14, category: "Subscriptions" },
      { id: uid(), name: "Spotify", amount: 11.99, dueDay: 3, category: "Subscriptions" },
      { id: uid(), name: "Broadband (BT)", amount: 32, dueDay: 20, category: "Internet" },
      { id: uid(), name: "Mobile (Smarty)", amount: 18, dueDay: 8, category: "Phone Bill" },
      { id: uid(), name: "PureGym", amount: 31.99, dueDay: 1, category: "Gym" },
    ],
    goals: [
      { id: uid(), name: "Emergency Fund", target: 9000, saved: 3400, deadline: "2026-12-31" },
      { id: uid(), name: "Nagpur Plot Deposit", target: 25000, saved: 8200, deadline: "2027-09-30" },
      { id: uid(), name: "Holiday", target: 2500, saved: 900, deadline: "2026-08-15" },
    ],
    customExpenseCategories: [],
    settings: { theme: "dark" },
    _sample: true,
  };
}

const emptyData = () => ({
  income: [], expenses: [],
  investments: { pension: [], sipp: [], isa: [], gia: [], crypto: [], savings: [] },
  budgets: {}, bills: [], goals: [], customExpenseCategories: [],
  settings: { theme: "dark" }, _sample: false,
});

/* ---------- investment value accessors ---------- */
const investValue = (type, it) => {
  if (type === "crypto") return num(it.quantity) * num(it.currentPrice);
  if (type === "savings") return num(it.balance);
  return num(it.value);
};
const cryptoPL = (it) => num(it.quantity) * (num(it.currentPrice) - num(it.buyPrice));

/* ============================================================================
   Small UI primitives
   ========================================================================== */
function Card({ children, className, style, pad = true }) {
  return <div className={cx("sc-card", pad && "sc-card-pad", className)} style={style}>{children}</div>;
}

function Button({ children, onClick, variant = "primary", size = "md", icon: Icon, type = "button", disabled, className }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={cx("sc-btn", `sc-btn-${variant}`, `sc-btn-${size}`, className)}>
      {Icon && <Icon size={size === "sm" ? 15 : 17} strokeWidth={2.1} />}
      {children}
    </button>
  );
}

function IconButton({ icon: Icon, onClick, title, danger }) {
  return (
    <button className={cx("sc-iconbtn", danger && "sc-iconbtn-danger")} onClick={onClick} title={title} aria-label={title}>
      <Icon size={16} strokeWidth={2.1} />
    </button>
  );
}

function StatCard({ label, value, sub, tone, icon: Icon }) {
  return (
    <Card className="sc-stat">
      <div className="sc-stat-top">
        <span className="sc-stat-label">{label}</span>
        {Icon && <span className={cx("sc-stat-ic", tone && `sc-tone-${tone}`)}><Icon size={16} strokeWidth={2.2} /></span>}
      </div>
      <div className={cx("sc-stat-value", tone && `sc-tone-${tone}`)}>{value}</div>
      {sub && <div className="sc-stat-sub">{sub}</div>}
    </Card>
  );
}

function ProgressBar({ pct, tone = "accent" }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className="sc-prog">
      <div className={cx("sc-prog-fill", `sc-fill-${tone}`)} style={{ width: p + "%" }} />
    </div>
  );
}

function Pill({ children, tone }) {
  return <span className={cx("sc-pill", tone && `sc-pill-${tone}`)}>{children}</span>;
}

function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="sc-empty">
      <div className="sc-empty-ic"><Icon size={26} strokeWidth={1.6} /></div>
      <div className="sc-empty-title">{title}</div>
      {body && <div className="sc-empty-body">{body}</div>}
      {action}
    </div>
  );
}

function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="sc-overlay" onMouseDown={onClose}>
      <div className={cx("sc-modal", wide && "sc-modal-wide")} onMouseDown={(e) => e.stopPropagation()}>
        <div className="sc-modal-head">
          <h3>{title}</h3>
          <IconButton icon={X} onClick={onClose} title="Close" />
        </div>
        <div className="sc-modal-body">{children}</div>
        {footer && <div className="sc-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- generic record form ---------- */
function RecordForm({ schema, initial, onSave, onClose, saveLabel = "Save" }) {
  const [v, setV] = useState(() => {
    const o = {};
    schema.forEach((f) => { o[f.name] = initial?.[f.name] ?? f.default ?? (f.type === "number" ? "" : ""); });
    return o;
  });
  const [err, setErr] = useState({});
  const set = (k, val) => setV((p) => ({ ...p, [k]: val }));

  const submit = () => {
    const e = {};
    schema.forEach((f) => { if (f.required && (v[f.name] === "" || v[f.name] == null)) e[f.name] = true; });
    setErr(e);
    if (Object.keys(e).length) return;
    const out = {};
    schema.forEach((f) => { out[f.name] = f.type === "number" ? num(v[f.name]) : v[f.name]; });
    onSave(out);
  };

  return (
    <>
      <div className="sc-form-grid" onKeyDown={(e) => { if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") submit(); }}>
        {schema.map((f) => (
          <div key={f.name} className={cx("sc-field", f.full && "sc-field-full")}>
            <label>{f.label}{f.required && <span className="sc-req">*</span>}</label>
            {f.type === "select" ? (
              <select value={v[f.name]} onChange={(e) => set(f.name, e.target.value)} className={cx(err[f.name] && "sc-input-err")}>
                <option value="" disabled>Select…</option>
                {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : f.type === "textarea" ? (
              <textarea rows={2} value={v[f.name]} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} />
            ) : (
              <div className={cx("sc-input-wrap", f.prefix && "sc-has-prefix")}>
                {f.prefix && <span className="sc-prefix">{f.prefix}</span>}
                <input
                  type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                  step={f.type === "number" ? "any" : undefined}
                  value={v[f.name]} placeholder={f.placeholder}
                  onChange={(e) => set(f.name, e.target.value)}
                  className={cx(err[f.name] && "sc-input-err")}
                />
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="sc-modal-foot sc-foot-inline">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button onClick={submit} icon={Check}>{saveLabel}</Button>
      </div>
    </>
  );
}

/* ---------- chart helpers ---------- */
function useTheme(theme) { return THEMES[theme]; }
function ChartTip({ active, payload, label, t, money = true }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 10, padding: "8px 11px", boxShadow: t.shadow, fontSize: 12.5 }}>
      {label != null && <div style={{ color: t.muted, marginBottom: 4, fontWeight: 600 }}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ color: t.ink, display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: p.color || p.fill }} />
          <span style={{ color: t.muted }}>{p.name}</span>
          <strong style={{ marginLeft: "auto", fontVariantNumeric: "tabular-nums" }}>{money ? fmt0(p.value) : p.value}</strong>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
   Views
   ========================================================================== */

/* ---- Dashboard ---- */
function Dashboard({ data, t, go }) {
  const totalIncome = sum(data.income, (x) => x.amount);
  const totalExpense = sum(data.expenses, (x) => x.amount);
  const balance = totalIncome - totalExpense;
  const investTotal = INVEST_TYPES.reduce((s, ty) => s + sum(data.investments[ty.key], (it) => investValue(ty.key, it)), 0);
  const netWorth = balance + investTotal;

  // current month
  const mk = monthKey(todayISO());
  const mIncome = sum(data.income.filter((x) => monthKey(x.date) === mk), (x) => x.amount);
  const mExpense = sum(data.expenses.filter((x) => monthKey(x.date) === mk), (x) => x.amount);
  const mSavings = mIncome - mExpense;

  // monthly series (last 6)
  const series = useMemo(() => buildMonthlySeries(data, 6), [data]);

  // expense breakdown current month
  const breakdown = useMemo(() => {
    const m = {};
    data.expenses.filter((x) => monthKey(x.date) === mk).forEach((x) => { m[x.category] = (m[x.category] || 0) + num(x.amount); });
    return Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 7);
  }, [data, mk]);

  const recent = [...data.income.map((x) => ({ ...x, _t: "in" })), ...data.expenses.map((x) => ({ ...x, _t: "out" }))]
    .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 7);

  const today = new Date();
  const upcoming = [...data.bills].map((b) => {
    let d = new Date(today.getFullYear(), today.getMonth(), b.dueDay || 1);
    if (d < new Date(today.getFullYear(), today.getMonth(), today.getDate())) d = new Date(today.getFullYear(), today.getMonth() + 1, b.dueDay || 1);
    return { ...b, next: d };
  }).sort((a, b) => a.next - b.next).slice(0, 5);

  return (
    <div className="sc-stack">
      {/* Hero */}
      <Card className="sc-hero">
        <div className="sc-hero-main">
          <span className="sc-hero-eyebrow">Total net worth</span>
          <div className="sc-hero-figure">{fmt(netWorth)}</div>
          <div className="sc-hero-sub">
            <Pill tone={balance >= 0 ? "pos" : "neg"}>{balance >= 0 ? "+" : ""}{fmt0(balance)} cash</Pill>
            <Pill tone="gold">{fmt0(investTotal)} invested</Pill>
          </div>
        </div>
        <div className="sc-hero-spark">
          <ResponsiveContainer width="100%" height={88}>
            <AreaChart data={series} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={t.accent} stopOpacity={0.5} />
                  <stop offset="100%" stopColor={t.accent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="cumulative" stroke={t.accent} strokeWidth={2} fill="url(#heroGrad)" />
              <Tooltip content={<ChartTip t={t} />} />
            </AreaChart>
          </ResponsiveContainer>
          <span className="sc-hero-spark-label">Cumulative savings · last 6 months</span>
        </div>
      </Card>

      {/* Stat cards */}
      <div className="sc-grid sc-grid-stats">
        <StatCard label="Current balance" value={fmt0(balance)} sub="All-time income less expenses" icon={Wallet} tone={balance >= 0 ? "pos" : "neg"} />
        <StatCard label="Income this month" value={fmt0(mIncome)} icon={ArrowUpRight} tone="pos" />
        <StatCard label="Spent this month" value={fmt0(mExpense)} icon={ArrowDownRight} tone="neg" />
        <StatCard label="Saved this month" value={fmt0(mSavings)} sub={mIncome ? Math.round((mSavings / mIncome) * 100) + "% savings rate" : "—"} icon={PiggyBank} tone={mSavings >= 0 ? "pos" : "neg"} />
        <StatCard label="Investments" value={fmt0(investTotal)} icon={TrendingUp} tone="gold" />
        <StatCard label="Net worth" value={fmt0(netWorth)} icon={Compass} />
      </div>

      <div className="sc-grid sc-grid-2">
        <Card>
          <div className="sc-card-head"><h3>Income vs spending</h3><span className="sc-card-head-sub">Last 6 months</span></div>
          <div style={{ height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={series} barGap={4} margin={{ top: 8, right: 6, left: -10, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={t.grid} />
                <XAxis dataKey="label" tick={{ fill: t.axis, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: t.axis, fontSize: 11.5 }} axisLine={false} tickLine={false} tickFormatter={(v) => CUR + (v / 1000).toFixed(0) + "k"} />
                <Tooltip content={<ChartTip t={t} />} cursor={{ fill: t.accentSoft }} />
                <Bar name="Income" dataKey="income" fill={t.accent} radius={[4, 4, 0, 0]} />
                <Bar name="Expenses" dataKey="expense" fill={t.danger} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <div className="sc-card-head"><h3>Where it went</h3><span className="sc-card-head-sub">This month</span></div>
          {breakdown.length ? (
            <div className="sc-pie-row">
              <div style={{ width: 150, height: 200 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={breakdown} dataKey="value" nameKey="name" innerRadius={42} outerRadius={68} paddingAngle={2} stroke="none">
                      {breakdown.map((e, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                    </Pie>
                    <Tooltip content={<ChartTip t={t} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="sc-legend">
                {breakdown.map((e, i) => (
                  <div key={e.name} className="sc-legend-row">
                    <span className="sc-legend-dot" style={{ background: PIE[i % PIE.length] }} />
                    <span className="sc-legend-name">{e.name}</span>
                    <span className="sc-legend-val">{fmt0(e.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <EmptyState icon={Receipt} title="No spending yet this month" body="Add an expense to see the breakdown." />}
        </Card>
      </div>

      <div className="sc-grid sc-grid-2">
        <Card>
          <div className="sc-card-head"><h3>Recent activity</h3><button className="sc-link" onClick={() => go("expenses")}>View all</button></div>
          {recent.length ? (
            <div className="sc-txn-list">
              {recent.map((r) => (
                <div key={r.id} className="sc-txn">
                  <span className={cx("sc-txn-ic", r._t === "in" ? "sc-tone-pos" : "sc-tone-neg")}>
                    {r._t === "in" ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                  </span>
                  <div className="sc-txn-main">
                    <span className="sc-txn-name">{r._t === "in" ? (r.source || r.category) : (r.merchant || r.category)}</span>
                    <span className="sc-txn-meta">{r.category} · {fmtDate(r.date)}</span>
                  </div>
                  <span className={cx("sc-txn-amt", r._t === "in" ? "sc-tone-pos" : "sc-tone-neg")}>
                    {r._t === "in" ? "+" : "−"}{fmt(r.amount)}
                  </span>
                </div>
              ))}
            </div>
          ) : <EmptyState icon={Receipt} title="No transactions yet" body="Add income or an expense to get started." />}
        </Card>
        <Card>
          <div className="sc-card-head"><h3>Upcoming bills</h3><button className="sc-link" onClick={() => go("bills")}>Manage</button></div>
          {upcoming.length ? (
            <div className="sc-txn-list">
              {upcoming.map((b) => (
                <div key={b.id} className="sc-txn">
                  <span className="sc-txn-ic sc-tone-gold"><CalendarDays size={15} /></span>
                  <div className="sc-txn-main">
                    <span className="sc-txn-name">{b.name}</span>
                    <span className="sc-txn-meta">{b.next.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</span>
                  </div>
                  <span className="sc-txn-amt">{fmt(b.amount)}</span>
                </div>
              ))}
            </div>
          ) : <EmptyState icon={CalendarDays} title="No bills tracked" body="Add recurring bills to see what's due." />}
        </Card>
      </div>
    </div>
  );
}

function buildMonthlySeries(data, months) {
  const out = [];
  const now = new Date();
  let cumulative = 0;
  // seed cumulative with everything before the window
  const startKey = monthKey(new Date(now.getFullYear(), now.getMonth() - months + 1, 1).toISOString().slice(0, 10));
  const before = (arr) => sum(arr.filter((x) => monthKey(x.date) < startKey), (x) => x.amount);
  cumulative = before(data.income) - before(data.expenses);
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = d.toISOString().slice(0, 7);
    const income = sum(data.income.filter((x) => monthKey(x.date) === key), (x) => x.amount);
    const expense = sum(data.expenses.filter((x) => monthKey(x.date) === key), (x) => x.amount);
    cumulative += income - expense;
    out.push({ key, label: monthLabel(key), income, expense, net: income - expense, cumulative });
  }
  return out;
}

/* ---- Transactions (Income / Expenses share structure) ---- */
function TransactionsView({ kind, data, t, mutate, customCats, addCustomCat }) {
  const isIncome = kind === "income";
  const list = isIncome ? data.income : data.expenses;
  const [editing, setEditing] = useState(null); // record or "new" or null
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [newCat, setNewCat] = useState("");

  const expenseCats = [...DEFAULT_EXPENSE_CATEGORIES, ...customCats].sort();
  const cats = isIncome ? INCOME_CATEGORIES : expenseCats;

  const schema = isIncome ? [
    { name: "date", label: "Date", type: "date", required: true, default: todayISO() },
    { name: "amount", label: "Amount", type: "number", required: true, prefix: CUR },
    { name: "category", label: "Category", type: "select", options: INCOME_CATEGORIES, required: true },
    { name: "source", label: "Source", type: "text", placeholder: "e.g. EDF Energy" },
    { name: "method", label: "Payment method", type: "select", options: PAYMENT_METHODS },
    { name: "notes", label: "Notes", type: "textarea", full: true },
  ] : [
    { name: "date", label: "Date", type: "date", required: true, default: todayISO() },
    { name: "amount", label: "Amount", type: "number", required: true, prefix: CUR },
    { name: "category", label: "Category", type: "select", options: expenseCats, required: true },
    { name: "merchant", label: "Merchant", type: "text", placeholder: "e.g. Tesco" },
    { name: "method", label: "Payment method", type: "select", options: PAYMENT_METHODS },
    { name: "notes", label: "Notes", type: "textarea", full: true },
  ];

  const filtered = useMemo(() => {
    return list
      .filter((x) => catFilter === "All" || x.category === catFilter)
      .filter((x) => {
        if (!q) return true;
        const s = q.toLowerCase();
        return [x.category, x.source, x.merchant, x.notes, String(x.amount)].some((f) => (f || "").toLowerCase().includes(s));
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [list, q, catFilter]);

  const total = sum(filtered, (x) => x.amount);

  const save = (vals) => {
    if (editing === "new") mutate.add(kind, { id: uid(), ...vals });
    else mutate.update(kind, editing.id, vals);
    setEditing(null);
  };

  return (
    <div className="sc-stack">
      <div className="sc-toolbar">
        <div className="sc-search">
          <Search size={16} />
          <input placeholder={`Search ${kind}…`} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="sc-select-sm" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option>All</option>
          {cats.map((c) => <option key={c}>{c}</option>)}
        </select>
        <div className="sc-toolbar-spacer" />
        <span className="sc-total-chip">{filtered.length} entries · <strong>{fmt(total)}</strong></span>
        <Button icon={Plus} onClick={() => setEditing("new")}>Add {isIncome ? "income" : "expense"}</Button>
      </div>

      {!isIncome && (
        <div className="sc-addcat">
          <input placeholder="Create a custom category…" value={newCat} onChange={(e) => setNewCat(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && newCat.trim()) { addCustomCat(newCat.trim()); setNewCat(""); } }} />
          <Button size="sm" variant="soft" onClick={() => { if (newCat.trim()) { addCustomCat(newCat.trim()); setNewCat(""); } }}>Add category</Button>
        </div>
      )}

      <Card pad={false}>
        {filtered.length ? (
          <div className="sc-table-wrap">
            <table className="sc-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>{isIncome ? "Source" : "Merchant"}</th>
                  <th>Method</th>
                  <th className="sc-num">Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="sc-nowrap">{fmtDate(r.date)}</td>
                    <td><Pill>{r.category}</Pill></td>
                    <td>{isIncome ? (r.source || "—") : (r.merchant || "—")}{r.notes && <span className="sc-note">{r.notes}</span>}</td>
                    <td className="sc-muted-cell">{r.method || "—"}</td>
                    <td className={cx("sc-num", isIncome ? "sc-tone-pos" : "sc-tone-neg")}>{isIncome ? "+" : "−"}{fmt(r.amount)}</td>
                    <td className="sc-row-actions">
                      <IconButton icon={Pencil} title="Edit" onClick={() => setEditing(r)} />
                      <IconButton icon={Trash2} title="Delete" danger onClick={() => mutate.remove(kind, r.id)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ padding: 28 }}>
            <EmptyState icon={isIncome ? TrendingUp : Receipt}
              title={`No ${kind} recorded`}
              body={q || catFilter !== "All" ? "Nothing matches your filters." : `Add your first ${isIncome ? "income entry" : "expense"} to begin tracking.`}
              action={<Button icon={Plus} onClick={() => setEditing("new")}>Add {isIncome ? "income" : "expense"}</Button>} />
          </div>
        )}
      </Card>

      {editing && (
        <Modal title={`${editing === "new" ? "Add" : "Edit"} ${isIncome ? "income" : "expense"}`} onClose={() => setEditing(null)}>
          <RecordForm schema={schema} initial={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />
        </Modal>
      )}
    </div>
  );
}

/* ---- Investments ---- */
function InvestmentsView({ data, t, mutate }) {
  const [tab, setTab] = useState("pension");
  const [editing, setEditing] = useState(null);

  const totals = INVEST_TYPES.map((ty) => ({
    ...ty, value: sum(data.investments[ty.key], (it) => investValue(ty.key, it)),
  }));
  const grand = sum(totals, (x) => x.value);
  const totalContrib =
    sum(data.investments.pension, (x) => num(x.value)) === 0 ? 0 : 0; // placeholder, computed below
  const contributions =
    sum(data.investments.isa, (x) => num(x.contributions)) +
    sum(data.investments.sipp, (x) => num(x.annual)) +
    sum(data.investments.savings, (x) => num(x.balance));
  const cryptoPLtot = sum(data.investments.crypto, cryptoPL);

  const schemas = {
    pension: [
      { name: "provider", label: "Provider", type: "text", required: true },
      { name: "value", label: "Current value", type: "number", prefix: CUR, required: true },
      { name: "monthly", label: "Your monthly", type: "number", prefix: CUR },
      { name: "employer", label: "Employer monthly", type: "number", prefix: CUR },
      { name: "growth", label: "Growth %", type: "number" },
      { name: "notes", label: "Notes", type: "textarea", full: true },
    ],
    sipp: [
      { name: "provider", label: "Provider", type: "text", required: true },
      { name: "value", label: "Current value", type: "number", prefix: CUR, required: true },
      { name: "monthly", label: "Monthly", type: "number", prefix: CUR },
      { name: "annual", label: "Annual contribution", type: "number", prefix: CUR },
      { name: "returnPct", label: "Return %", type: "number" },
      { name: "notes", label: "Notes", type: "textarea", full: true },
    ],
    isa: [
      { name: "provider", label: "Provider", type: "text", required: true },
      { name: "value", label: "Current value", type: "number", prefix: CUR, required: true },
      { name: "contributions", label: "Contributions", type: "number", prefix: CUR },
      { name: "returnPct", label: "Total return %", type: "number" },
      { name: "allocation", label: "Holdings / allocation", type: "text", full: true, placeholder: "e.g. iShares NASDAQ 100 (CNX1)" },
    ],
    gia: [
      { name: "provider", label: "Provider", type: "text", required: true },
      { name: "investType", label: "Investment type", type: "text", placeholder: "ETF, fund, share…" },
      { name: "value", label: "Current value", type: "number", prefix: CUR, required: true },
      { name: "pl", label: "Profit / loss", type: "number", prefix: CUR },
      { name: "notes", label: "Notes", type: "textarea", full: true },
    ],
    crypto: [
      { name: "coin", label: "Coin", type: "text", required: true, placeholder: "BTC" },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "buyPrice", label: "Avg buy price", type: "number", prefix: CUR },
      { name: "currentPrice", label: "Current price", type: "number", prefix: CUR },
      { name: "notes", label: "Notes", type: "textarea", full: true },
    ],
    savings: [
      { name: "bank", label: "Bank / account", type: "text", required: true },
      { name: "balance", label: "Balance", type: "number", prefix: CUR, required: true },
      { name: "rate", label: "Interest rate %", type: "number" },
    ],
  };

  const items = data.investments[tab];
  const save = (vals) => {
    if (editing === "new") mutate.addInvest(tab, { id: uid(), ...vals });
    else mutate.updateInvest(tab, editing.id, vals);
    setEditing(null);
  };

  const alloc = totals.filter((x) => x.value > 0).map((x) => ({ name: x.label, value: x.value }));

  return (
    <div className="sc-stack">
      <div className="sc-grid sc-grid-stats">
        <StatCard label="Total invested" value={fmt0(grand)} icon={TrendingUp} tone="gold" />
        <StatCard label="Contributions (tracked)" value={fmt0(contributions)} icon={PiggyBank} />
        <StatCard label="Crypto P/L" value={(cryptoPLtot >= 0 ? "+" : "") + fmt0(cryptoPLtot)} icon={Coins} tone={cryptoPLtot >= 0 ? "pos" : "neg"} />
        <StatCard label="Holdings" value={INVEST_TYPES.reduce((s, ty) => s + data.investments[ty.key].length, 0)} icon={BarChart3} />
      </div>

      <div className="sc-grid sc-grid-2">
        <Card>
          <div className="sc-card-head"><h3>Asset allocation</h3></div>
          {alloc.length ? (
            <div className="sc-pie-row">
              <div style={{ width: 150, height: 200 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={alloc} dataKey="value" nameKey="name" innerRadius={42} outerRadius={68} paddingAngle={2} stroke="none">
                      {alloc.map((e, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                    </Pie>
                    <Tooltip content={<ChartTip t={t} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="sc-legend">
                {alloc.map((e, i) => (
                  <div key={e.name} className="sc-legend-row">
                    <span className="sc-legend-dot" style={{ background: PIE[i % PIE.length] }} />
                    <span className="sc-legend-name">{e.name}</span>
                    <span className="sc-legend-val">{fmt0(e.value)} · {Math.round((e.value / grand) * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <EmptyState icon={TrendingUp} title="Nothing invested yet" body="Add a holding in any category below." />}
        </Card>
        <Card>
          <div className="sc-card-head"><h3>By category</h3></div>
          <div style={{ height: 232 }}>
            <ResponsiveContainer>
              <BarChart data={totals} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke={t.grid} />
                <XAxis type="number" tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => CUR + (v / 1000).toFixed(0) + "k"} />
                <YAxis type="category" dataKey="label" tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={92} />
                <Tooltip content={<ChartTip t={t} />} cursor={{ fill: t.accentSoft }} />
                <Bar dataKey="value" name="Value" radius={[0, 4, 4, 0]}>
                  {totals.map((e, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card pad={false}>
        <div className="sc-tabs">
          {INVEST_TYPES.map((ty) => (
            <button key={ty.key} className={cx("sc-tab", tab === ty.key && "sc-tab-active")} onClick={() => setTab(ty.key)}>
              {ty.label}<span className="sc-tab-count">{data.investments[ty.key].length}</span>
            </button>
          ))}
        </div>
        <div className="sc-tab-panel">
          <div className="sc-panel-head">
            <span className="sc-panel-title">{INVEST_TYPES.find((x) => x.key === tab).label}</span>
            <Button size="sm" icon={Plus} onClick={() => setEditing("new")}>Add holding</Button>
          </div>
          {items.length ? (
            <div className="sc-invest-grid">
              {items.map((it) => (
                <div key={it.id} className="sc-invest-card">
                  <div className="sc-invest-top">
                    <span className="sc-invest-name">{it.provider || it.bank || it.coin}</span>
                    <div className="sc-row-actions">
                      <IconButton icon={Pencil} title="Edit" onClick={() => setEditing(it)} />
                      <IconButton icon={Trash2} title="Delete" danger onClick={() => mutate.removeInvest(tab, it.id)} />
                    </div>
                  </div>
                  <div className="sc-invest-value">{fmt(investValue(tab, it))}</div>
                  <div className="sc-invest-meta">{investMeta(tab, it)}</div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={TrendingUp} title="Nothing here yet" body="Add your first holding in this category."
              action={<Button size="sm" icon={Plus} onClick={() => setEditing("new")}>Add holding</Button>} />
          )}
        </div>
      </Card>

      {editing && (
        <Modal title={`${editing === "new" ? "Add" : "Edit"} — ${INVEST_TYPES.find((x) => x.key === tab).label}`} onClose={() => setEditing(null)}>
          <RecordForm schema={schemas[tab]} initial={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />
        </Modal>
      )}
    </div>
  );
}
function investMeta(type, it) {
  if (type === "pension") return `${fmt0(it.monthly)}/mo + ${fmt0(it.employer)} employer · ${num(it.growth)}% growth`;
  if (type === "sipp") return `${fmt0(it.monthly)}/mo · ${num(it.returnPct)}% return`;
  if (type === "isa") return `${fmt0(it.contributions)} in · ${num(it.returnPct)}% · ${it.allocation || ""}`;
  if (type === "gia") return `${it.investType || "—"} · P/L ${fmt0(it.pl)}`;
  if (type === "crypto") { const pl = cryptoPL(it); return `${num(it.quantity)} ${it.coin} · P/L ${pl >= 0 ? "+" : ""}${fmt0(pl)}`; }
  if (type === "savings") return `${num(it.rate)}% AER`;
  return "";
}

/* ---- Analytics ---- */
const PERIODS = [
  { key: "3", label: "3M", months: 3 }, { key: "6", label: "6M", months: 6 },
  { key: "12", label: "12M", months: 12 }, { key: "24", label: "2Y", months: 24 },
];
function Analytics({ data, t }) {
  const [period, setPeriod] = useState("12");
  const months = PERIODS.find((p) => p.key === period).months;
  const series = useMemo(() => buildMonthlySeries(data, months), [data, months]);

  const startKey = series[0]?.key || "0000-00";
  const inWindow = (x) => monthKey(x.date) >= startKey;

  const expByCat = useMemo(() => {
    const m = {};
    data.expenses.filter(inWindow).forEach((x) => { m[x.category] = (m[x.category] || 0) + num(x.amount); });
    return Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [data, startKey]);

  const incByCat = useMemo(() => {
    const m = {};
    data.income.filter(inWindow).forEach((x) => { m[x.category] = (m[x.category] || 0) + num(x.amount); });
    return Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [data, startKey]);

  const totIn = sum(series, (x) => x.income);
  const totOut = sum(series, (x) => x.expense);

  return (
    <div className="sc-stack">
      <div className="sc-toolbar">
        <h3 className="sc-toolbar-title">Analytics</h3>
        <div className="sc-toolbar-spacer" />
        <div className="sc-segment">
          {PERIODS.map((p) => (
            <button key={p.key} className={cx("sc-seg-btn", period === p.key && "sc-seg-active")} onClick={() => setPeriod(p.key)}>{p.label}</button>
          ))}
        </div>
      </div>

      <div className="sc-grid sc-grid-stats">
        <StatCard label="Income (period)" value={fmt0(totIn)} tone="pos" icon={ArrowUpRight} />
        <StatCard label="Expenses (period)" value={fmt0(totOut)} tone="neg" icon={ArrowDownRight} />
        <StatCard label="Net saved" value={fmt0(totIn - totOut)} tone={totIn - totOut >= 0 ? "pos" : "neg"} icon={PiggyBank} />
        <StatCard label="Avg monthly spend" value={fmt0(totOut / months)} icon={Receipt} />
      </div>

      <Card>
        <div className="sc-card-head"><h3>Income vs expenses</h3></div>
        <div style={{ height: 280 }}>
          <ResponsiveContainer>
            <BarChart data={series} barGap={3} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={t.grid} />
              <XAxis dataKey="label" tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => CUR + (v / 1000).toFixed(0) + "k"} />
              <Tooltip content={<ChartTip t={t} />} cursor={{ fill: t.accentSoft }} />
              <Bar name="Income" dataKey="income" fill={t.accent} radius={[3, 3, 0, 0]} />
              <Bar name="Expenses" dataKey="expense" fill={t.danger} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="sc-grid sc-grid-2">
        <Card>
          <div className="sc-card-head"><h3>Cumulative savings</h3></div>
          <div style={{ height: 250 }}>
            <ResponsiveContainer>
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={t.accent} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={t.accent} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={t.grid} />
                <XAxis dataKey="label" tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => CUR + (v / 1000).toFixed(0) + "k"} />
                <Tooltip content={<ChartTip t={t} />} />
                <Area type="monotone" name="Cumulative" dataKey="cumulative" stroke={t.accent} strokeWidth={2.2} fill="url(#netGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <div className="sc-card-head"><h3>Net cash flow</h3></div>
          <div style={{ height: 250 }}>
            <ResponsiveContainer>
              <LineChart data={series} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={t.grid} />
                <XAxis dataKey="label" tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => CUR + (v / 1000).toFixed(0) + "k"} />
                <Tooltip content={<ChartTip t={t} />} />
                <Line type="monotone" name="Net" dataKey="net" stroke={t.gold} strokeWidth={2.2} dot={{ r: 3, fill: t.gold }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="sc-grid sc-grid-2">
        <Card>
          <div className="sc-card-head"><h3>Expenses by category</h3></div>
          {expByCat.length ? (
            <div style={{ height: Math.max(220, expByCat.length * 30) }}>
              <ResponsiveContainer>
                <BarChart data={expByCat.slice(0, 12)} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid horizontal={false} stroke={t.grid} />
                  <XAxis type="number" tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => CUR + (v / 1000).toFixed(1) + "k"} />
                  <YAxis type="category" dataKey="name" tick={{ fill: t.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={104} />
                  <Tooltip content={<ChartTip t={t} />} cursor={{ fill: t.accentSoft }} />
                  <Bar dataKey="value" name="Spent" fill={t.danger} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState icon={Receipt} title="No expense data" />}
        </Card>
        <Card>
          <div className="sc-card-head"><h3>Income sources</h3></div>
          {incByCat.length ? (
            <div className="sc-pie-row">
              <div style={{ width: 150, height: 210 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={incByCat} dataKey="value" nameKey="name" innerRadius={42} outerRadius={68} paddingAngle={2} stroke="none">
                      {incByCat.map((e, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                    </Pie>
                    <Tooltip content={<ChartTip t={t} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="sc-legend">
                {incByCat.map((e, i) => (
                  <div key={e.name} className="sc-legend-row">
                    <span className="sc-legend-dot" style={{ background: PIE[i % PIE.length] }} />
                    <span className="sc-legend-name">{e.name}</span>
                    <span className="sc-legend-val">{fmt0(e.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <EmptyState icon={TrendingUp} title="No income data" />}
        </Card>
      </div>
    </div>
  );
}

/* ---- Budgets ---- */
function Budgets({ data, t, mutate }) {
  const mk = monthKey(todayISO());
  const spendByCat = useMemo(() => {
    const m = {};
    data.expenses.filter((x) => monthKey(x.date) === mk).forEach((x) => { m[x.category] = (m[x.category] || 0) + num(x.amount); });
    return m;
  }, [data, mk]);

  const cats = [...DEFAULT_EXPENSE_CATEGORIES, ...data.customExpenseCategories];
  const [adding, setAdding] = useState(false);
  const rows = Object.entries(data.budgets).map(([cat, amount]) => ({ cat, amount: num(amount), spent: num(spendByCat[cat]) }))
    .sort((a, b) => b.spent / (b.amount || 1) - a.spent / (a.amount || 1));

  const totalBudget = sum(rows, (r) => r.amount);
  const totalSpent = sum(rows, (r) => r.spent);

  return (
    <div className="sc-stack">
      <div className="sc-grid sc-grid-stats">
        <StatCard label="Total budget" value={fmt0(totalBudget)} icon={Target} />
        <StatCard label="Spent this month" value={fmt0(totalSpent)} tone="neg" icon={Receipt} />
        <StatCard label="Remaining" value={fmt0(totalBudget - totalSpent)} tone={totalBudget - totalSpent >= 0 ? "pos" : "neg"} icon={Wallet} />
        <StatCard label="Used" value={totalBudget ? Math.round((totalSpent / totalBudget) * 100) + "%" : "—"} icon={BarChart3} />
      </div>

      <div className="sc-toolbar">
        <h3 className="sc-toolbar-title">Monthly budgets · {monthLabel(mk)}</h3>
        <div className="sc-toolbar-spacer" />
        <Button icon={Plus} onClick={() => setAdding(true)}>Set a budget</Button>
      </div>

      {rows.length ? (
        <div className="sc-budget-grid">
          {rows.map((r) => {
            const pct = r.amount ? (r.spent / r.amount) * 100 : 0;
            const over = pct > 100;
            const tone = over ? "neg" : pct > 80 ? "warn" : "accent";
            return (
              <Card key={r.cat} className="sc-budget-card">
                <div className="sc-budget-head">
                  <span className="sc-budget-cat">{r.cat}</span>
                  <IconButton icon={Trash2} title="Remove" danger onClick={() => mutate.removeBudget(r.cat)} />
                </div>
                <div className="sc-budget-figs">
                  <span className={cx("sc-budget-spent", over && "sc-tone-neg")}>{fmt0(r.spent)}</span>
                  <span className="sc-budget-of">of {fmt0(r.amount)}</span>
                </div>
                <ProgressBar pct={pct} tone={tone} />
                <div className="sc-budget-foot">
                  {over ? (
                    <span className="sc-tone-neg sc-budget-alert"><AlertTriangle size={13} /> {fmt0(r.spent - r.amount)} over</span>
                  ) : (
                    <span className="sc-muted">{fmt0(r.amount - r.spent)} left</span>
                  )}
                  <span className="sc-muted">{Math.round(pct)}%</span>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card><EmptyState icon={Target} title="No budgets set" body="Set a monthly limit for any category and track it against your real spending."
          action={<Button icon={Plus} onClick={() => setAdding(true)}>Set a budget</Button>} /></Card>
      )}

      {adding && (
        <Modal title="Set a monthly budget" onClose={() => setAdding(false)}>
          <RecordForm
            schema={[
              { name: "cat", label: "Category", type: "select", options: cats, required: true },
              { name: "amount", label: "Monthly limit", type: "number", prefix: CUR, required: true },
            ]}
            onSave={(v) => { mutate.setBudget(v.cat, num(v.amount)); setAdding(false); }}
            onClose={() => setAdding(false)} saveLabel="Set budget" />
        </Modal>
      )}
    </div>
  );
}

/* ---- Bills ---- */
function Bills({ data, t, mutate }) {
  const [editing, setEditing] = useState(null);
  const monthlyTotal = sum(data.bills, (b) => b.amount);
  const today = new Date();
  const list = [...data.bills].map((b) => {
    let d = new Date(today.getFullYear(), today.getMonth(), b.dueDay || 1);
    if (d < new Date(today.getFullYear(), today.getMonth(), today.getDate())) d = new Date(today.getFullYear(), today.getMonth() + 1, b.dueDay || 1);
    const days = Math.ceil((d - today) / 86400000);
    return { ...b, next: d, days };
  }).sort((a, b) => a.next - b.next);

  const save = (vals) => {
    if (editing === "new") mutate.addBill({ id: uid(), ...vals });
    else mutate.updateBill(editing.id, vals);
    setEditing(null);
  };

  return (
    <div className="sc-stack">
      <div className="sc-grid sc-grid-stats">
        <StatCard label="Monthly total" value={fmt0(monthlyTotal)} icon={CalendarDays} />
        <StatCard label="Yearly total" value={fmt0(monthlyTotal * 12)} icon={Receipt} />
        <StatCard label="Active bills" value={data.bills.length} icon={Coins} />
        <StatCard label="Next due" value={list[0] ? list[0].next.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) : "—"} sub={list[0]?.name} icon={CalendarDays} tone="gold" />
      </div>

      <div className="sc-toolbar">
        <h3 className="sc-toolbar-title">Bills & subscriptions</h3>
        <div className="sc-toolbar-spacer" />
        <Button icon={Plus} onClick={() => setEditing("new")}>Add bill</Button>
      </div>

      {list.length ? (
        <Card pad={false}>
          <div className="sc-table-wrap">
            <table className="sc-table">
              <thead><tr><th>Bill</th><th>Category</th><th>Next due</th><th>In</th><th className="sc-num">Amount</th><th></th></tr></thead>
              <tbody>
                {list.map((b) => (
                  <tr key={b.id}>
                    <td className="sc-strong">{b.name}</td>
                    <td><Pill>{b.category || "—"}</Pill></td>
                    <td className="sc-nowrap">{b.next.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</td>
                    <td><Pill tone={b.days <= 5 ? "gold" : undefined}>{b.days}d</Pill></td>
                    <td className="sc-num">{fmt(b.amount)}</td>
                    <td className="sc-row-actions">
                      <IconButton icon={Pencil} title="Edit" onClick={() => setEditing(b)} />
                      <IconButton icon={Trash2} title="Delete" danger onClick={() => mutate.removeBill(b.id)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card><EmptyState icon={CalendarDays} title="No bills tracked" body="Add Netflix, broadband, insurance and other recurring payments."
          action={<Button icon={Plus} onClick={() => setEditing("new")}>Add bill</Button>} /></Card>
      )}

      {editing && (
        <Modal title={`${editing === "new" ? "Add" : "Edit"} bill`} onClose={() => setEditing(null)}>
          <RecordForm
            schema={[
              { name: "name", label: "Name", type: "text", required: true, placeholder: "Netflix" },
              { name: "amount", label: "Amount", type: "number", prefix: CUR, required: true },
              { name: "dueDay", label: "Due day of month", type: "number", placeholder: "1–31", required: true },
              { name: "category", label: "Category", type: "select", options: [...DEFAULT_EXPENSE_CATEGORIES, ...data.customExpenseCategories] },
            ]}
            initial={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />
        </Modal>
      )}
    </div>
  );
}

/* ---- Goals ---- */
function Goals({ data, t, mutate }) {
  const [editing, setEditing] = useState(null);
  const [contrib, setContrib] = useState(null);

  const save = (vals) => {
    if (editing === "new") mutate.addGoal({ id: uid(), saved: num(vals.saved), ...vals });
    else mutate.updateGoal(editing.id, vals);
    setEditing(null);
  };

  return (
    <div className="sc-stack">
      <div className="sc-toolbar">
        <h3 className="sc-toolbar-title">Savings goals</h3>
        <div className="sc-toolbar-spacer" />
        <Button icon={Plus} onClick={() => setEditing("new")}>New goal</Button>
      </div>

      {data.goals.length ? (
        <div className="sc-goal-grid">
          {data.goals.map((g) => {
            const pct = g.target ? (num(g.saved) / num(g.target)) * 100 : 0;
            const remaining = num(g.target) - num(g.saved);
            const done = pct >= 100;
            return (
              <Card key={g.id} className="sc-goal-card">
                <div className="sc-goal-head">
                  <div>
                    <span className="sc-goal-name">{g.name}</span>
                    {g.deadline && <span className="sc-goal-deadline">by {fmtDate(g.deadline)}</span>}
                  </div>
                  <div className="sc-row-actions">
                    <IconButton icon={Pencil} title="Edit" onClick={() => setEditing(g)} />
                    <IconButton icon={Trash2} title="Delete" danger onClick={() => mutate.removeGoal(g.id)} />
                  </div>
                </div>
                <div className="sc-goal-figs">
                  <span className="sc-goal-saved">{fmt0(g.saved)}</span>
                  <span className="sc-goal-target">/ {fmt0(g.target)}</span>
                  {done && <Pill tone="pos">Reached</Pill>}
                </div>
                <ProgressBar pct={pct} tone={done ? "pos" : "accent"} />
                <div className="sc-goal-foot">
                  <span className="sc-muted">{done ? "Goal reached" : fmt0(remaining) + " to go"}</span>
                  <span className="sc-muted">{Math.round(pct)}%</span>
                </div>
                <Button size="sm" variant="soft" icon={Plus} onClick={() => setContrib(g)} className="sc-goal-add">Add funds</Button>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card><EmptyState icon={Target} title="No goals yet" body="Set targets like an emergency fund, a deposit, or a holiday."
          action={<Button icon={Plus} onClick={() => setEditing("new")}>New goal</Button>} /></Card>
      )}

      {editing && (
        <Modal title={`${editing === "new" ? "New" : "Edit"} goal`} onClose={() => setEditing(null)}>
          <RecordForm
            schema={[
              { name: "name", label: "Goal name", type: "text", required: true, placeholder: "House deposit" },
              { name: "target", label: "Target amount", type: "number", prefix: CUR, required: true },
              { name: "saved", label: "Saved so far", type: "number", prefix: CUR },
              { name: "deadline", label: "Target date", type: "date" },
            ]}
            initial={editing === "new" ? null : editing} onSave={save} onClose={() => setEditing(null)} />
        </Modal>
      )}

      {contrib && (
        <Modal title={`Add funds — ${contrib.name}`} onClose={() => setContrib(null)}>
          <RecordForm
            schema={[{ name: "amount", label: "Amount to add", type: "number", prefix: CUR, required: true }]}
            onSave={(v) => { mutate.updateGoal(contrib.id, { saved: num(contrib.saved) + num(v.amount) }); setContrib(null); }}
            onClose={() => setContrib(null)} saveLabel="Add funds" />
        </Modal>
      )}
    </div>
  );
}

/* ---- Settings / Data ---- */
function SettingsView({ data, t, theme, setTheme, replaceAll }) {
  const fileRef = useRef(null);

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    downloadBlob(blob, `sterling-backup-${todayISO()}.json`);
  };
  const exportCSV = (kind) => {
    const rows = kind === "income" ? data.income : data.expenses;
    const cols = kind === "income" ? ["date", "amount", "category", "source", "method", "notes"] : ["date", "amount", "category", "merchant", "method", "notes"];
    const csv = [cols.join(",")].concat(rows.map((r) => cols.map((c) => `"${String(r[c] ?? "").replace(/"/g, '""')}"`).join(","))).join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv" }), `sterling-${kind}-${todayISO()}.csv`);
  };
  const importJSON = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(r.result);
        if (parsed && parsed.investments) replaceAll({ ...parsed, _sample: false });
        else alert("That file doesn't look like a Sterling backup.");
      } catch { alert("Could not read that file."); }
    };
    r.readAsText(f);
    e.target.value = "";
  };

  return (
    <div className="sc-stack">
      <Card>
        <div className="sc-card-head"><h3>Appearance</h3></div>
        <div className="sc-set-row">
          <div><div className="sc-set-label">Theme</div><div className="sc-muted">Switch between light and dark.</div></div>
          <div className="sc-segment">
            <button className={cx("sc-seg-btn", theme === "light" && "sc-seg-active")} onClick={() => setTheme("light")}><Sun size={14} /> Light</button>
            <button className={cx("sc-seg-btn", theme === "dark" && "sc-seg-active")} onClick={() => setTheme("dark")}><Moon size={14} /> Dark</button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="sc-card-head"><h3>Data & backups</h3></div>
        <div className="sc-set-row">
          <div><div className="sc-set-label">Export everything</div><div className="sc-muted">Full JSON backup you can re-import later.</div></div>
          <Button variant="soft" icon={Download} onClick={exportJSON}>Backup (JSON)</Button>
        </div>
        <div className="sc-set-row">
          <div><div className="sc-set-label">Export transactions</div><div className="sc-muted">Spreadsheet-ready CSV files.</div></div>
          <div className="sc-set-actions">
            <Button variant="ghost" size="sm" icon={Download} onClick={() => exportCSV("income")}>Income CSV</Button>
            <Button variant="ghost" size="sm" icon={Download} onClick={() => exportCSV("expenses")}>Expenses CSV</Button>
          </div>
        </div>
        <div className="sc-set-row">
          <div><div className="sc-set-label">Restore from backup</div><div className="sc-muted">Replaces all current data with a JSON backup.</div></div>
          <Button variant="soft" icon={Upload} onClick={() => fileRef.current?.click()}>Import JSON</Button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={importJSON} />
        </div>
      </Card>

      <Card>
        <div className="sc-card-head"><h3>Reset</h3></div>
        <div className="sc-set-row">
          <div><div className="sc-set-label">Load sample data</div><div className="sc-muted">Replace everything with a demo dataset.</div></div>
          <Button variant="ghost" icon={RotateCcw} onClick={() => { if (confirm("Replace all current data with sample data?")) replaceAll(sampleData()); }}>Load sample</Button>
        </div>
        <div className="sc-set-row">
          <div><div className="sc-set-label sc-tone-neg">Clear all data</div><div className="sc-muted">Start fresh. This cannot be undone.</div></div>
          <Button variant="danger" icon={Trash2} onClick={() => { if (confirm("Delete all data and start fresh?")) replaceAll(emptyData()); }}>Clear all</Button>
        </div>
      </Card>

      <div className="sc-footnote">Your data is stored privately on your account and persists between sessions. Sterling never shares it.</div>
    </div>
  );
}
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ============================================================================
   App shell
   ========================================================================== */
const NAV = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "income", label: "Income", icon: TrendingUp },
  { key: "expenses", label: "Expenses", icon: TrendingDown },
  { key: "investments", label: "Investments", icon: PiggyBank },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
  { key: "budgets", label: "Budgets", icon: Target },
  { key: "bills", label: "Bills", icon: CalendarDays },
  { key: "goals", label: "Goals", icon: Compass },
  { key: "settings", label: "Settings", icon: SettingsIcon },
];

export default function App() {
  const [data, setData] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState("dashboard");
  const [navOpen, setNavOpen] = useState(false);
  const saveTimer = useRef(null);

  // load
  useEffect(() => {
    let live = true;
    (async () => {
      const s = await loadState();
      if (!live) return;
      setData(s && s.investments ? s : sampleData());
      setLoaded(true);
    })();
    return () => { live = false; };
  }, []);

  // persist (debounced)
  useEffect(() => {
    if (!loaded || !data) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveState(data), 300);
  }, [data, loaded]);

  const theme = data?.settings?.theme || "dark";
  const t = useTheme(theme);
  const setTheme = (th) => setData((d) => ({ ...d, settings: { ...d.settings, theme: th } }));

  // mutation helpers
  const mutate = useMemo(() => ({
    add: (kind, rec) => setData((d) => ({ ...d, [kind]: [rec, ...d[kind]], _sample: false })),
    update: (kind, id, vals) => setData((d) => ({ ...d, [kind]: d[kind].map((x) => x.id === id ? { ...x, ...vals } : x) })),
    remove: (kind, id) => setData((d) => ({ ...d, [kind]: d[kind].filter((x) => x.id !== id) })),
    addInvest: (type, rec) => setData((d) => ({ ...d, investments: { ...d.investments, [type]: [rec, ...d.investments[type]] }, _sample: false })),
    updateInvest: (type, id, vals) => setData((d) => ({ ...d, investments: { ...d.investments, [type]: d.investments[type].map((x) => x.id === id ? { ...x, ...vals } : x) } })),
    removeInvest: (type, id) => setData((d) => ({ ...d, investments: { ...d.investments, [type]: d.investments[type].filter((x) => x.id !== id) } })),
    setBudget: (cat, amt) => setData((d) => ({ ...d, budgets: { ...d.budgets, [cat]: amt } })),
    removeBudget: (cat) => setData((d) => { const b = { ...d.budgets }; delete b[cat]; return { ...d, budgets: b }; }),
    addBill: (rec) => setData((d) => ({ ...d, bills: [...d.bills, rec], _sample: false })),
    updateBill: (id, vals) => setData((d) => ({ ...d, bills: d.bills.map((x) => x.id === id ? { ...x, ...vals } : x) })),
    removeBill: (id) => setData((d) => ({ ...d, bills: d.bills.filter((x) => x.id !== id) })),
    addGoal: (rec) => setData((d) => ({ ...d, goals: [...d.goals, rec], _sample: false })),
    updateGoal: (id, vals) => setData((d) => ({ ...d, goals: d.goals.map((x) => x.id === id ? { ...x, ...vals } : x) })),
    removeGoal: (id) => setData((d) => ({ ...d, goals: d.goals.filter((x) => x.id !== id) })),
  }), []);

  const addCustomCat = (c) => setData((d) => d.customExpenseCategories.includes(c) ? d : ({ ...d, customExpenseCategories: [...d.customExpenseCategories, c] }));
  const replaceAll = (next) => setData(next);

  const cssVars = {
    "--bg": t.bg, "--surface": t.surface, "--surface2": t.surface2, "--inset": t.inset,
    "--ink": t.ink, "--muted": t.muted, "--faint": t.faint, "--border": t.border,
    "--accent": t.accent, "--accentSoft": t.accentSoft, "--gold": t.gold,
    "--danger": t.danger, "--positive": t.positive, "--shadow": t.shadow,
  };

  if (!loaded || !data) {
    return <div style={{ ...cssVars, background: t.bg, color: t.muted, minHeight: 420, display: "grid", placeItems: "center", fontFamily: "Inter, system-ui, sans-serif" }}>Loading your finances…</div>;
  }

  const go = (v) => { setView(v); setNavOpen(false); };
  const current = NAV.find((n) => n.key === view);

  return (
    <div className="sc-root" style={cssVars}>
      <style>{STYLES}</style>

      {/* Sidebar */}
      <aside className={cx("sc-sidebar", navOpen && "sc-sidebar-open")}>
        <div className="sc-brand">
          <span className="sc-brand-mark"><Compass size={20} strokeWidth={2.2} /></span>
          <div className="sc-brand-text"><span className="sc-brand-name">Sterling</span><span className="sc-brand-tag">Personal finance</span></div>
        </div>
        <nav className="sc-nav">
          {NAV.map((n) => (
            <button key={n.key} className={cx("sc-navitem", view === n.key && "sc-navitem-active")} onClick={() => go(n.key)}>
              <n.icon size={18} strokeWidth={2} /><span>{n.label}</span>
            </button>
          ))}
        </nav>
        {data._sample && <div className="sc-sample-note">Showing sample data — clear it in Settings when you're ready.</div>}
      </aside>
      {navOpen && <div className="sc-scrim" onClick={() => setNavOpen(false)} />}

      {/* Main */}
      <main className="sc-main">
        <header className="sc-topbar">
          <button className="sc-burger" onClick={() => setNavOpen(true)} aria-label="Menu"><Menu size={20} /></button>
          <div className="sc-topbar-title"><current.icon size={18} strokeWidth={2.1} /><h1>{current.label}</h1></div>
          <div className="sc-topbar-right">
            <IconButton icon={theme === "dark" ? Sun : Moon} title="Toggle theme" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} />
            <AccountButton />
          </div>
        </header>
        <div className="sc-content">
          {view === "dashboard" && <Dashboard data={data} t={t} go={go} />}
          {view === "income" && <TransactionsView kind="income" data={data} t={t} mutate={mutate} customCats={data.customExpenseCategories} addCustomCat={addCustomCat} />}
          {view === "expenses" && <TransactionsView kind="expenses" data={data} t={t} mutate={mutate} customCats={data.customExpenseCategories} addCustomCat={addCustomCat} />}
          {view === "investments" && <InvestmentsView data={data} t={t} mutate={mutate} />}
          {view === "analytics" && <Analytics data={data} t={t} />}
          {view === "budgets" && <Budgets data={data} t={t} mutate={mutate} />}
          {view === "bills" && <Bills data={data} t={t} mutate={mutate} />}
          {view === "goals" && <Goals data={data} t={t} mutate={mutate} />}
          {view === "settings" && <SettingsView data={data} t={t} theme={theme} setTheme={setTheme} replaceAll={replaceAll} />}
        </div>
      </main>
    </div>
  );
}

/* ============================================================================
   Styles
   ========================================================================== */
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;450;500;600;700&display=swap');

* { box-sizing: border-box; }
.sc-root { display: flex; min-height: 640px; background: var(--bg); color: var(--ink);
  font-family: 'Inter', system-ui, -apple-system, sans-serif; font-size: 14px; line-height: 1.5;
  -webkit-font-smoothing: antialiased; }
.sc-root button { font-family: inherit; cursor: pointer; }
.sc-root h1,.sc-root h3 { margin: 0; }
.sc-num, .sc-stat-value, .sc-hero-figure, td.sc-num { font-variant-numeric: tabular-nums; }

/* Sidebar */
.sc-sidebar { width: 244px; flex-shrink: 0; background: var(--surface); border-right: 1px solid var(--border);
  display: flex; flex-direction: column; padding: 20px 14px; gap: 8px; position: sticky; top: 0; height: 100vh; }
.sc-brand { display: flex; align-items: center; gap: 11px; padding: 6px 8px 16px; }
.sc-brand-mark { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center;
  background: linear-gradient(150deg, var(--accent), color-mix(in srgb, var(--accent) 55%, var(--gold))); color: #fff; box-shadow: var(--shadow); }
.sc-brand-text { display: flex; flex-direction: column; line-height: 1.1; }
.sc-brand-name { font-family: 'Fraunces', serif; font-size: 20px; font-weight: 600; letter-spacing: -.01em; }
.sc-brand-tag { font-size: 11px; color: var(--faint); letter-spacing: .04em; text-transform: uppercase; margin-top: 3px; }
.sc-nav { display: flex; flex-direction: column; gap: 2px; }
.sc-navitem { display: flex; align-items: center; gap: 11px; padding: 9px 11px; border: none; background: none;
  color: var(--muted); border-radius: 9px; font-size: 13.5px; font-weight: 500; text-align: left; transition: background .12s, color .12s; }
.sc-navitem:hover { background: var(--inset); color: var(--ink); }
.sc-navitem-active { background: var(--accentSoft); color: var(--accent); }
.sc-navitem:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.sc-sample-note { margin-top: auto; font-size: 11.5px; color: var(--faint); background: var(--inset); border-radius: 9px; padding: 10px 11px; line-height: 1.45; }
.sc-scrim { display: none; }

/* Main */
.sc-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.sc-topbar { position: sticky; top: 0; z-index: 5; display: flex; align-items: center; gap: 12px;
  padding: 14px 24px; background: color-mix(in srgb, var(--bg) 82%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--border); }
.sc-topbar-title { display: flex; align-items: center; gap: 9px; color: var(--ink); }
.sc-topbar-title h1 { font-size: 17px; font-weight: 600; letter-spacing: -.01em; }
.sc-topbar-right { margin-left: auto; display: flex; align-items: center; gap: 6px; }
.sc-burger { display: none; border: none; background: none; color: var(--ink); padding: 4px; border-radius: 8px; }
.sc-content { padding: 24px; max-width: 1180px; width: 100%; margin: 0 auto; }
.sc-stack { display: flex; flex-direction: column; gap: 18px; }

/* Cards */
.sc-card { background: var(--surface); border: 1px solid var(--border); border-radius: 15px; box-shadow: var(--shadow); }
.sc-card-pad { padding: 18px; }
.sc-card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.sc-card-head h3 { font-size: 14.5px; font-weight: 600; letter-spacing: -.01em; }
.sc-card-head-sub { font-size: 12px; color: var(--faint); }
.sc-link { border: none; background: none; color: var(--accent); font-size: 12.5px; font-weight: 600; }

/* Grids */
.sc-grid { display: grid; gap: 16px; }
.sc-grid-stats { grid-template-columns: repeat(auto-fit, minmax(168px, 1fr)); }
.sc-grid-2 { grid-template-columns: 1fr 1fr; }

/* Stat card */
.sc-stat { padding: 16px; }
.sc-stat-top { display: flex; align-items: center; justify-content: space-between; }
.sc-stat-label { font-size: 12px; color: var(--muted); font-weight: 500; }
.sc-stat-ic { color: var(--faint); width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: var(--inset); }
.sc-stat-value { font-size: 23px; font-weight: 600; letter-spacing: -.02em; margin-top: 12px; }
.sc-stat-sub { font-size: 11.5px; color: var(--faint); margin-top: 4px; }
.sc-tone-pos { color: var(--positive) !important; }
.sc-tone-neg { color: var(--danger) !important; }
.sc-tone-gold { color: var(--gold) !important; }
.sc-stat-ic.sc-tone-pos { background: color-mix(in srgb, var(--positive) 13%, transparent); }
.sc-stat-ic.sc-tone-neg { background: color-mix(in srgb, var(--danger) 13%, transparent); }
.sc-stat-ic.sc-tone-gold { background: color-mix(in srgb, var(--gold) 14%, transparent); }

/* Hero */
.sc-hero { display: flex; align-items: stretch; gap: 24px; padding: 24px 26px;
  background: linear-gradient(135deg, var(--surface) 60%, color-mix(in srgb, var(--accent) 7%, var(--surface))); }
.sc-hero-main { display: flex; flex-direction: column; justify-content: center; }
.sc-hero-eyebrow { font-size: 11.5px; letter-spacing: .08em; text-transform: uppercase; color: var(--faint); font-weight: 600; }
.sc-hero-figure { font-family: 'Fraunces', serif; font-size: 46px; font-weight: 500; letter-spacing: -.02em; margin: 6px 0 12px; line-height: 1; }
.sc-hero-sub { display: flex; gap: 8px; flex-wrap: wrap; }
.sc-hero-spark { flex: 1; min-width: 180px; display: flex; flex-direction: column; justify-content: flex-end; }
.sc-hero-spark-label { font-size: 11px; color: var(--faint); text-align: right; margin-top: 4px; }

/* Pills */
.sc-pill { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 600; padding: 3px 9px;
  border-radius: 999px; background: var(--inset); color: var(--muted); white-space: nowrap; }
.sc-pill-pos { background: color-mix(in srgb, var(--positive) 14%, transparent); color: var(--positive); }
.sc-pill-neg { background: color-mix(in srgb, var(--danger) 14%, transparent); color: var(--danger); }
.sc-pill-gold { background: color-mix(in srgb, var(--gold) 16%, transparent); color: var(--gold); }

/* Buttons */
.sc-btn { display: inline-flex; align-items: center; gap: 7px; border: 1px solid transparent; border-radius: 10px;
  font-weight: 600; font-size: 13px; padding: 9px 14px; transition: filter .12s, background .12s, border-color .12s; white-space: nowrap; }
.sc-btn-sm { padding: 7px 11px; font-size: 12.5px; border-radius: 9px; }
.sc-btn-primary { background: var(--accent); color: #fff; }
.sc-btn-primary:hover { filter: brightness(1.07); }
.sc-btn-soft { background: var(--accentSoft); color: var(--accent); }
.sc-btn-soft:hover { background: color-mix(in srgb, var(--accent) 20%, transparent); }
.sc-btn-ghost { background: var(--surface); border-color: var(--border); color: var(--ink); }
.sc-btn-ghost:hover { background: var(--inset); }
.sc-btn-danger { background: color-mix(in srgb, var(--danger) 14%, transparent); color: var(--danger); }
.sc-btn-danger:hover { background: var(--danger); color: #fff; }
.sc-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.sc-iconbtn { border: 1px solid transparent; background: none; color: var(--muted); width: 30px; height: 30px;
  border-radius: 8px; display: grid; place-items: center; transition: background .12s, color .12s; }
.sc-iconbtn:hover { background: var(--inset); color: var(--ink); }
.sc-iconbtn-danger:hover { background: color-mix(in srgb, var(--danger) 14%, transparent); color: var(--danger); }
.sc-iconbtn:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }

/* Toolbar */
.sc-toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.sc-toolbar-title { font-size: 15px; font-weight: 600; }
.sc-toolbar-spacer { flex: 1; }
.sc-search { display: flex; align-items: center; gap: 8px; background: var(--surface); border: 1px solid var(--border);
  border-radius: 10px; padding: 0 11px; color: var(--faint); min-width: 200px; }
.sc-search input { border: none; background: none; outline: none; color: var(--ink); padding: 9px 0; font-size: 13px; width: 100%; }
.sc-total-chip { font-size: 12.5px; color: var(--muted); }
.sc-total-chip strong { color: var(--ink); }
.sc-addcat { display: flex; gap: 8px; }
.sc-addcat input { flex: 1; max-width: 320px; }

/* Inputs (shared) */
.sc-root input, .sc-root select, .sc-root textarea { background: var(--surface); border: 1px solid var(--border);
  border-radius: 9px; padding: 9px 11px; color: var(--ink); font-size: 13px; outline: none; transition: border-color .12s, box-shadow .12s; width: 100%; }
.sc-root input:focus, .sc-root select:focus, .sc-root textarea:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accentSoft); }
.sc-root textarea { resize: vertical; font-family: inherit; }
.sc-select-sm { width: auto; min-width: 130px; }
.sc-input-err { border-color: var(--danger) !important; }

/* Segment / tabs */
.sc-segment { display: inline-flex; background: var(--inset); border-radius: 10px; padding: 3px; gap: 2px; }
.sc-seg-btn { display: inline-flex; align-items: center; gap: 5px; border: none; background: none; color: var(--muted);
  font-size: 12.5px; font-weight: 600; padding: 6px 12px; border-radius: 8px; }
.sc-seg-active { background: var(--surface); color: var(--ink); box-shadow: var(--shadow); }

/* Table */
.sc-table-wrap { overflow-x: auto; }
.sc-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.sc-table th { text-align: left; font-size: 11px; letter-spacing: .04em; text-transform: uppercase; color: var(--faint);
  font-weight: 600; padding: 12px 16px; border-bottom: 1px solid var(--border); }
.sc-table td { padding: 12px 16px; border-bottom: 1px solid var(--border); vertical-align: middle; }
.sc-table tr:last-child td { border-bottom: none; }
.sc-table tbody tr:hover { background: var(--surface2); }
.sc-table .sc-num { text-align: right; font-weight: 600; }
.sc-table th.sc-num { text-align: right; }
.sc-nowrap { white-space: nowrap; color: var(--muted); }
.sc-strong { font-weight: 600; }
.sc-muted-cell { color: var(--muted); }
.sc-note { display: block; font-size: 11.5px; color: var(--faint); margin-top: 2px; }
.sc-row-actions { display: flex; gap: 2px; justify-content: flex-end; }

/* Txn list */
.sc-txn-list { display: flex; flex-direction: column; }
.sc-txn { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border); }
.sc-txn:last-child { border-bottom: none; }
.sc-txn-ic { width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; background: var(--inset); flex-shrink: 0; }
.sc-txn-ic.sc-tone-pos { background: color-mix(in srgb, var(--positive) 13%, transparent); }
.sc-txn-ic.sc-tone-neg { background: color-mix(in srgb, var(--danger) 13%, transparent); }
.sc-txn-ic.sc-tone-gold { background: color-mix(in srgb, var(--gold) 14%, transparent); color: var(--gold); }
.sc-txn-main { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.sc-txn-name { font-weight: 600; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-txn-meta { font-size: 11.5px; color: var(--faint); }
.sc-txn-amt { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }

/* Pie + legend */
.sc-pie-row { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.sc-legend { flex: 1; min-width: 160px; display: flex; flex-direction: column; gap: 7px; }
.sc-legend-row { display: flex; align-items: center; gap: 9px; font-size: 12.5px; }
.sc-legend-dot { width: 9px; height: 9px; border-radius: 3px; flex-shrink: 0; }
.sc-legend-name { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-legend-val { margin-left: auto; font-weight: 600; font-variant-numeric: tabular-nums; }

/* Tabs (investments) */
.sc-tabs { display: flex; gap: 2px; padding: 6px 8px; border-bottom: 1px solid var(--border); overflow-x: auto; }
.sc-tab { display: inline-flex; align-items: center; gap: 7px; border: none; background: none; color: var(--muted);
  font-size: 13px; font-weight: 600; padding: 8px 13px; border-radius: 9px; white-space: nowrap; }
.sc-tab:hover { background: var(--inset); color: var(--ink); }
.sc-tab-active { background: var(--accentSoft); color: var(--accent); }
.sc-tab-count { font-size: 11px; background: var(--inset); color: var(--faint); border-radius: 999px; padding: 1px 7px; }
.sc-tab-active .sc-tab-count { background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent); }
.sc-tab-panel { padding: 18px; }
.sc-panel-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.sc-panel-title { font-weight: 600; font-size: 14px; }
.sc-invest-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.sc-invest-card { background: var(--surface2); border: 1px solid var(--border); border-radius: 12px; padding: 14px; }
.sc-invest-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.sc-invest-name { font-weight: 600; font-size: 13.5px; }
.sc-invest-value { font-size: 21px; font-weight: 600; letter-spacing: -.01em; margin: 8px 0 4px; font-variant-numeric: tabular-nums; }
.sc-invest-meta { font-size: 11.5px; color: var(--faint); line-height: 1.45; }

/* Budgets */
.sc-budget-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 14px; }
.sc-budget-card { padding: 16px; }
.sc-budget-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.sc-budget-cat { font-weight: 600; font-size: 13.5px; }
.sc-budget-figs { display: flex; align-items: baseline; gap: 6px; margin-bottom: 10px; }
.sc-budget-spent { font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; }
.sc-budget-of { font-size: 12px; color: var(--faint); }
.sc-budget-foot { display: flex; justify-content: space-between; font-size: 12px; margin-top: 8px; }
.sc-budget-alert { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; }

/* Progress */
.sc-prog { height: 8px; border-radius: 999px; background: var(--inset); overflow: hidden; }
.sc-prog-fill { height: 100%; border-radius: 999px; transition: width .35s ease; }
.sc-fill-accent { background: var(--accent); }
.sc-fill-pos { background: var(--positive); }
.sc-fill-warn { background: var(--gold); }
.sc-fill-neg { background: var(--danger); }

/* Goals */
.sc-goal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
.sc-goal-card { padding: 18px; display: flex; flex-direction: column; }
.sc-goal-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
.sc-goal-name { font-weight: 600; font-size: 14.5px; display: block; }
.sc-goal-deadline { font-size: 11.5px; color: var(--faint); }
.sc-goal-figs { display: flex; align-items: baseline; gap: 7px; margin-bottom: 10px; flex-wrap: wrap; }
.sc-goal-saved { font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; }
.sc-goal-target { font-size: 13px; color: var(--faint); }
.sc-goal-foot { display: flex; justify-content: space-between; font-size: 12px; margin-top: 9px; }
.sc-goal-add { margin-top: 14px; align-self: flex-start; }

/* Settings */
.sc-set-row { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
.sc-set-row:last-child { border-bottom: none; }
.sc-set-row > div:first-child { flex: 1; min-width: 200px; }
.sc-set-label { font-weight: 600; font-size: 13.5px; }
.sc-set-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.sc-muted { color: var(--muted); font-size: 12.5px; }
.sc-footnote { text-align: center; font-size: 11.5px; color: var(--faint); padding: 4px; }

/* Empty */
.sc-empty { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; padding: 30px 16px; }
.sc-empty-ic { width: 52px; height: 52px; border-radius: 14px; background: var(--inset); color: var(--faint); display: grid; place-items: center; }
.sc-empty-title { font-weight: 600; font-size: 14px; }
.sc-empty-body { font-size: 12.5px; color: var(--muted); max-width: 280px; }
.sc-empty > .sc-btn { margin-top: 6px; }

/* Modal */
.sc-overlay { position: fixed; inset: 0; background: rgba(8,12,16,.5); backdrop-filter: blur(3px);
  display: grid; place-items: center; z-index: 50; padding: 20px; }
.sc-modal { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; width: 100%; max-width: 460px;
  box-shadow: 0 20px 60px rgba(0,0,0,.4); max-height: 90vh; display: flex; flex-direction: column; animation: scpop .16s ease; }
.sc-modal-wide { max-width: 720px; }
@keyframes scpop { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: none; } }
.sc-modal-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 18px; border-bottom: 1px solid var(--border); }
.sc-modal-head h3 { font-size: 15px; font-weight: 600; }
.sc-modal-body { padding: 18px; overflow-y: auto; }
.sc-modal-foot { padding: 14px 18px; border-top: 1px solid var(--border); display: flex; justify-content: flex-end; gap: 8px; }
.sc-foot-inline { margin: 18px -18px -18px; }
.sc-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 13px; }
.sc-field { display: flex; flex-direction: column; gap: 5px; }
.sc-field-full { grid-column: 1 / -1; }
.sc-field label { font-size: 12px; font-weight: 600; color: var(--muted); }
.sc-req { color: var(--danger); margin-left: 2px; }
.sc-input-wrap { position: relative; }
.sc-has-prefix .sc-prefix { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--faint); font-size: 13px; }
.sc-has-prefix input { padding-left: 24px; }

/* Responsive */
@media (max-width: 860px) {
  .sc-grid-2 { grid-template-columns: 1fr; }
  .sc-hero { flex-direction: column; }
  .sc-hero-figure { font-size: 38px; }
}
@media (max-width: 720px) {
  .sc-sidebar { position: fixed; left: 0; top: 0; z-index: 40; transform: translateX(-100%); transition: transform .2s ease; }
  .sc-sidebar-open { transform: none; box-shadow: 0 0 60px rgba(0,0,0,.5); }
  .sc-scrim { display: block; position: fixed; inset: 0; background: rgba(0,0,0,.4); z-index: 35; }
  .sc-burger { display: grid; place-items: center; }
  .sc-content { padding: 16px; }
  .sc-form-grid { grid-template-columns: 1fr; }
  .sc-foot-inline { margin: 18px -18px -18px; }
}
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
`;
