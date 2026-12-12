-- Run against scenario_fact.csv loaded into a typed table named fact.
-- Grain is one bond × scenario. Do not add prior PV across scenarios.
SELECT scenario, COUNT(DISTINCT id) AS bonds,
 ROUND(SUM(pv_lakh),3) AS pv_lakh,
 ROUND(SUM(pnl_lakh),3) AS pnl_lakh,
 ROUND(SUM(rates_lakh),3) AS rates_lakh,
 ROUND(SUM(spread_lakh),3) AS spread_lakh,
 ROUND(SUM(interaction_lakh),3) AS interaction_lakh,
 CASE WHEN COUNT(*)<>COUNT(DISTINCT id) OR
 ABS(SUM(pnl_lakh-rates_lakh-spread_lakh-interaction_lakh))>0.000001
 THEN 'REVIEW' ELSE 'PASS' END AS control
FROM fact
GROUP BY scenario
ORDER BY scenario;
