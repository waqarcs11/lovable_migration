-- Add objective column to lines_of_business table
ALTER TABLE public.lines_of_business
ADD COLUMN objective text;

-- Add comment for documentation
COMMENT ON COLUMN public.lines_of_business.objective IS 'The strategic objective or purpose of this line of business';