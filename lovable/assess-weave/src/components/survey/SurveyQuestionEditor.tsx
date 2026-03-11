import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { 
  GripVertical, 
  Trash2, 
  Plus,
  Star,
  ListOrdered,
  ChevronDown,
  CheckSquare,
  AlignLeft,
  FileText,
  Calendar
} from 'lucide-react';
import { SurveyQuestion, QuestionType } from '@/hooks/useSurveys';

interface SurveyQuestionEditorProps {
  question: SurveyQuestion;
  index: number;
  onUpdate: (question: SurveyQuestion) => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  /** When true, shows AI-specific elements like placeholder notes */
  isPreview?: boolean;
}

const questionTypeIcons: Record<QuestionType, React.ReactNode> = {
  rating: <Star className="h-4 w-4" />,
  linear_scale: <ListOrdered className="h-4 w-4" />,
  dropdown: <ChevronDown className="h-4 w-4" />,
  multiple_choice: <CheckSquare className="h-4 w-4" />,
  checkboxes: <CheckSquare className="h-4 w-4" />,
  short_answer: <AlignLeft className="h-4 w-4" />,
  long_answer: <FileText className="h-4 w-4" />,
  date: <Calendar className="h-4 w-4" />,
};

const questionTypeLabels: Record<QuestionType, string> = {
  rating: 'Rating (1-5 stars)',
  linear_scale: 'Linear Scale',
  dropdown: 'Dropdown',
  multiple_choice: 'Multiple Choice',
  checkboxes: 'Checkboxes',
  short_answer: 'Short Answer',
  long_answer: 'Long Answer',
  date: 'Date',
};

export function SurveyQuestionEditor({
  question,
  index,
  onUpdate,
  onDelete,
  isPreview = false,
}: SurveyQuestionEditorProps) {
  const [newOption, setNewOption] = useState('');

  const handleAddOption = () => {
    if (!newOption.trim()) return;
    onUpdate({
      ...question,
      options: [...(question.options || []), newOption.trim()],
    });
    setNewOption('');
  };

  const handleRemoveOption = (idx: number) => {
    onUpdate({
      ...question,
      options: question.options.filter((_, i) => i !== idx),
    });
  };

  const handleUpdateOption = (idx: number, value: string) => {
    const newOptions = [...question.options];
    newOptions[idx] = value;
    onUpdate({ ...question, options: newOptions });
  };

  const needsOptions = ['dropdown', 'multiple_choice', 'checkboxes'].includes(question.question_type);
  const isLinearScale = question.question_type === 'linear_scale';

  return (
    <Card className={`relative ${isPreview && question.placeholder_note ? 'border-amber-500/50' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className="cursor-move text-muted-foreground mt-1">
            <GripVertical className="h-5 w-5" />
          </div>
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium">Question {index + 1}</span>
              <div className="flex items-center gap-1 px-2 py-0.5 bg-muted rounded text-xs">
                {questionTypeIcons[question.question_type]}
                <span>{questionTypeLabels[question.question_type]}</span>
              </div>
            </div>
            <Input
              value={question.question_text}
              onChange={(e) => onUpdate({ ...question, question_text: e.target.value })}
              placeholder="Enter your question"
              className="text-base font-medium"
            />
            {isPreview && question.placeholder_note && (
              <div className="flex items-start gap-2 p-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded text-xs text-amber-700 dark:text-amber-300">
                <span className="font-medium">AI Note:</span>
                <span>{question.placeholder_note}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0 ml-auto text-xs underline"
                  onClick={() => onUpdate({ ...question, placeholder_note: null })}
                >
                  Dismiss
                </Button>
              </div>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Question Type</Label>
            <Select
              value={question.question_type}
              onValueChange={(value: QuestionType) => onUpdate({ ...question, question_type: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(questionTypeLabels).map(([type, label]) => (
                  <SelectItem key={type} value={type}>
                    <div className="flex items-center gap-2">
                      {questionTypeIcons[type as QuestionType]}
                      <span>{label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 pt-6">
            <Switch
              id={`required-${question.id || index}`}
              checked={question.is_required}
              onCheckedChange={(checked) => onUpdate({ ...question, is_required: checked })}
            />
            <Label htmlFor={`required-${question.id || index}`}>Required</Label>
          </div>
        </div>

        {/* Linear Scale Options */}
        {isLinearScale && (
          <div className="grid grid-cols-2 gap-4 p-3 bg-muted/50 rounded-lg">
            <div className="space-y-2">
              <Label>Min Value</Label>
              <Input
                type="number"
                value={question.min_value ?? 1}
                onChange={(e) => onUpdate({ ...question, min_value: parseInt(e.target.value) || 1 })}
              />
            </div>
            <div className="space-y-2">
              <Label>Max Value</Label>
              <Input
                type="number"
                value={question.max_value ?? 10}
                onChange={(e) => onUpdate({ ...question, max_value: parseInt(e.target.value) || 10 })}
              />
            </div>
            <div className="space-y-2">
              <Label>Min Label</Label>
              <Input
                value={question.min_label ?? ''}
                onChange={(e) => onUpdate({ ...question, min_label: e.target.value })}
                placeholder="e.g., Not at all likely"
              />
            </div>
            <div className="space-y-2">
              <Label>Max Label</Label>
              <Input
                value={question.max_label ?? ''}
                onChange={(e) => onUpdate({ ...question, max_label: e.target.value })}
                placeholder="e.g., Extremely likely"
              />
            </div>
          </div>
        )}

        {/* Options for dropdown/multiple choice/checkboxes */}
        {needsOptions && (
          <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
            <Label>Answer Options</Label>
            <div className="space-y-2">
              {question.options.map((option, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 text-sm text-muted-foreground">{idx + 1}.</span>
                  <Input
                    value={option}
                    onChange={(e) => handleUpdateOption(idx, e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveOption(idx)}
                    className="h-8 w-8"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Input
                value={newOption}
                onChange={(e) => setNewOption(e.target.value)}
                placeholder="Add new option"
                onKeyDown={(e) => e.key === 'Enter' && handleAddOption()}
              />
              <Button variant="outline" size="sm" onClick={handleAddOption}>
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
