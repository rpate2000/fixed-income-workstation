# TermStructure · Index Constitution Lab
**A fixed-income benchmark governance case study: explain every constituent change from point-in-time evidence.**

[Open the live rebalance desk](https://rpate2000.github.io/fixed-income-workstation/) · [Index rulebook](Index-Rulebook.md) · [Full decision ledger](index-decisions.csv.gz) · [Data dictionary](Atlas.md)

![Index Constitution Lab preview](preview.webp)

## The question
Which securities qualify for a corporate bond index at a rebalance, and how would operations defend the published list? This edition replaces the earlier stress/replay dashboard with a **constituent eligibility, ranking, weighting and audit workflow**.

The release process reads **1.5 million synthetic market mark records** from five partitions. It applies the index rules to 1,000 fictional instrument series across **69 monthly reviews**, generating **69,000 decision records**. The 32-name book has a published reason for each inclusion or exclusion and a maximum 9% issuer-group target weight.

## Explore
- Pick a release and see the cutoff date, eligibility funnel, adds/removals and one-way target turnover.
- Start with **Jump to largest turnover**. The September 2020 synthetic release had six adds, six removals and 18.84% one-way target turnover. Select a removed bond to inspect its cutoff mark, fresh quote count, ranking and weights.
- Download the decision file for BI work or reproduce the release from the complete underlying archive.

## Rebuild and check
```sh
python verify_atlas.py
python build_index.py
python -m unittest -v
python -m http.server 8080
```
Open localhost:8080. The Python scripts use only the standard library. Use `audit_index.sql` after importing the decision CSV to audit the key controls. The earlier 12-bond pricing engine remains in repository history/source, but is not part of this live dashboard.

No live benchmark membership, real bond prices, claims of investment performance, or affiliation with Bloomberg.
