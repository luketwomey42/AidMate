import { useState, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileImage, Check } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { ExtractedField } from "@shared/schema";

interface SuggestibleInputProps {
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: ExtractedField[];
  className?: string;
  "data-testid"?: string;
  type?: string;
}

export function SuggestibleInput({
  placeholder,
  value,
  onChange,
  suggestions,
  className,
  "data-testid": testId,
  type,
}: SuggestibleInputProps) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasSuggestions = suggestions.length > 0;

  // Check if a value is already in the current field (handles comma-separated values)
  const isValueSelected = (suggestionValue: string) => {
    if (!value) return false;
    const currentValues = value.split(',').map(v => v.trim().toLowerCase());
    return currentValues.includes(suggestionValue.toLowerCase());
  };

  const handleSelect = (suggestion: ExtractedField) => {
    if (isValueSelected(suggestion.value)) {
      // Remove if already selected (toggle behavior)
      const currentValues = value.split(',').map(v => v.trim());
      const newValues = currentValues.filter(v => v.toLowerCase() !== suggestion.value.toLowerCase());
      onChange(newValues.join(', '));
    } else {
      // Add to existing values (comma-separated)
      if (value.trim()) {
        onChange(`${value}, ${suggestion.value}`);
      } else {
        onChange(suggestion.value);
      }
    }
    // Keep popover open so user can select more
    inputRef.current?.focus();
  };

  const getConfidenceColor = (confidence: ExtractedField["confidence"]) => {
    switch (confidence) {
      case "high":
        return "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20";
      case "medium":
        return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20";
      case "low":
        return "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20";
    }
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-1">
        <Input
          ref={inputRef}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={className}
          data-testid={testId}
        />
        {hasSuggestions && (
          <Popover open={open} onOpenChange={setOpen} modal={false}>
            <PopoverTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="shrink-0 relative"
                data-testid={`${testId}-suggestions`}
              >
                <FileImage className="w-4 h-4 text-primary" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full text-[9px] text-primary-foreground flex items-center justify-center">
                  {suggestions.length}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent 
              className="w-64 p-2" 
              align="end"
              onPointerDownOutside={(e) => e.preventDefault()}
              onInteractOutside={(e) => e.preventDefault()}
            >
              <div className="text-xs font-medium text-muted-foreground mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <FileImage className="w-3 h-3" />
                  Scanned Values
                </span>
                <Button size="sm" variant="ghost" className="h-6 text-xs px-2" onClick={() => setOpen(false)}>
                  Done
                </Button>
              </div>
              <div className="space-y-1 max-h-48 overflow-auto">
                {suggestions.map((suggestion, index) => {
                  const selected = isValueSelected(suggestion.value);
                  return (
                    <button
                      key={index}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleSelect(suggestion);
                      }}
                      className={`w-full text-left p-2 rounded-md hover-elevate active-elevate-2 flex items-center justify-between gap-2 text-sm ${selected ? 'bg-primary/10 border border-primary/20' : ''}`}
                      data-testid={`${testId}-suggestion-${index}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {selected && <Check className="w-3 h-3 text-primary shrink-0" />}
                        <span className={`truncate ${selected ? 'font-semibold' : 'font-medium'}`}>{suggestion.value}</span>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] shrink-0 ${getConfidenceColor(suggestion.confidence)}`}
                      >
                        {suggestion.confidence}
                      </Badge>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-muted-foreground mt-2 pt-2 border-t">
                Select all that apply, then click Done.
              </p>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  );
}
