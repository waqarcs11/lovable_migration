import { useState, useCallback, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Upload, FileText, Download, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { toast } from 'sonner';
import DOMPurify from 'isomorphic-dompurify';

interface CSVImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (data: ParsedInitiative[]) => Promise<void>;
}

export interface ParsedInitiative {
  title: string;
  description: string;
  team: string;
  status: string;
  businessChallenge: number;
  businessImpact: number;
  dueDate: string;
  dueDateType: 'exact' | 'month' | 'quarter';
  businessChallengeTitle?: string;
  linesOfBusiness?: string[];
  topics?: string[];
}

// Security constants
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_ROWS = 500;
const MAX_FIELD_LENGTH = 1000;
const ALLOWED_MIME_TYPES = ['text/csv', 'application/vnd.ms-excel', 'text/plain'];

// CSV formula injection patterns to block
const DANGEROUS_PATTERNS = [
  /^[=+\-@\t\r]/,  // Formula injection prefixes
  /^0x/i,          // Hex encoding
  /^\\x/i,         // Escaped hex
  /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/,  // Control characters (except newline, tab)
  /<script/i,      // Script injection
  /javascript:/i,  // JavaScript protocol
  /data:/i,        // Data URI
  /vbscript:/i,    // VBScript protocol
];

// Sanitize a cell value to prevent injection attacks
const sanitizeCell = (value: string): string => {
  if (!value || typeof value !== 'string') return '';
  
  // Trim and limit length
  let sanitized = value.trim().slice(0, MAX_FIELD_LENGTH);
  
  // Remove null bytes and other dangerous characters
  sanitized = sanitized.replace(/\0/g, '');
  
  // Check for dangerous patterns
  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(sanitized)) {
      // Strip the dangerous prefix or return empty
      sanitized = sanitized.replace(pattern, '');
    }
  }
  
  // Use DOMPurify to sanitize HTML/XSS
  sanitized = DOMPurify.sanitize(sanitized, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
  
  // Escape any remaining special characters for safety
  sanitized = sanitized
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  
  // Unescape for display (we just want the text, not HTML)
  const textarea = document.createElement('textarea');
  textarea.innerHTML = sanitized;
  return textarea.value;
};

// Validate and parse a number within range
const parseScore = (value: string, min: number, max: number): number => {
  const num = parseInt(sanitizeCell(value), 10);
  if (isNaN(num)) return 0;
  return Math.max(min, Math.min(max, num));
};

// Validate status value
const VALID_STATUSES = ['not-started', 'in-progress', 'completed', 'blocked', 'cancelled', 'archived'];
const parseStatus = (value: string): string => {
  const sanitized = sanitizeCell(value).toLowerCase().replace(/\s+/g, '-');
  return VALID_STATUSES.includes(sanitized) ? sanitized : 'not-started';
};

// Parse CSV content with proper quote handling
const parseCSV = (content: string): string[][] => {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let insideQuotes = false;
  
  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    const nextChar = content[i + 1];
    
    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        // Escaped quote
        currentCell += '"';
        i++;
      } else {
        // Toggle quote mode
        insideQuotes = !insideQuotes;
      }
    } else if (char === ',' && !insideQuotes) {
      currentRow.push(currentCell);
      currentCell = '';
    } else if ((char === '\n' || (char === '\r' && nextChar === '\n')) && !insideQuotes) {
      currentRow.push(currentCell);
      if (currentRow.some(cell => cell.trim())) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
      if (char === '\r') i++; // Skip \n in \r\n
    } else if (char !== '\r') {
      currentCell += char;
    }
  }
  
  // Handle last row
  if (currentCell || currentRow.length > 0) {
    currentRow.push(currentCell);
    if (currentRow.some(cell => cell.trim())) {
      rows.push(currentRow);
    }
  }
  
  return rows;
};

const EXAMPLE_CSV = `Title,Description,Team,Status,Business Challenge,Business Impact,Due Date,Business Challenge Title,Lines of Business,Topics
"Data Quality Dashboard","Build a dashboard to monitor data quality metrics across all systems","Data Engineering","not-started",4,5,"Q2 2026","Poor data quality causing downstream errors","Finance;Operations","Data Quality;Governance"
"Customer 360 View","Consolidate customer data from multiple sources into unified view","Analytics","in-progress",5,4,"2026-06-30","Fragmented customer data across systems","Marketing;Sales","Customer Analytics;Data Integration"
"Self-Service BI Portal","Enable business users to create their own reports","BI Team","not-started",3,4,"Q3 2026","IT bottleneck for reporting requests","All","Self-Service;Business Intelligence"`;

export const CSVImportDialog = ({ open, onOpenChange, onImport }: CSVImportDialogProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [parsedData, setParsedData] = useState<ParsedInitiative[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetState = useCallback(() => {
    setFile(null);
    setParseErrors([]);
    setParsedData([]);
    setProgress(0);
    setIsProcessing(false);
  }, []);

  const downloadExample = () => {
    const blob = new Blob([EXAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.setAttribute('href', URL.createObjectURL(blob));
    link.setAttribute('download', 'initiatives-import-template.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Template downloaded');
  };

  const validateFile = (file: File): string | null => {
    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB`;
    }
    
    // Check MIME type
    if (!ALLOWED_MIME_TYPES.includes(file.type) && !file.name.endsWith('.csv')) {
      return 'Invalid file type. Please upload a CSV file';
    }
    
    // Check file extension
    if (!file.name.toLowerCase().endsWith('.csv')) {
      return 'Invalid file extension. Please upload a .csv file';
    }
    
    return null;
  };

  const processFile = async (file: File) => {
    setIsProcessing(true);
    setProgress(10);
    setParseErrors([]);
    
    try {
      // Validate file
      const validationError = validateFile(file);
      if (validationError) {
        setParseErrors([validationError]);
        setIsProcessing(false);
        return;
      }
      
      setProgress(20);
      
      // Read file content
      const content = await file.text();
      
      // Check for BOM and remove if present
      const cleanContent = content.replace(/^\uFEFF/, '');
      
      setProgress(40);
      
      // Parse CSV
      const rows = parseCSV(cleanContent);
      
      if (rows.length < 2) {
        setParseErrors(['CSV must have a header row and at least one data row']);
        setIsProcessing(false);
        return;
      }
      
      if (rows.length > MAX_ROWS + 1) {
        setParseErrors([`Too many rows. Maximum is ${MAX_ROWS} data rows`]);
        setIsProcessing(false);
        return;
      }
      
      setProgress(60);
      
      // Parse header row
      const headers = rows[0].map(h => sanitizeCell(h).toLowerCase().trim());
      
      // Required columns
      const titleIndex = headers.findIndex(h => h === 'title' || h === 'initiative title');
      const descIndex = headers.findIndex(h => h === 'description');
      
      if (titleIndex === -1) {
        setParseErrors(['Missing required column: Title']);
        setIsProcessing(false);
        return;
      }
      
      // Optional column indices
      const teamIndex = headers.findIndex(h => h === 'team');
      const statusIndex = headers.findIndex(h => h === 'status');
      const challengeIndex = headers.findIndex(h => h === 'business challenge' || h === 'challenge');
      const impactIndex = headers.findIndex(h => h === 'business impact' || h === 'impact');
      const dueDateIndex = headers.findIndex(h => h === 'due date' || h === 'duedate');
      const challengeTitleIndex = headers.findIndex(h => h === 'business challenge title' || h === 'challenge title');
      const lobIndex = headers.findIndex(h => h === 'lines of business' || h === 'line of business' || h === 'lob');
      const topicsIndex = headers.findIndex(h => h === 'topics' || h === 'topic');
      
      setProgress(70);
      
      // Parse data rows
      const errors: string[] = [];
      const initiatives: ParsedInitiative[] = [];
      
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const rowNum = i + 1;
        
        try {
          const title = sanitizeCell(row[titleIndex] || '');
          
          if (!title) {
            errors.push(`Row ${rowNum}: Missing title`);
            continue;
          }
          
          if (title.length > 200) {
            errors.push(`Row ${rowNum}: Title exceeds 200 characters`);
            continue;
          }
          
          const description = descIndex >= 0 ? sanitizeCell(row[descIndex] || '') : '';
          const team = teamIndex >= 0 ? sanitizeCell(row[teamIndex] || '') : 'Unassigned';
          const status = statusIndex >= 0 ? parseStatus(row[statusIndex] || '') : 'not-started';
          const businessChallenge = challengeIndex >= 0 ? parseScore(row[challengeIndex] || '', 0, 5) : 0;
          const businessImpact = impactIndex >= 0 ? parseScore(row[impactIndex] || '', 0, 5) : 0;
          const dueDate = dueDateIndex >= 0 ? sanitizeCell(row[dueDateIndex] || '') : '';
          const businessChallengeTitle = challengeTitleIndex >= 0 ? sanitizeCell(row[challengeTitleIndex] || '') : undefined;
          
          // Parse category columns (semicolon-separated values)
          const linesOfBusiness = lobIndex >= 0 
            ? sanitizeCell(row[lobIndex] || '')
                .split(';')
                .map(s => s.trim())
                .filter(s => s.length > 0 && s.toLowerCase() !== 'all')
            : [];
          const topics = topicsIndex >= 0
            ? sanitizeCell(row[topicsIndex] || '')
                .split(';')
                .map(s => s.trim())
                .filter(s => s.length > 0)
            : [];
          
          // Determine due date type
          let dueDateType: 'exact' | 'month' | 'quarter' = 'quarter';
          if (dueDate) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
              dueDateType = 'exact';
            } else if (/^Q[1-4]\s*\d{4}$/i.test(dueDate)) {
              dueDateType = 'quarter';
            } else if (/^\d{4}-\d{2}$/.test(dueDate) || /^[A-Za-z]+\s*\d{4}$/.test(dueDate)) {
              dueDateType = 'month';
            }
          }
          
          initiatives.push({
            title,
            description: description || title,
            team: team || 'Unassigned',
            status,
            businessChallenge,
            businessImpact,
            dueDate,
            dueDateType,
            businessChallengeTitle: businessChallengeTitle?.slice(0, 100),
            linesOfBusiness: linesOfBusiness.length > 0 ? linesOfBusiness : undefined,
            topics: topics.length > 0 ? topics : undefined,
          });
        } catch (err) {
          errors.push(`Row ${rowNum}: Failed to parse row`);
        }
      }
      
      setProgress(90);
      
      if (initiatives.length === 0) {
        setParseErrors(['No valid initiatives found in CSV']);
        setIsProcessing(false);
        return;
      }
      
      setParsedData(initiatives);
      setParseErrors(errors);
      setProgress(100);
      setIsProcessing(false);
      
    } catch (err) {
      console.error('CSV parsing error:', err);
      setParseErrors(['Failed to parse CSV file. Please check the format.']);
      setIsProcessing(false);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      processFile(droppedFile);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      processFile(selectedFile);
    }
  };

  const handleImport = async () => {
    if (parsedData.length === 0) return;
    
    setIsProcessing(true);
    try {
      await onImport(parsedData);
      toast.success(`Successfully imported ${parsedData.length} initiatives`);
      resetState();
      onOpenChange(false);
    } catch (err) {
      console.error('Import error:', err);
      toast.error('Failed to import initiatives');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(open) => {
      if (!open) resetState();
      onOpenChange(open);
    }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import Initiatives from CSV</DialogTitle>
          <DialogDescription>
            Upload a CSV file to import multiple initiatives at once.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Download template link */}
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" />
              <span>Need a template?</span>
            </div>
            <Button variant="link" size="sm" onClick={downloadExample} className="h-auto p-0">
              <Download className="h-4 w-4 mr-1" />
              Download Example CSV
            </Button>
          </div>

          {/* Drop zone */}
          {!file && (
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                isDragging 
                  ? 'border-primary bg-primary/5' 
                  : 'border-muted-foreground/25 hover:border-muted-foreground/50'
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <Upload className="h-10 w-10 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm font-medium mb-1">
                Drag and drop your CSV file here
              </p>
              <p className="text-xs text-muted-foreground mb-4">
                or click to browse
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileSelect}
                className="hidden"
              />
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Select File
              </Button>
            </div>
          )}

          {/* Processing indicator */}
          {isProcessing && (
            <div className="space-y-2">
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-center text-muted-foreground">
                Processing CSV...
              </p>
            </div>
          )}

          {/* File selected */}
          {file && !isProcessing && (
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={resetState}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Parse errors */}
          {parseErrors.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-1">
                  {parseErrors.slice(0, 5).map((error, i) => (
                    <p key={i} className="text-xs">{error}</p>
                  ))}
                  {parseErrors.length > 5 && (
                    <p className="text-xs">...and {parseErrors.length - 5} more errors</p>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Success preview */}
          {parsedData.length > 0 && !isProcessing && (
            <Alert className="border-primary/50 bg-primary/10">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <AlertDescription>
                Ready to import {parsedData.length} initiative{parsedData.length !== 1 ? 's' : ''}
              </AlertDescription>
            </Alert>
          )}

          {/* Security notice */}
          <p className="text-xs text-muted-foreground">
            All imported data is sanitized and validated for security. 
            Maximum {MAX_ROWS} rows, {MAX_FILE_SIZE / 1024 / 1024}MB file size.
          </p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleImport}
            disabled={parsedData.length === 0 || isProcessing}
          >
            Import {parsedData.length > 0 ? `(${parsedData.length})` : ''}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
