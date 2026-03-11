
-- Delete the 13 initiatives that were incorrectly added
DELETE FROM initiatives 
WHERE tenant_id = 'a4ea8b27-8c50-4c12-bc3d-f5107c93b687'
AND title IN (
  'Lending Facility and Backup Opps',
  'Delinquency Insights',
  'Credit Risk Warehouse and Feature Store',
  'Post Funding Bank Balance Monitoring',
  'Lead Ingest and Database Cleanup',
  'Website and Product Analytics',
  'Bounce Analysis',
  'Month End Executive Sheet / Deck',
  'Standardized Reporting Credit Risk Data Tape',
  'Ad-Hoc Analysis is slow and painful (AI Analyst)',
  'AI Underwriting Co-Pilot',
  'Contract QA AI',
  'Lifetime Value Analytics'
);
