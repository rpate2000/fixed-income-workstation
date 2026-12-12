-- Load the five gzip CSV partitions into marks and dim_instrument.csv into dim_instrument.
-- Expected fact grain: (session, instrument_id). No pricing of MISSING rows.
SELECT COUNT(*) AS rows, COUNT(DISTINCT session) AS sessions, COUNT(DISTINCT instrument_id) AS instruments,
 SUM(CASE WHEN quality='FRESH' THEN 1 ELSE 0 END) AS fresh,
 SUM(CASE WHEN quality='STALE' THEN 1 ELSE 0 END) AS stale,
 SUM(CASE WHEN quality='MISSING' THEN 1 ELSE 0 END) AS missing,
 SUM(CASE WHEN quality='MISSING' AND (yield_bp IS NOT NULL OR spread_bp IS NOT NULL OR modeled_price IS NOT NULL) THEN 1 ELSE 0 END) AS invalid_missing
FROM marks;

SELECT session, instrument_id, COUNT(*) AS repeats
FROM marks GROUP BY session, instrument_id HAVING COUNT(*)<>1;

SELECT m.session, d.sector, d.tenor_years, COUNT(*) AS observations,
 SUM(CASE WHEN m.quality='FRESH' THEN 1 ELSE 0 END) AS fresh,
 AVG(CASE WHEN m.quality='FRESH' THEN m.spread_bp END) AS avg_fresh_spread
FROM marks m JOIN dim_instrument d USING (instrument_id)
GROUP BY m.session, d.sector, d.tenor_years
ORDER BY m.session, d.sector, d.tenor_years;
