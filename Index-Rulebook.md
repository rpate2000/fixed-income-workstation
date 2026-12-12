# Index Constitution Lab | version 1.0
This case asks a capital-markets operations question: could an index provider defend every published constituent decision to an auditor? It is not an investment, performance backtest or stress simulator.

## Point-in-time sequence
1. The index takes effect on the first observed weekday of each month in the synthetic calendar, after enough history exists. Lock data at the **previous observed session**. The effective session is not part of its own inputs.
2. Each review takes a rolling window of **20 observed sessions**, ending at cutoff. Start from 1,000 fictional constant-tenor series. Exclude the 200 government series. Exclude a corporate bond if its cutoff mark is stale or missing. Among the remainder, require **at least 19 fresh observations**.
3. Rank each of four corporate sectors by descending synthetic amount outstanding (constant issue-size input, with a stable SHA-256 derivation from the instrument ID). Break size ties by ascending ID. Select the top **eight per sector**, with no forced replacement if a sector is short. The published fixture does fill all four quotas.
4. Allocate target weights proportional to amount outstanding. Aggregate by fictional issuer group, cap each group at **9%**, and redistribute residual weight to uncapped groups proportionally. Repeat until nothing is over the cap; allocate each capped group’s weight among its bonds proportionally. The model fails rather than publishing if the cap is infeasible.
5. Log every reason, selected or not. One-way turnover is half the sum of absolute changes in target weights across the union of prior and current constituents, with no prior value at the inaugural release. There is no market-movement adjustment, execution assumption or return calculation.

## Evidence codes
0 selected; 1 government excluded; 2 cutoff mark not fresh; 3 fewer than 19 fresh observations; 4 passed eligibility but below sector quota. Membership code: 0 unchanged/not a member; 1 added (initial constituent on the first review); 2 removed. A blank/non-applicable rank is encoded as zero. Weights are fractions; published values round to 10 decimal places. All instruments, corporate sectors, and issue sizes are fictional model inputs.

## Files and validation
- `build_index.py` reads each of the five raw market partitions, retaining only a rolling window in memory.
- `index-decisions.csv.gz` contains **69,000 audited decisions** across 69 effective dates; `index-data.js` powers the public explorer.
- `test_index.py` checks concentration capping, infeasible scenarios, deterministic ranking, exclusions and turnover behavior.
- `audit_index.sql` reconciles constituent counts, cap limits and chronology from the published decision extract.
- `Atlas.md` describes the 1.5M-mark input archive. These are synthetic marks with an intentionally simplified weekday calendar.
