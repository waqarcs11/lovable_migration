-- Drop the foreign key constraint first
ALTER TABLE public.assessment_results DROP CONSTRAINT IF EXISTS assessment_results_module_id_fkey;

-- Clear the current data
DELETE FROM public.assessment_results;
DELETE FROM public.assessment_modules;

-- Change the id column to text to support the original ID format
ALTER TABLE public.assessment_modules ALTER COLUMN id TYPE text;
ALTER TABLE public.assessment_modules ALTER COLUMN id SET DEFAULT NULL;

-- Update assessment_results to use text for module_id
ALTER TABLE public.assessment_results ALTER COLUMN module_id TYPE text;

-- Insert the assessment modules with the original ID structure
INSERT INTO public.assessment_modules (id, name, category, description, sort_order) VALUES
-- Objectives (Category 1)
('1.1', 'Strategic Business Objectives', 'objectives', 'Define clear business goals and objectives that analytics initiatives should support.', 1),
('1.2', 'Analytics ROI Framework', 'objectives', 'Establish a framework for measuring return on investment from analytics initiatives.', 2),
('1.3', 'Success Metrics Definition', 'objectives', 'Define specific, measurable criteria for evaluating the success of analytics projects.', 3),
('1.4', 'Stakeholder Alignment', 'objectives', 'Ensure alignment between analytics initiatives and stakeholder expectations.', 4),
('1.5', 'Performance Benchmarking', 'objectives', 'Establish baseline metrics and benchmarks for measuring improvement.', 5),
('1.6', 'Value Realization Planning', 'objectives', 'Create plans for realizing and capturing value from analytics investments.', 6),

-- Team (Category 2)
('2.1', 'Team', 'team', 'Assess team capabilities, skills, and organizational structure for analytics initiatives.', 7),

-- Analytics Needs (Category 3)
('3.1', 'Business Requirements Analysis', 'analytics-needs', 'Analyze and document business requirements for analytics capabilities.', 8),
('3.2', 'Use Case Prioritization', 'analytics-needs', 'Prioritize analytics use cases based on business value and feasibility.', 9),
('3.3', 'Analytics Capability Assessment', 'analytics-needs', 'Assess current analytics capabilities and identify gaps.', 10),
('3.4', 'Technology Readiness Evaluation', 'analytics-needs', 'Evaluate the readiness of technology infrastructure for analytics initiatives.', 11),

-- Business Cases (Category 4)
('4.1', 'Business Case Development', 'business-cases', 'Develop comprehensive business cases for analytics initiatives.', 12),
('4.2', 'Investment Justification', 'business-cases', 'Justify investments in analytics capabilities and infrastructure.', 13),

-- Data Structure & Technology (Category 5)
('5.1', 'Data Architecture Design', 'data-structure', 'Design data architecture to support analytics requirements.', 14),
('5.2', 'Technology Stack Selection', 'data-structure', 'Select appropriate technology stack for analytics implementation.', 15),
('5.3', 'Integration Framework', 'data-structure', 'Establish framework for integrating various data sources and systems.', 16),
('5.4', 'Scalability Planning', 'data-structure', 'Plan for scalability of data and analytics infrastructure.', 17),

-- AI & Machine Learning (Category 6) with hierarchy
('6.1', 'AI Strategy', 'ai', 'Develop comprehensive AI strategy aligned with business objectives.', 18),
('6.1.1', 'AI Ethics Framework', 'ai', 'Establish ethical framework for AI implementation and use.', 19),
('6.2', 'Model Development Process', 'ai', 'Define processes for developing and validating AI/ML models.', 20),
('6.3', 'AI Lifecycle Management', 'ai', 'Manage the complete lifecycle of AI/ML models from development to retirement.', 21),
('6.3.1', 'Model Deployment Pipeline', 'ai', 'Establish pipeline for deploying AI/ML models into production.', 22),
('6.3.2', 'Performance Monitoring', 'ai', 'Monitor and evaluate performance of AI/ML models in production.', 23),
('6.4', 'Continuous Learning', 'ai', 'Implement continuous learning and improvement processes for AI systems.', 24),

-- Governance & Implementation (Category 7) with hierarchy
('7.1', 'Data Governance Framework', 'governance', 'Establish comprehensive data governance framework.', 25),
('7.1.1', 'Governance Assurance Process', 'governance', 'Implement processes to ensure governance compliance and effectiveness.', 26),
('7.2', 'Security & Privacy Controls', 'governance', 'Implement security and privacy controls for data and analytics.', 27),
('7.3', 'Change Management', 'governance', 'Manage organizational change related to analytics implementation.', 28),
('7.4', 'Training & Development', 'governance', 'Provide training and development programs for analytics capabilities.', 29),
('7.5', 'Implementation Roadmap', 'governance', 'Create detailed roadmap for analytics implementation.', 30),
('7.6', 'Performance Review Process', 'governance', 'Establish processes for reviewing and improving analytics performance.', 31);