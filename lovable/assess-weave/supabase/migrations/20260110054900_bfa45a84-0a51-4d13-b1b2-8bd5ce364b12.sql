
-- Update initiatives from old tenant to new tenant
UPDATE initiatives 
SET tenant_id = 'a4ea8b27-8c50-4c12-bc3d-f5107c93b687'
WHERE tenant_id = '833396e4-befb-4376-97b5-ea4f47221ac1'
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
