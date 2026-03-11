
-- Add cluster_id to metric_suggestions for cluster-based review
ALTER TABLE public.metric_suggestions
ADD COLUMN cluster_id text;

CREATE INDEX idx_suggestions_cluster ON public.metric_suggestions(cluster_id);
