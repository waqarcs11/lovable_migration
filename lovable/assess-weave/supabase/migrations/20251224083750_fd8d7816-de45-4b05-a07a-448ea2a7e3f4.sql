-- Enable pgvector extension for semantic search
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

-- Create tenant_documents table for storing tenant-specific content with embeddings
CREATE TABLE public.tenant_documents (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    -- Document content
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    content_type TEXT NOT NULL DEFAULT 'document', -- 'document', 'note', 'playbook_custom', etc.
    
    -- Vector embedding (1536 dimensions for OpenAI embeddings, adjustable)
    embedding vector(1536),
    
    -- Metadata for filtering/organization
    metadata JSONB DEFAULT '{}'::jsonb,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for vector similarity search (using HNSW for better performance)
CREATE INDEX tenant_documents_embedding_idx ON public.tenant_documents 
USING hnsw (embedding vector_cosine_ops);

-- Create index for tenant lookups
CREATE INDEX tenant_documents_tenant_id_idx ON public.tenant_documents(tenant_id);

-- Create index for content type filtering
CREATE INDEX tenant_documents_content_type_idx ON public.tenant_documents(content_type);

-- Enable Row Level Security
ALTER TABLE public.tenant_documents ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Tenant isolation
CREATE POLICY "Tenant members can view their documents"
ON public.tenant_documents
FOR SELECT
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert documents"
ON public.tenant_documents
FOR INSERT
WITH CHECK (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can update their documents"
ON public.tenant_documents
FOR UPDATE
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their documents"
ON public.tenant_documents
FOR DELETE
USING (tenant_id = get_current_user_tenant_id_safe());

-- Trigger for updated_at
CREATE TRIGGER update_tenant_documents_updated_at
BEFORE UPDATE ON public.tenant_documents
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create a secure function for vector similarity search (defense in depth)
CREATE OR REPLACE FUNCTION public.search_tenant_documents(
    query_embedding vector(1536),
    match_threshold FLOAT DEFAULT 0.7,
    match_count INT DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    title TEXT,
    content TEXT,
    content_type TEXT,
    metadata JSONB,
    similarity FLOAT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    current_tenant UUID;
BEGIN
    -- Get current user's tenant (server-side validation)
    current_tenant := get_current_user_tenant_id_safe();
    
    -- Reject if no valid tenant
    IF current_tenant IS NULL THEN
        RAISE EXCEPTION 'Authentication required for document search';
    END IF;
    
    -- Return similarity search results scoped to tenant
    RETURN QUERY
    SELECT 
        td.id,
        td.title,
        td.content,
        td.content_type,
        td.metadata,
        1 - (td.embedding <=> query_embedding) AS similarity
    FROM public.tenant_documents td
    WHERE td.tenant_id = current_tenant
      AND td.embedding IS NOT NULL
      AND 1 - (td.embedding <=> query_embedding) > match_threshold
    ORDER BY td.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;