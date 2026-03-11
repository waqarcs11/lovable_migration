
-- Add origin tracking + suppression to metrics
ALTER TABLE public.metrics
  ADD COLUMN IF NOT EXISTS origin_system text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS is_suppressed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS suppression_note text DEFAULT NULL;

-- Create metric_feedback table for signals back to source systems
CREATE TABLE public.metric_feedback (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_id uuid NOT NULL REFERENCES public.metrics(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.tenants(id),
  feedback_type text NOT NULL CHECK (feedback_type IN ('suppression', 'update_request', 'incorrect_flag', 'note')),
  note text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'resolved', 'dismissed')),
  created_by_user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.metric_feedback ENABLE ROW LEVEL SECURITY;

-- RLS policies scoped to tenant
CREATE POLICY "feedback_select" ON public.metric_feedback
  FOR SELECT USING (team_id = get_current_user_tenant_id_safe());

CREATE POLICY "feedback_insert" ON public.metric_feedback
  FOR INSERT WITH CHECK (team_id = get_current_user_tenant_id_safe());

CREATE POLICY "feedback_update" ON public.metric_feedback
  FOR UPDATE USING (team_id = get_current_user_tenant_id_safe());

-- Timestamp trigger
CREATE TRIGGER update_metric_feedback_updated_at
  BEFORE UPDATE ON public.metric_feedback
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Index for fast lookups
CREATE INDEX idx_metric_feedback_metric_id ON public.metric_feedback(metric_id);
CREATE INDEX idx_metric_feedback_team_status ON public.metric_feedback(team_id, status);
