// Pure financial math. No DOM. All rates are annual percentages unless noted.
export type V = Record<string, number>;
export type Fmt = 'usd' | 'pct' | 'mo' | 'x' | 'num';
export interface Kpi { label: string; value: number; fmt: Fmt; up: 1 | -1 | 0; text?: string }
export interface Result {
  series: { name: string; values: number[] }[]; // one point per month, starting at month 0
  mark?: { i: number; label: string };
  kpis: Kpi[];
  score: number; scoreName: string; scoreFmt: Fmt; // metric the tornado measures
  trap: string;
}
export interface Field { k: string; label: string; unit: '$' | '%'; g: 'Drivers' | 'Macro and rates'; d: number; min: number; max: number; step: number }
export interface Template { id: string; name: string; fields: Field[]; bull: V; bear: V; fixed: string; run: (v: V) => Result }

const f = (k: string, label: string, unit: '$' | '%', d: number, min: number, max: number, step: number, g: Field['g'] = 'Drivers'): Field => ({ k, label, unit, d, min, max, step, g });
const M: Field['g'] = 'Macro and rates';
export const pmt = (p: number, apr: number, n: number) => apr ? p * (apr / 1200) / (1 - (1 + apr / 1200) ** -n) : p / n;
const cross = (a: number[], b: number[]) => a.findIndex((x, i) => i > 0 && x >= b[i]);

export function rentVsBuy(v: V): Result {
  const down = v.price * v.down / 100, loan = v.price - down, pay = pmt(loan, v.rate, 360), r = v.ret / 1200;
  let bal = loan, rent = v.rent, home = v.price, renter = down + v.price * .03, owner = 0, cost = 0, first = 0;
  const buy = [home * .94 - bal], rentS = [renter];
  for (let m = 1; m <= 360; m++) {
    const int = bal * v.rate / 1200, up = home * v.upkeep / 1200, own = pay + up;
    bal = Math.max(0, bal - (pay - int));
    owner *= 1 + r; renter *= 1 + r;
    if (own > rent) renter += own - rent; else owner += rent - own; // cheaper side invests the gap
    if (m === 1) first = own - rent;
    if (m <= 120) cost += int + up;
    home *= 1.03 ** (1 / 12);
    if (m % 12 === 0) rent *= 1 + v.rentG / 100;
    buy.push(home * .94 - bal + owner); rentS.push(renter);
  }
  const c = cross(buy, rentS), spread = buy[120] - rentS[120];
  return {
    series: [{ name: 'Buy net worth', values: buy }, { name: 'Rent net worth', values: rentS }],
    mark: c > 0 ? { i: c, label: 'Buying pulls ahead' } : undefined,
    kpis: [
      { label: 'Crossover', value: c > 0 ? c : 361, fmt: 'mo', up: -1, text: c > 0 ? undefined : 'Not in 30 yrs' },
      { label: 'Owning minus rent, month 1', value: first, fmt: 'usd', up: -1 },
      { label: 'Unrecoverable cost of owning, per month', value: cost / 120, fmt: 'usd', up: -1 },
      { label: 'Buy advantage at year 10', value: spread, fmt: 'usd', up: 1 }],
    score: spread, scoreName: 'year-10 buy advantage', scoreFmt: 'usd',
    trap: v.upkeep < 1.5 ? 'Maintenance plus property tax under 1.5% a year is usually too low. Check your local tax bill.' : v.ret < v.rate - 2 ? 'Your investment return sits well below your mortgage rate, which tilts the result toward buying.' : 'Home growth is fixed at 3% a year. If you move within a few years, selling costs (6%) can erase the gain.'
  };
}

export function saas(v: V): Result {
  let cash = v.cash, mrr = v.mrr, exp = v.burn, run = 0, be = 0, nb12 = 0, mrr12 = mrr;
  const c = [cash], rev = [mrr], out = [exp];
  for (let m = 1; m <= 60; m++) {
    if (m % 6 === 0) exp += v.hire;
    mrr *= 1 + (v.growth - v.churn) / 100;
    cash += mrr - exp;
    if (!run && cash < 0) run = m;
    if (!be && !run && mrr >= exp) be = m;
    if (m <= 12) nb12 += Math.max(0, exp - mrr);
    if (m === 12) mrr12 = mrr;
    c.push(cash); rev.push(mrr); out.push(exp);
  }
  const arr = (mrr12 - v.mrr) * 12, mult = arr > 0 ? nb12 / arr : 99;
  return {
    series: [{ name: 'Cash balance', values: c }, { name: 'MRR', values: rev }, { name: 'Monthly expenses', values: out }],
    mark: be ? { i: be, label: 'Breakeven' } : run ? { i: run, label: 'Cash runs out' } : undefined,
    kpis: [
      { label: 'Runway', value: run || 61, fmt: 'mo', up: 1, text: run ? undefined : '60+ months' },
      { label: 'Status', value: be ? 1 : 0, fmt: 'num', up: 0, text: be ? 'Default alive' : 'Default dead' },
      { label: 'Months to breakeven', value: be || 61, fmt: 'mo', up: -1, text: be ? undefined : 'Not reached' },
      { label: 'Burn multiple, next 12 months', value: mult, fmt: 'x', up: -1, text: arr > 0 ? undefined : 'No new ARR' }],
    score: run || 60 + Math.max(0, cash) / 1e6, scoreName: 'runway', scoreFmt: 'mo',
    trap: v.growth - v.churn > 10 ? 'Net growth above 10% a month, held for years, is rare. Try half and see if you survive.' : v.hire === 0 ? 'No hiring step-ups. Flat expenses for five years is unlikely if you plan to grow.' : 'MRR is treated as cash collected. Payment fees, taxes and late invoices are not included.'
  };
}

// Seeded, standardised shocks: same inputs always give the same market path.
function shocks(seed: number, n: number) {
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const z = Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283185 * rnd()));
  const mean = z.reduce((a, b) => a + b) / n, sd = Math.sqrt(z.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  return z.map(x => (x - mean) / sd);
}
const ZE = shocks(42, 240), ZB = shocks(7, 240);

export function etf(v: V): Result {
  const t = v.eq / 100;
  let e = 0, b = 0, idx = 1, peak = 1, dd = 0, count = 0;
  const val = [0], put = [0];
  for (let m = 1; m <= 240; m++) {
    e += v.monthly * t; b += v.monthly * (1 - t);
    const before = e + b;
    e *= Math.max(0, 1 + v.er / 1200 + v.vol / 100 / Math.sqrt(12) * ZE[m - 1]);
    b *= Math.max(0, 1 + v.br / 1200 + .06 / Math.sqrt(12) * ZB[m - 1]);
    const tot = e + b;
    if (before > 0) idx *= tot / before;
    peak = Math.max(peak, idx); dd = Math.max(dd, 1 - idx / peak);
    if (tot > 0 && Math.abs(e / tot - t) * 100 > v.drift) { e = tot * t; b = tot - e; count++; }
    val.push(tot); put.push(v.monthly * m);
  }
  return {
    series: [{ name: 'Portfolio value', values: val }, { name: 'Money put in', values: put }],
    kpis: [
      { label: 'Ending value, 20 years', value: val[240], fmt: 'usd', up: 1 },
      { label: 'CAGR (time-weighted)', value: (idx ** (1 / 20) - 1) * 100, fmt: 'pct', up: 1 },
      { label: 'Max drawdown estimate', value: dd * 100, fmt: 'pct', up: -1 },
      { label: 'Rebalances', value: count, fmt: 'num', up: 0 }],
    score: val[240], scoreName: 'ending value', scoreFmt: 'usd',
    trap: v.er > 8 ? 'An equity return above 8% a year is optimistic for planning. Test 6%.' : 'This is one simulated market path, before fees, taxes and inflation. Real drawdowns can be deeper.'
  };
}

export function debt(v: V): Result {
  const min = v.bal * (v.apr / 1200 + .01), budget = min + v.extra, r = v.ret / 1200;
  const sim = (extra: number) => {
    let d = v.bal, inv = 0, int = 0, done = 0; const net = [-d];
    for (let m = 1; m <= 360; m++) {
      const i = d * v.apr / 1200, paid = Math.min(d + i, min + extra);
      d = Math.max(0, d + i - paid); int += i;
      inv = inv * (1 + r) + budget - paid;
      if (!done && d < .01) done = m;
      net.push(inv - d);
    }
    return { net, int, done: done || 361 };
  };
  const a = sim(v.extra), b = sim(0), n = Math.min(360, b.done), spread = a.net[n] - b.net[n];
  const c = a.net.findIndex((x, i) => i > 0 && i <= n && x > 0);
  return {
    series: [{ name: 'Payoff first: net worth', values: a.net.slice(0, n + 1) }, { name: 'Invest extra: net worth', values: b.net.slice(0, n + 1) }],
    mark: c > 0 ? { i: c, label: 'Net positive' } : undefined,
    kpis: [
      { label: 'Debt-free with extra payments', value: a.done, fmt: 'mo', up: -1 },
      { label: 'Interest saved', value: b.int - a.int, fmt: 'usd', up: 1 },
      { label: 'Payoff-first wealth lead', value: spread, fmt: 'usd', up: 1 },
      { label: 'Pre-tax return needed to match APR', value: v.apr / (1 - v.tax / 100), fmt: 'pct', up: 0 }],
    score: spread, scoreName: 'payoff-first lead', scoreFmt: 'usd',
    trap: v.ret >= v.apr ? 'Investing only wins if the return actually shows up. Paying off debt is a guaranteed result.' : v.ret > 8 ? 'An after-tax return above 8% is optimistic.' : 'Before sending extra to debt, check for an emergency fund and any employer match.'
  };
}

export const TEMPLATES: Template[] = [
  { id: 'rent', name: 'Rent vs. Buy', run: rentVsBuy, fixed: 'Fixed: 30-year loan, home grows 3% a year, 3% buying and 6% selling costs.',
    fields: [f('price', 'Home price', '$', 400000, 50000, 2000000, 5000), f('down', 'Down payment', '%', 20, 0, 100, 1), f('rent', 'Monthly rent today', '$', 2200, 300, 10000, 50), f('upkeep', 'Maintenance and tax, yearly', '%', 2, 0, 6, .1), f('rate', 'Mortgage rate', '%', 6.5, 0, 15, .1, M), f('rentG', 'Rent growth, yearly', '%', 3, -5, 12, .25, M), f('ret', 'Investment return', '%', 6, 0, 15, .25, M)],
    bull: { rentG: 4.5, rate: 5.5, ret: 5 }, bear: { rentG: 1.5, rate: 7.5, ret: 7.5 } },
  { id: 'saas', name: 'SaaS Runway', run: saas, fixed: 'Five-year horizon. Net growth is new growth minus churn (NRR without expansion).',
    fields: [f('cash', 'Cash balance', '$', 750000, 0, 5000000, 10000), f('burn', 'Monthly expenses (gross burn)', '$', 70000, 0, 500000, 1000), f('mrr', 'Starting MRR', '$', 20000, 0, 500000, 1000), f('hire', 'Added expense every 6 months', '$', 5000, 0, 100000, 1000), f('growth', 'New MRR growth, monthly', '%', 10, 0, 30, .5, M), f('churn', 'Churn, monthly', '%', 2, 0, 20, .25, M)],
    bull: { growth: 13, churn: 1.5 }, bear: { growth: 6, churn: 3.5 } },
  { id: 'etf', name: 'ETF DCA + Rebalancing', run: etf, fixed: '20 years, bond volatility 6%, seeded simulation. Rest of the split is bonds.',
    fields: [f('monthly', 'Monthly contribution', '$', 500, 0, 20000, 50), f('eq', 'Equity share', '%', 80, 0, 100, 5), f('drift', 'Rebalance drift threshold', '%', 5, 1, 25, 1), f('er', 'Equity return', '%', 7, -5, 15, .25, M), f('br', 'Bond return', '%', 4, -3, 10, .25, M), f('vol', 'Equity volatility', '%', 16, 0, 40, 1, M)],
    bull: { er: 9, br: 4.5, vol: 13 }, bear: { er: 4, br: 3, vol: 22 } },
  { id: 'debt', name: 'Debt Payoff vs. Investing', run: debt, fixed: 'Minimum payment: first month’s interest plus 1% of the balance, held flat.',
    fields: [f('bal', 'Debt balance', '$', 15000, 100, 500000, 500), f('extra', 'Extra monthly payment', '$', 300, 0, 10000, 25), f('apr', 'APR', '%', 19, 0, 36, .25, M), f('ret', 'After-tax investment return', '%', 6, 0, 15, .25, M), f('tax', 'Tax bracket', '%', 22, 0, 50, 1, M)],
    bull: { ret: 9 }, bear: { ret: 3 } }
];

export function tornado(t: Template, v: V) {
  return t.fields.map(x => {
    const at = (m: number) => t.run({ ...v, [x.k]: Math.min(x.max, Math.max(x.min, v[x.k] * m)) }).score;
    const s = t.run(v).score;
    return { label: x.label, lo: at(.9) - s, hi: at(1.1) - s };
  }).sort((a, b) => Math.abs(b.hi - b.lo) - Math.abs(a.hi - a.lo));
}
