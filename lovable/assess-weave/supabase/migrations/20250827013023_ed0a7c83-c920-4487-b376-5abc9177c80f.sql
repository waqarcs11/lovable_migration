-- Insert default assessment modules
INSERT INTO public.assessment_modules (name, category, description, sort_order) VALUES
-- Objectives (Category 1)
('Strategic Business Objectives', 'objectives', 'Define clear business goals and objectives that analytics initiatives should support. This includes identifying key performance indicators, success metrics, and alignment with organizational strategy.', 1),
('Analytics ROI Framework', 'objectives', 'Establish a framework for measuring return on investment from analytics initiatives, including cost-benefit analysis and value realization tracking.', 2),
('Success Metrics Definition', 'objectives', 'Define specific, measurable criteria for evaluating the success of analytics projects and initiatives.', 3),
('Stakeholder Alignment', 'objectives', 'Ensure alignment between analytics initiatives and stakeholder expectations across the organization.', 4),
('Performance Benchmarking', 'objectives', 'Establish baseline metrics and benchmarks for measuring improvement and success.', 5),
('Value Realization Planning', 'objectives', 'Create plans for realizing and capturing value from analytics investments.', 6),

-- Team (Category 2)
('Team', 'team', 'Assess team capabilities, skills, and organizational structure for analytics initiatives.', 7),

-- Analytics Needs (Category 3)
('Business Requirements Analysis', 'analytics-needs', 'Analyze and document business requirements for analytics capabilities.', 8),
('Use Case Prioritization', 'analytics-needs', 'Prioritize analytics use cases based on business value and feasibility.', 9),
('Analytics Capability Assessment', 'analytics-needs', 'Assess current analytics capabilities and identify gaps.', 10),
('Technology Readiness Evaluation', 'analytics-needs', 'Evaluate the readiness of technology infrastructure for analytics initiatives.', 11),

-- Business Cases (Category 4)
('Business Case Development', 'business-cases', 'Develop comprehensive business cases for analytics initiatives.', 12),
('Investment Justification', 'business-cases', 'Justify investments in analytics capabilities and infrastructure.', 13),

-- Data Structure & Technology (Category 5)
('Data Architecture Design', 'data-structure', 'Design data architecture to support analytics requirements.', 14),
('Technology Stack Selection', 'data-structure', 'Select appropriate technology stack for analytics implementation.', 15),
('Integration Framework', 'data-structure', 'Establish framework for integrating various data sources and systems.', 16),
('Scalability Planning', 'data-structure', 'Plan for scalability of data and analytics infrastructure.', 17),

-- AI & Machine Learning (Category 6)
('AI Strategy', 'ai', 'Develop comprehensive AI strategy aligned with business objectives.', 18),
('AI Ethics Framework', 'ai', 'Establish ethical framework for AI implementation and use.', 19),
('Model Development Process', 'ai', 'Define processes for developing and validating AI/ML models.', 20),
('AI Lifecycle Management', 'ai', 'Manage the complete lifecycle of AI/ML models from development to retirement.', 21),
('Model Deployment Pipeline', 'ai', 'Establish pipeline for deploying AI/ML models into production.', 22),
('Performance Monitoring', 'ai', 'Monitor and evaluate performance of AI/ML models in production.', 23),
('Continuous Learning', 'ai', 'Implement continuous learning and improvement processes for AI systems.', 24),

-- Governance & Implementation (Category 7)
('Data Governance Framework', 'governance', 'Establish comprehensive data governance framework.', 25),
('Governance Assurance Process', 'governance', 'Implement processes to ensure governance compliance and effectiveness.', 26),
('Security & Privacy Controls', 'governance', 'Implement security and privacy controls for data and analytics.', 27),
('Change Management', 'governance', 'Manage organizational change related to analytics implementation.', 28),
('Training & Development', 'governance', 'Provide training and development programs for analytics capabilities.', 29),
('Implementation Roadmap', 'governance', 'Create detailed roadmap for analytics implementation.', 30),
('Performance Review Process', 'governance', 'Establish processes for reviewing and improving analytics performance.', 31);