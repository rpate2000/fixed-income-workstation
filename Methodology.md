# Quantitative methodology and controls
## Universe and pricing
12 fictional long-only fixed-coupon INR bonds, with risk-free curve nodes at 6M, 1Y, 2Y, 3Y, 5Y, 7Y, 10Y and 15Y. Face values and outputs are in rupee lakh unless specified. Coupon dates are exactly six months apart and valuation is immediately after a coupon date. Zero rates are continuously compounded and linearly interpolated in rate space; the endpoint is held flat outside the curve. Cash flows are discounted by the interpolated zero rate plus a constant issue spread. The additional credit shock applies to corporate bonds only, including bank issues, and does not change the benchmark curve.

## Risk and attribution
DV01 is the positive value-loss convention, computed as half the difference between prices with −1 and +1 bp parallel shifts. CS01 uses the same central bump on corporate spreads. Key-rate DV01 bumps one zero-curve node at a time, letting linear interpolation affect the neighboring cash-flow dates. Its sum approximates parallel DV01; the small central-difference nonlinearity prevents exact equivalence.

- Rates-only contribution = value with shocked curve and base spread minus base value.
- Spread-only contribution = value with base curve and shocked spread minus base value.
- Interaction = combined change minus both isolated changes. All three add exactly to combined P&L before rounding.
- Scenario values are full discounted-cash-flow repricings. Positive scenarios are not trading recommendations, and no probabilities are assigned.

## Controls and BI implementation
Import `portfolio.csv` as a bond dimension (key: id), `curve.csv` as a tenor dimension (key: years), and `scenario_fact.csv` as a fact (key: scenario × id). Add a scenario dimension from distinct names. Do not relate the tenor curve directly to all bonds by maturity: it is a zero-curve input, not a transaction fact. Require one scenario when aggregating PV, P&L, DV01 or CS01. The SQL audit checks coverage uniqueness and attribution closure. The tests also validate the zero-coupon analytic result, shock direction, sovereign credit immunity and key-rate totals.

## What is not modeled
Negative spread shocks are hypothetical uniform shocks and may cross zero for a low-spread issue; the model deliberately has no spread floor. This is not bootstrapped from tradeable instruments. No accrued interest, yield-to-maturity conventions, default cash flows, spread curves, callable bonds, leverage, intraday quotes, market liquidity, carry or roll-down are modeled. Model present value is not executable price or P&L accounting.
