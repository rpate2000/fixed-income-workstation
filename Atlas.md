# Market Data Atlas
The atlas is an independently generated historical universe, separate from the original 12-position what-if book. It contains 1,000 fictional constant-tenor series crossed with 1,500 weekdays: 25 sector × tenor cohorts of 40 series each, with 1.5 million instrument/session records. Dates are simulated on a weekday calendar and do not apply exchange holidays. Identifiers and issuer groups represent templates, not real securities. Constant tenor is maintained by design; no aging, issuance, maturity, actual quotes or trading is modeled.

## Build and verify
```sh
python build_atlas.py
python verify_atlas.py
python -m unittest
```
The first command creates five deterministic gzip partitions of 300,000 records each, the dimension, CSV summary, browser aggregates and SHA-256 manifest. The second reads the entire raw archive: it checks uniqueness at the daily grain, count, checksum, price/yield consistency, and reconciles 46,500 aggregates against the dashboard. Python standard library only. Gzip output bytes can differ by zlib version; validate a published release using its matching manifest.

| Field | Meaning |
|---|---|
| session, instrument_id | Composite fact key. Each scheduled session has 1,000 distinct series. |
| quality | FRESH is generated for this session; STALE uses prior session inputs (first-day flagged records use starting inputs); MISSING has blank quote fields. |
| benchmark_bp, spread_bp, yield_bp | Modeled government reference, additive spread, and sum, all in bp. This spread is not model-derived OAS. |
| modeled_price | Semiannual flat-yield bond price per ₹100. A synthetic quote, not a transaction. |
| coupon_pct, tenor_years, sector | Instrument dimension fields. |
| issuer_group | Fictional grouping label only; not an independent issuer count. |

Dashboard statistics are fresh-only. The percentile uses nearest-rank P90 and the median averages the middle two if needed. No gap-filling into analytical statistics. Credit pulses and seasonality are injected, so the biggest simulated event is not evidence of a real market episode. Government is the zero-spread reference and excluded from the overall corporate series.

## BI deployment
The five gzip files can be loaded into a warehouse table keyed by `(session, instrument_id)`, then joined to the instrument dimension. Apply the checks in `atlas_quality.sql`. Use date and sector/tenor dimensions for slicing. For a lightweight Power BI/Tableau report start with the supplied 37,500-row `daily_cohort.csv`, but do not add or average cohort medians or percentiles to estimate a larger grain. Compute those directly from eligible raw marks. The browser uses precomputed daily cross-sections.
