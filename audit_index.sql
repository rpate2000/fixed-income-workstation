-- Type target_weight as numeric and load index-decisions.csv.gz as decisions.
-- First result: one row per release. Second and third: expected empty.
SELECT effective, MIN(cutoff) AS cutoff, COUNT(*) AS decisions,
       SUM(CASE WHEN decision_code=0 THEN 1 ELSE 0 END) AS member_count,
       SUM(target_weight) AS total_target_weight
FROM decisions GROUP BY effective ORDER BY effective;

SELECT effective, issuer_group, SUM(target_weight) AS weight
FROM decisions GROUP BY effective, issuer_group HAVING SUM(target_weight) > 0.09000001;

SELECT effective, instrument_id FROM decisions
WHERE cutoff>=effective OR (decision_code=0 AND (fresh_sessions<19 OR cutoff_quality<>'FRESH' OR sector_rank NOT BETWEEN 1 AND 8));

SELECT effective, instrument_id, COUNT(*) AS n FROM decisions GROUP BY effective,instrument_id HAVING COUNT(*)<>1;
