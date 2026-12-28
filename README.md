# <p align="center">Luma ✦ </p>

<p align="center"> Interactive "What-If" Mini-Models & Sanity-Check Studio for students, founders, and everyday investors. </p>

<div align="center">
<a href="https://github.com/Malaikalolz/Luma/graphs/commit-activity"> 
<img src="https://img.shields.io/github/last-commit/Malaikalolz/Luma?color=rgb%28175%2C%2051%2C%20140%29" alt="Last Commit"> 
</a> 
 <a href="https://github.com/stars/Malaikalolz/Luma/"> 
<img src="https://img.shields.io/github/stars/Malaikalolz/Luma?color=prgb%28175%2C%2051%2C%20140%29" alt="GitHub Stars"> 
</a> 
<a href="https://github.com/Malaikalolz/Luma/network/members"> 
<img src="https://img.shields.io/github/forks/Malaikalolz/Luma?color=rgb%28175%2C%2051%2C%20140%29" alt="GitHub Forks"> 
</a> 
<a href="./LICENSE"> 
<img src="https://img.shields.io/github/license/Malaikalolz/Luma?color=rgb%28175%2C%2051%2C%20140%29" alt="License"> 
</a>
</div>
<div align="center">
<a href="https://zdoc.app/de/Malaikalolz/Luma">Deutsch</a> | 
  <a href="https://zdoc.app/es/Malaikalolz/Luma">Español</a> | 
  <a href="https://zdoc.app/fr/Malaikalolz/Luma">Français</a> | 
  <a href="https://zdoc.app/ja/Malaikalolz/Luma">日本語</a> | 
  <a href="https://zdoc.app/ko/Malaikalolz/Luma">한국어</a> | 
  <a href="https://zdoc.app/pt/Malaikalolz/Luma">Português</a> | 
  <a href="https://zdoc.app/ru/Malaikalolz/Luma">Русский</a> | 
  <a href="https://zdoc.app/zh/Malaikalolz/Luma">中文</a>
</div>

<p align="center">
  <img src="https://github.com/user-attachments/assets/754f788a-7e08-406c-b031-d5dc532d4fec" width="290" alt="Logo">
</p>

</div>


## 💡 What is Luma?

Spreadsheets are powerful, but building a complex 'what if' scenario from the ground up is time-consuming, error-prone, and often hides the underlying intuition. The alternative is the consumer calculator, which is of course a very simplistic black box.

**Luma** is in a great spot. It's a fast, transparent, single-screen modeling sandbox that lets you stress-test your key financial decisions in real time. Instead of digging through cells, you can see the key drivers pop up with reactive sliders, instant sensitivity charts, and automated sanity checks to help you spot blind spots before you commit.

---

## ✨ Core "What-If" Templates

Luma ships with 4 pre-built, production-grade micro-models:

### 🏠 1. Rent vs. Buy (Opportunity-Cost Model)
* **The Question:** At what point does owning actually outperform renting once you factor in unrecoverable costs and equity market opportunity?
* **Drivers:** Home price, down payment %, mortgage rate, rent growth, maintenance/tax %, alternative investment return.
* **Output:** Net worth crossover timeline (break-even year), total unrecoverable costs (rent vs. interest/tax/HOA), and monthly cash flow delta.

### 🚀 2. SaaS Runway & Burn (Founder Sandbox)
* **The Question:** How long does our cash last under varying growth, churn, and hiring step-ups—and what triggers "default alive"?
* **Drivers:** Starting cash, monthly burn, current MRR, net growth rate %, gross/net churn, upcoming hire headcount/timing.
* **Output:** Months of runway, default-alive/dead flag, runway exhaustion month, and burn multiple trajectory.

### 📈 3. ETF DCA & Rebalancing (Portfolio Simulator)
* **The Question:** How do rebalancing drift thresholds and periodic contributions affect terminal wealth during market drawdowns?
* **Drivers:** Monthly recurring investment, equity/bond split, target rebalance drift threshold %, expected asset returns, historical volatility stress factor.
* **Output:** Expected CAGR, terminal portfolio value, estimated max drawdown, and count of triggered rebalancing events.

### ⚖️ 4. Debt Payoff vs. Investing (Capital Allocation)
* **The Question:** Should surplus cash go toward paying off high/moderate-interest debt, or into the market?
* **Drivers:** Debt principal, APR, extra monthly payment, expected investment return, marginal tax bracket, risk premium buffer.
* **Output:** Guaranteed interest saved vs. estimated market return, payoff date acceleration delta, and total opportunity cost.

---

## 🧠 Why is Luma Interesting? (The Philosophy)

* **Intuition Over Spreadsheet Sprawl:** Financial modeling isn't about entering 500 hardcoded cells; it's about seeing how variables interact. Luma makes the input-to-consequence relationship visual and immediate.
* **The "Luma Note" Guardrails:** Every template includes live, contextual sanity checks. If you model a 15% annual rental appreciation or a 0% churn SaaS business, Luma gently flags historical outliers or missing variables (like maintenance fees or working capital).
* **Instant Sensitivity Presets:** Toggle between **Base**, **Bull**, and **Bear** conditions with a single click, or drag sliders to see live sensitivity boundaries on the fly.
* **Zero-Server Shareability:** Every slider change serializes directly into the URL query parameters. Send a scenario to a co-founder or peer, and they open the exact model state instantly.

---

## 🛠️ Architecture & Tech Stack

Luma is built to be lightweight, performant, and easily embeddable:

- **Frontend:** React 19 / TypeScript / Tailwind CSS
- **Visuals:** Chart.js or Recharts (optimized for canvas/SVG interactive path updates < 16ms)
- **State Management:** URL-synced parameter serialization (`URLSearchParams` via `Zustand` / custom hook)
- **Math Engine:** Decoupled, unit-tested TypeScript financial utility modules (XIRR, compounding schedules, amortization, and runway matrix calculations)
- **Styling:** Dark slate and charcoal workspace with vivid magenta accents (`#E91E63`) and subtle data grid patterns

## 🏗️ Architecture & Data Flow

Luma uses a unidirectional, zero-latency reactive loop:

┌──────────────────────────────────────────────────────────────┐
│                    URL State (Query Params)                  │
└───────────────▲───────────────────────────────┬──────────────┘
│ Sync                          │ Hydrate
┌───────────────┴───────────────────────────────▼──────────────┐
│                    Zustand Scenario Store                    │
└───────────────▲───────────────────────────────┬──────────────┘
│ Sliders / Presets             │ Input Parameters
┌───────────────┴───────────────────────────────▼──────────────┐
│                     TS Math Engine Module                    │
│     (Amortization, Runway Matrices, Compounding Schedules)   │
└───────────────────────────────────────────────┬──────────────┘
│ Output Arrays & deltas
┌───────────────────────────────────────────────▼──────────────┐
│                        React UI Layer                        │
│         [Chart.js Canvas]   [KPI Cards]   [Luma Notes]       │
└──────────────────────────────────────────────────────────────┘

## 🚨 The "Luma Note" Guardrails (Heuristics Engine)

Luma actively audits model inputs against historical reality and statistical outliers. When inputs enter extreme thresholds, the heuristics engine fires a **Luma Note**:

| Metric / Scenario | Threshold Trigger | Luma Note Warning |
| :--- | :--- | :--- |
| **Rent vs. Buy** | Maintenance < 0.5% | "Warning: 1% rule of thumb ignored. Deferred maintenance may skew your equity breakeven by 3-5 years." |
| **Rent vs. Buy** | House Appreciation > 9% | "Historically abnormal: Sustained 9%+ real estate growth usually lags general market equity returns." |
| **SaaS Runway** | Churn = 0% | "Warning: Perfect retention modeled. Default benchmarks: 1-2% monthly churn for B2B, 3-5% for SMB." |
| **DCA Portfolio** | Equity Allocation = 100% | "High Drawdown Alert: 100% equity exposes this plan to historical peak drawdowns of up to -50%." |
| **Debt vs. Invest** | Debt APR > Market Return | "Guaranteed Return: Paying down X% debt beats average after-tax market yields without equity volatility risk." |

## 🧪 Testing & Validation

All math engine modules require 100% unit test coverage against baseline financial formulas (validated against Excel/Python XIRR and NumPy financial baselines):
