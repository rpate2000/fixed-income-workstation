# TermStructure · Market Data Atlas
**A Bloomberg-inspired rates and credit analytics project, built on fictional market data.**
 
[Open the live workstation](https://rpate2000.github.io/fixed-income-workstation/) · [Read the methodology](Methodology.md) · [Inspect the preset risk fact](scenario_fact.csv)

![Market Data Atlas preview](preview.webp)

## Market Data Atlas
Explore **1,500,000 synthetic daily mark records** across 1,000 constant-tenor series and 1,500 weekday sessions. Start from the sector-by-maturity map, select an observation date, and trace the chosen cohort across the median and P90 spread series. The snapshot distinguishes fresh, stale and missing quotes. The complete archive ships in five 300,000-row gzip CSVs. The browser uses precomputed aggregates, not a 1.5M-row download on page load.

[Dataset dictionary and rebuild instructions](Atlas.md) · [Manifest](atlas-manifest.json) · [37,500-row cohort CSV](daily_cohort.csv) · [SQL quality checks](atlas_quality.sql)

## The portfolio question
Can a bond book lose money while government yields fall? The **Risk-off** preset does exactly that in this example: **+₹14.56 lakh** from rates, **−₹40.02 lakh** from corporate spread widening, and **−₹0.47 lakh** from interaction, for **−₹25.93 lakh** combined. These are modeled changes, not trades, returns or forecasts.

## What you can do
- **Curve monitor:** inspect eight INR zero-curve nodes and overlay a bear steepener, parallel move or risk-off curve.
- **Stress desk:** adjust the parallel overlay and corporate spreads, then filter the book by sector. The UI reprices each bond, rather than multiplying duration by a large shock.
- **Risk and attribution:** see standalone rates/spread moves and the interaction, plus base DV01, CS01, and key-rate contributions.
- **Position book:** find bonds, sort by loss, sensitivity or value, and export the selected sector with the exact curve and spread shocks.

## Reproduce and audit
```sh
python -m unittest -v
python engine.py
python -m http.server 8080
```
Then open localhost:8080. The standard-library Python engine generates the JavaScript input payload and the scenario fact CSV, which the included [SQL audit](risk_rollup.sql) reconciles by scenario. The browser price engine is written separately for instant repricing. Each CSV uses a documented grain; do not sum base present value across scenarios. See [Methodology](Methodology.md) for assumptions and suggested BI model.

Synthetic curves, fictional issuers and a hypothetical book. Independent portfolio work, not affiliated with Bloomberg. No subscriptions, live market data or real holdings required.
