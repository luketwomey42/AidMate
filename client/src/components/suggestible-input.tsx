import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, FileImage } from "lucide-react";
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

  const handleSelect = (suggestion: ExtractedField) => {
    onChange(suggestion.value);
    setOpen(false);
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
          <Popover open={open} onOpenChange={setOpen}>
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
            <PopoverContent className="w-64 p-2" align="end">
              <div className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                <FileImage className="w-3 h-3" />
                Scanned Values
              </div>
              <div className="space-y-1">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => handleSelect(suggestion)}
                    className="w-full text-left p-2 rounded-md hover-elevate active-elevate-2 flex items-center justify-between gap-2 text-sm"
                    data-testid={`${testId}-suggestion-${index}`}
                  >
                    <span className="font-medium truncate">{suggestion.value}</span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] shrink-0 ${getConfidenceColor(suggestion.confidence)}`}
                    >
                      {suggestion.confidence}
                    </Badge>
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  );
}
