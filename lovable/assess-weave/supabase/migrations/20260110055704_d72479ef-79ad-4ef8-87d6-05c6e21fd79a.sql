
-- Restore the 13 initiatives into rgoodman@fundcanna.com tenant (idempotent)
WITH seed(title, team, status, progress, business_challenge, business_impact, description) AS (
  VALUES
    ('Lending Facility and Backup Opps', 'Data Analytics, Finance', 'in-progress', 50, 5, 4, 'Data analytics initiative for lending operations'),
    ('Delinquency Insights', 'Collections', 'in-progress', 20, 4, 4, 'Analytics for collections delinquency insights'),
    ('Credit Risk Warehouse and Feature Store', 'Credit Risk', 'in-progress', 50, 4, 4, 'Build credit risk data warehouse and feature store'),
    ('Post Funding Bank Balance Monitoring', 'IT, Analytics', 'not-started', 0, 4, 4, 'Monitor bank balances post funding'),
    ('Lead Ingest and Database Cleanup', 'Technology, Data', 'not-started', 10, 4, 3, 'Clean up lead database and ingest processes'),
    ('Website and Product Analytics', 'Analytics, IT', 'in-progress', 40, 3, 3, 'Implement website and product analytics'),
    ('Bounce Analysis', 'Collections', 'in-progress', 20, 3, 3, 'Analyze bounce patterns for collections'),
    ('Month End Executive Sheet / Deck', 'Analytics', 'not-started', 10, 3, 3, 'Create month end executive reporting deck'),
    ('Standardized Reporting Credit Risk Data Tape', 'Data / Analytics', 'in-progress', 60, 3, 3, 'Standardize credit risk data tape reporting'),
    ('Ad-Hoc Analysis is slow and painful (AI Analyst)', 'Analytics', 'in-progress', 0, 2, 3, 'Improve ad-hoc analysis speed with AI'),
    ('AI Underwriting Co-Pilot', 'Data, Technology', 'not-started', 0, 2, 3, 'Build AI co-pilot for underwriting'),
    ('Contract QA AI', 'Analytics', 'in-progress', 20, 2, 2, 'AI-powered contract quality assurance'),
    ('Lifetime Value Analytics', 'Analytics', 'not-started', 0, 2, 2, 'Analytics for customer lifetime value')
)
INSERT INTO initiatives (tenant_id, title, team, status, progress, business_challenge, business_impact, description)
SELECT
  'a4ea8b27-8c50-4c12-bc3d-f5107c93b687',
  s.title,
  s.team,
  s.status,
  s.progress,
  s.business_challenge,
  s.business_impact,
  s.description
FROM seed s
WHERE NOT EXISTS (
  SELECT 1
  FROM initiatives i
  WHERE i.tenant_id = 'a4ea8b27-8c50-4c12-bc3d-f5107c93b687'
    AND i.title = s.title
);
