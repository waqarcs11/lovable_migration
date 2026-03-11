-- Insert the Business Intelligence Migration Blueprint playbook
INSERT INTO public.playbooks (
  title,
  description,
  category,
  status,
  industry,
  is_template,
  estimated_time,
  logo_url,
  content,
  sort_order
) VALUES (
  'Business Intelligence Migration Blueprint',
  'A comprehensive guide for planning and executing successful BI platform migrations. Covers assessment, vendor selection, data mapping, testing strategies, and change management to ensure seamless transitions with minimal business disruption.',
  'Migration',
  'available',
  'general',
  true,
  '4-8 weeks',
  '/assets/bichart-blueprint-logo.svg',
  '{"source": "BIChart.ai", "sourceUrl": "https://bichart.ai"}',
  10
);