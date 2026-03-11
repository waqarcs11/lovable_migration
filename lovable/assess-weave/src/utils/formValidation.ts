// Comprehensive form validation utilities
import { z } from 'zod';
import { validateTextInput, validateEmail, validateAssessmentScore, INPUT_LIMITS } from './inputValidation';

// Assessment form schema
export const AssessmentFormSchema = z.object({
  id: z.string().min(1, 'ID is required'),
  name: z.string()
    .min(1, 'Name is required')
    .max(INPUT_LIMITS.MEDIUM_TEXT, `Name must be less than ${INPUT_LIMITS.MEDIUM_TEXT} characters`)
    .refine((val) => validateTextInput(val).isValid, 'Invalid characters in name'),
  category: z.enum(['objectives', 'team', 'analytics-needs', 'business-cases', 'data-structure', 'ai', 'governance']),
  existence: z.number()
    .int('Existence score must be an integer')
    .min(0, 'Existence score must be at least 0')
    .max(5, 'Existence score must be at most 5'),
  execution: z.number()
    .int('Execution score must be an integer')
    .min(0, 'Execution score must be at least 0')
    .max(5, 'Execution score must be at most 5'),
  notes: z.string()
    .max(INPUT_LIMITS.NOTES, `Notes must be less than ${INPUT_LIMITS.NOTES} characters`)
    .optional()
    .transform((val) => val ? validateTextInput(val).sanitized : undefined),
  description: z.string()
    .max(INPUT_LIMITS.LONG_TEXT, `Description must be less than ${INPUT_LIMITS.LONG_TEXT} characters`)
    .optional()
    .transform((val) => val ? validateTextInput(val).sanitized : undefined)
});

// Chat message schema
export const ChatMessageSchema = z.object({
  id: z.string().min(1, 'Message ID is required'),
  content: z.string()
    .min(1, 'Message content is required')
    .max(INPUT_LIMITS.LONG_TEXT, `Message must be less than ${INPUT_LIMITS.LONG_TEXT} characters`)
    .transform((val) => validateTextInput(val).sanitized),
  sender: z.enum(['user', 'ai']),
  timestamp: z.date().optional().default(() => new Date())
});

// Search query schema
export const SearchQuerySchema = z.object({
  query: z.string()
    .max(INPUT_LIMITS.SEARCH, `Search query must be less than ${INPUT_LIMITS.SEARCH} characters`)
    .transform((val) => validateTextInput(val).sanitized),
  category: z.string().optional(),
  limit: z.number().int().min(1).max(100).optional().default(20)
});

// User preferences schema
export const UserPreferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional().default('system'),
  sidebarCollapsed: z.boolean().optional().default(false),
  language: z.string().max(10).optional().default('en'),
  notifications: z.boolean().optional().default(true)
});

// Export data schema
export const ExportDataSchema = z.object({
  format: z.enum(['json', 'csv', 'xlsx']),
  includeNotes: z.boolean().optional().default(true),
  includeMetadata: z.boolean().optional().default(false),
  dateRange: z.object({
    start: z.date().optional(),
    end: z.date().optional()
  }).optional()
});

// Type exports
export type AssessmentFormData = z.infer<typeof AssessmentFormSchema>;
export type ChatMessageData = z.infer<typeof ChatMessageSchema>;
export type SearchQueryData = z.infer<typeof SearchQuerySchema>;
export type UserPreferencesData = z.infer<typeof UserPreferencesSchema>;
export type ExportDataRequest = z.infer<typeof ExportDataSchema>;

// Validation helpers
export function validateAssessmentData(data: unknown): { 
  success: boolean; 
  data?: AssessmentFormData; 
  errors?: string[] 
} {
  try {
    const result = AssessmentFormSchema.parse(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        errors: error.errors.map(e => e.message) 
      };
    }
    return { 
      success: false, 
      errors: ['Unknown validation error'] 
    };
  }
}

export function validateChatMessage(data: unknown): { 
  success: boolean; 
  data?: ChatMessageData; 
  errors?: string[] 
} {
  try {
    const result = ChatMessageSchema.parse(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        errors: error.errors.map(e => e.message) 
      };
    }
    return { 
      success: false, 
      errors: ['Unknown validation error'] 
    };
  }
}

export function validateSearchQuery(data: unknown): { 
  success: boolean; 
  data?: SearchQueryData; 
  errors?: string[] 
} {
  try {
    const result = SearchQuerySchema.parse(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        errors: error.errors.map(e => e.message) 
      };
    }
    return { 
      success: false, 
      errors: ['Unknown validation error'] 
    };
  }
}