import { useState, useEffect, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { X, Stethoscope, FileText, Camera, Moon, Sun, Keyboard } from "lucide-react";
import { useTheme } from "@/lib/theme-provider";
import { MedicalAdvice } from "./medical-advice";
import { NarrativeAssistant } from "./narrative-assistant";
import { DocumentScanner } from "./document-scanner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface EMSPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EMSPanel({ isOpen, onClose }: EMSPanelProps) {
  const [activeTab, setActiveTab] = useState("medical");
  const { theme, setTheme } = useTheme();
  const [showShortcuts, setShowShortcuts] = useState(false);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    }
    if (e.altKey) {
      switch (e.key) {
        case "1":
          e.preventDefault();
          setActiveTab("medical");
          break;
        case "2":
          e.preventDefault();
          setActiveTab("narrative");
          break;
        case "3":
          e.preventDefault();
          setActiveTab("scanner");
          break;
      }
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-background/60 backdrop-blur-sm z-40"
        onClick={onClose}
        data-testid="panel-backdrop"
      />
      <div
        className="fixed right-0 top-0 h-full w-[400px] max-w-[90vw] bg-card border-l border-card-border shadow-2xl z-50 flex flex-col slide-in-right"
        data-testid="ems-panel"
      >
        <header className="flex items-center justify-between gap-2 p-4 border-b border-card-border shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight">EMS AI Assistant</h1>
              <p className="text-xs text-muted-foreground">Medical support tool</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setShowShortcuts(!showShortcuts)}
                  data-testid="button-shortcuts"
                >
                  <Keyboard className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Keyboard shortcuts</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  data-testid="button-theme-toggle"
                >
                  {theme === "dark" ? (
                    <Sun className="w-4 h-4" />
                  ) : (
                    <Moon className="w-4 h-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Toggle theme</p>
              </TooltipContent>
            </Tooltip>
            <Button
              size="icon"
              variant="ghost"
              onClick={onClose}
              data-testid="button-close-panel"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </header>

        {showShortcuts && (
          <div className="px-4 py-3 bg-muted/50 border-b border-card-border text-sm shrink-0">
            <div className="grid grid-cols-2 gap-2 text-muted-foreground">
              <span><kbd className="px-1.5 py-0.5 bg-background rounded text-xs font-mono">Alt+1</kbd> Medical</span>
              <span><kbd className="px-1.5 py-0.5 bg-background rounded text-xs font-mono">Alt+2</kbd> Narrative</span>
              <span><kbd className="px-1.5 py-0.5 bg-background rounded text-xs font-mono">Alt+3</kbd> Scanner</span>
              <span><kbd className="px-1.5 py-0.5 bg-background rounded text-xs font-mono">Esc</kbd> Close</span>
            </div>
          </div>
        )}

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 flex flex-col min-h-0"
        >
          <TabsList className="grid w-full grid-cols-3 h-12 rounded-none border-b border-card-border bg-transparent px-2 shrink-0">
            <TabsTrigger
              value="medical"
              className="flex items-center gap-2 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full"
              data-testid="tab-medical"
            >
              <Stethoscope className="w-4 h-4" />
              <span className="hidden sm:inline">Medical</span>
            </TabsTrigger>
            <TabsTrigger
              value="narrative"
              className="flex items-center gap-2 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full"
              data-testid="tab-narrative"
            >
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">Narrative</span>
            </TabsTrigger>
            <TabsTrigger
              value="scanner"
              className="flex items-center gap-2 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full"
              data-testid="tab-scanner"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">Scanner</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-hidden">
            <TabsContent value="medical" className="h-full m-0 data-[state=inactive]:hidden">
              <MedicalAdvice />
            </TabsContent>
            <TabsContent value="narrative" className="h-full m-0 data-[state=inactive]:hidden">
              <NarrativeAssistant />
            </TabsContent>
            <TabsContent value="scanner" className="h-full m-0 data-[state=inactive]:hidden">
              <DocumentScanner />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </>
  );
}
