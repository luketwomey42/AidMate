import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Loader2, AlertTriangle, CheckCircle2, Info, Pill, RefreshCw } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { MedicalMessage } from "@shared/schema";

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}

interface MedicalAdviceProps {
  aiEnabled?: boolean;
}

export function MedicalAdvice({ aiEnabled = true }: MedicalAdviceProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const queryClient = useQueryClient();

  const createConversation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/medical/conversations", {
        title: "New Consultation",
      });
      return res.json();
    },
    onSuccess: (data) => {
      setConversationId(data.id);
    },
  });

  const sendMessage = useMutation({
    mutationFn: async (content: string) => {
      let convId = conversationId;
      if (!convId) {
        const res = await apiRequest("POST", "/api/medical/conversations", {
          title: "New Consultation",
        });
        const data = await res.json();
        convId = data.id;
        setConversationId(convId);
      }

      const userMessage: ChatMessage = {
        id: Date.now(),
        role: "user",
        content,
      };
      setMessages((prev) => [...prev, userMessage]);

      const assistantMessage: ChatMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: "",
        isStreaming: true,
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setIsStreaming(true);

      const response = await fetch(`/api/medical/conversations/${convId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) throw new Error("Failed to send message");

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
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMessage.id
                      ? { ...m, content: fullContent }
                      : m
                  )
                );
              }
              if (data.done) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMessage.id
                      ? { ...m, isStreaming: false }
                      : m
                  )
                );
              }
            } catch {}
          }
        }
      }

      setIsStreaming(false);
    },
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    sendMessage.mutate(input.trim());
    setInput("");
  };

  const handleNewConsultation = () => {
    setMessages([]);
    setConversationId(null);
  };

  const renderMessage = (message: ChatMessage) => {
    if (message.role === "user") {
      return (
        <div key={message.id} className="flex justify-end mb-4">
          <div className="bg-primary text-primary-foreground rounded-lg px-4 py-2 max-w-[85%]">
            <p className="text-sm">{message.content}</p>
          </div>
        </div>
      );
    }

    return (
      <div key={message.id} className="flex justify-start mb-4">
        <Card className="max-w-[90%] p-4">
          {message.isStreaming && !message.content ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Analyzing your question<span className="thinking-dots"></span></span>
            </div>
          ) : (
            <MedicalResponse content={message.content} />
          )}
        </Card>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-card-border flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-sm font-medium">Medical Advice</h2>
          <p className="text-xs text-muted-foreground">Ask patient-specific questions</p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={handleNewConsultation}
          data-testid="button-new-consultation"
        >
          <RefreshCw className="w-3 h-3 mr-1" />
          New
        </Button>
      </div>

      <ScrollArea className="flex-1 px-4 py-4 medical-scrollbar" ref={scrollRef}>
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Pill className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-base font-medium mb-2">Protocol Reference</h3>
            <p className="text-sm text-muted-foreground max-w-[280px]">
              Look up EMS protocols. This tool quotes protocols only and does not make clinical decisions.
            </p>
            <div className="mt-6 space-y-2 text-left w-full max-w-[280px]">
              <p className="text-xs text-muted-foreground font-medium">Example questions:</p>
              <button
                className="w-full text-left px-3 py-2 rounded-md bg-muted/50 text-sm hover-elevate active-elevate-2"
                onClick={() => setInput("What is the appropriate dosage of epinephrine for anaphylaxis in an adult?")}
                data-testid="button-example-1"
              >
                Epinephrine dosage for anaphylaxis?
              </button>
              <button
                className="w-full text-left px-3 py-2 rounded-md bg-muted/50 text-sm hover-elevate active-elevate-2"
                onClick={() => setInput("Patient with chest pain and history of nitroglycerin use - what should I check before administering?")}
                data-testid="button-example-2"
              >
                Nitro contraindications check?
              </button>
            </div>
          </div>
        ) : (
          messages.map(renderMessage)
        )}
      </ScrollArea>

      <form onSubmit={handleSubmit} className="p-4 border-t border-card-border shrink-0">
        <div className="flex gap-2">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe your patient situation..."
            className="resize-none min-h-[44px] max-h-[120px]"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            data-testid="input-medical-query"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isStreaming || !aiEnabled}
            data-testid="button-send-medical"
          >
            {isStreaming ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        {!aiEnabled && (
          <p className="text-xs text-destructive mt-2">
            AI is currently disabled. Enable it using the AI button in the header to get medical advice.
          </p>
        )}
        {aiEnabled && (
          <p className="text-xs text-muted-foreground mt-2">
            Protocol reference tool only. Does not replace provider decision-making. No patient data is stored.
          </p>
        )}
      </form>
    </div>
  );
}

function MedicalResponse({ content }: { content: string }) {
  const parseMedicalContent = (text: string) => {
    const hasMedicationPattern = /(?:medication|drug|dosage|dose|mg|mcg|ml|IV|IM|PO|SQ)/i.test(text);
    const hasWarning = /(?:warning|caution|contraindication|do not|avoid|allergic)/i.test(text);
    const hasConfidence = /(?:recommend|suggest|consider|typically|usually|standard)/i.test(text);

    return {
      hasMedicationInfo: hasMedicationPattern,
      hasWarning,
      confidence: hasConfidence ? "high" : "medium",
    };
  };

  const analysis = parseMedicalContent(content);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        {analysis.hasMedicationInfo && (
          <Badge variant="secondary" className="gap-1">
            <Pill className="w-3 h-3" />
            Medication Info
          </Badge>
        )}
        {analysis.hasWarning && (
          <Badge variant="outline" className="gap-1 border-amber-500/50 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-3 h-3" />
            Review Warnings
          </Badge>
        )}
        <Badge
          variant="outline"
          className={`gap-1 ${
            analysis.confidence === "high"
              ? "border-green-500/50 text-green-600 dark:text-green-400"
              : "border-blue-500/50 text-blue-600 dark:text-blue-400"
          }`}
        >
          {analysis.confidence === "high" ? (
            <CheckCircle2 className="w-3 h-3" />
          ) : (
            <Info className="w-3 h-3" />
          )}
          {analysis.confidence === "high" ? "High" : "Medium"} Confidence
        </Badge>
      </div>
      <div className="text-sm leading-relaxed whitespace-pre-wrap">{content}</div>
    </div>
  );
}
