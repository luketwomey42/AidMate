import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sparkles,
  Copy,
  Check,
  Loader2,
  FileText,
  Wand2,
  RotateCcw,
  Download,
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface NarrativeAssistantProps {
  aiEnabled?: boolean;
}

export function NarrativeAssistant({ aiEnabled = true }: NarrativeAssistantProps) {
  const [rawNarrative, setRawNarrative] = useState("");
  const [enhancedNarrative, setEnhancedNarrative] = useState("");
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit");
  const { toast } = useToast();

  const enhanceNarrative = useMutation({
    mutationFn: async (content: string) => {
      setIsEnhancing(true);
      setEnhancedNarrative("");

      const response = await fetch("/api/narrative/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) throw new Error("Failed to enhance narrative");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                fullContent += data.content;
                setEnhancedNarrative(fullContent);
              }
            } catch {}
          }
        }
      }

      setIsEnhancing(false);
      setViewMode("preview");
      return fullContent;
    },
    onError: () => {
      setIsEnhancing(false);
      toast({
        title: "Enhancement Failed",
        description: "Could not enhance the narrative. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCopy = async () => {
    const textToCopy = enhancedNarrative || rawNarrative;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Copied to clipboard",
      description: "Narrative has been copied.",
    });
  };

  const handleDownload = () => {
    const textToDownload = enhancedNarrative || rawNarrative;
    const blob = new Blob([textToDownload], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pcr-narrative-${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setEnhancedNarrative("");
    setViewMode("edit");
  };

  const wordCount = (text: string) => {
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-card-border shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium">Narrative Assistant</h2>
            <p className="text-xs text-muted-foreground">PCR narrative writing helper</p>
          </div>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopy}
              disabled={!rawNarrative && !enhancedNarrative}
              data-testid="button-copy-narrative"
            >
              {copied ? (
                <Check className="w-3 h-3 mr-1" />
              ) : (
                <Copy className="w-3 h-3 mr-1" />
              )}
              Copy
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDownload}
              disabled={!rawNarrative && !enhancedNarrative}
              data-testid="button-download-narrative"
            >
              <Download className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </div>

      <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as "edit" | "preview")} className="flex-1 flex flex-col min-h-0">
        <TabsList className="grid w-full grid-cols-2 mx-4 mt-3 w-auto shrink-0">
          <TabsTrigger value="edit" data-testid="tab-narrative-edit">
            <FileText className="w-3 h-3 mr-1" />
            Edit
          </TabsTrigger>
          <TabsTrigger value="preview" data-testid="tab-narrative-preview">
            <Sparkles className="w-3 h-3 mr-1" />
            Enhanced
          </TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-hidden">
          <TabsContent value="edit" className="h-full m-0 p-4 data-[state=inactive]:hidden">
            <div className="flex flex-col h-full gap-3">
              <Textarea
                value={rawNarrative}
                onChange={(e) => setRawNarrative(e.target.value)}
                placeholder="Enter your PCR narrative here. Include patient information, chief complaint, assessment findings, and treatment provided..."
                className="flex-1 resize-none text-sm leading-relaxed"
                data-testid="input-raw-narrative"
              />
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs text-muted-foreground">
                  {wordCount(rawNarrative)} words
                </div>
                <Button
                  onClick={() => enhanceNarrative.mutate(rawNarrative)}
                  disabled={!rawNarrative.trim() || isEnhancing || !aiEnabled}
                  data-testid="button-enhance-narrative"
                >
                  {isEnhancing ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Wand2 className="w-4 h-4 mr-2" />
                  )}
                  {aiEnabled ? "Enhance with AI" : "AI Disabled"}
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="preview" className="h-full m-0 p-4 data-[state=inactive]:hidden">
            <div className="flex flex-col h-full gap-3">
              {enhancedNarrative ? (
                <>
                  <ScrollArea className="flex-1 medical-scrollbar">
                    <Card className="p-4">
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <Badge variant="secondary" className="gap-1">
                          <Sparkles className="w-3 h-3" />
                          AI Enhanced
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {wordCount(enhancedNarrative)} words
                        </span>
                      </div>
                      <div className="text-sm leading-relaxed whitespace-pre-wrap">
                        {enhancedNarrative}
                        {isEnhancing && <span className="thinking-dots"></span>}
                      </div>
                    </Card>
                  </ScrollArea>
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleReset}
                      data-testid="button-reset-narrative"
                    >
                      <RotateCcw className="w-3 h-3 mr-1" />
                      Edit Original
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setRawNarrative(enhancedNarrative);
                        toast({
                          title: "Narrative Applied",
                          description: "Enhanced narrative is now your working draft.",
                        });
                      }}
                      data-testid="button-apply-enhanced"
                    >
                      <Check className="w-3 h-3 mr-1" />
                      Use This Version
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Sparkles className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-base font-medium mb-2">No Enhanced Version</h3>
                  <p className="text-sm text-muted-foreground max-w-[280px]">
                    Write your narrative in the Edit tab and click "Enhance with AI" to generate a polished version.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
