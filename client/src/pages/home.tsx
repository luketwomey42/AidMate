import { useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  Stethoscope, 
  FileText, 
  Camera, 
  Ambulance,
  Sun,
  Moon,
  Bot,
  BotOff,
} from "lucide-react";
import { MedicalAdvice } from "@/components/medical-advice";
import { NarrativeAssistant } from "@/components/narrative-assistant";
import { DocumentScanner } from "@/components/document-scanner";
import { useTheme } from "@/lib/theme-provider";

export default function Home() {
  const [activeTool, setActiveTool] = useState<"medical" | "narrative" | "scanner">("medical");
  const [aiEnabled, setAiEnabled] = useState(true);
  const { theme, setTheme } = useTheme();

  const tools = [
    { id: "medical" as const, label: "Protocol Reference", icon: Stethoscope, description: "Look up EMS protocols" },
    { id: "narrative" as const, label: "Narrative Assistant", icon: FileText, description: "Help writing PCR narratives" },
    { id: "scanner" as const, label: "Document Scanner", icon: Camera, description: "Extract info from photos" },
  ];

  return (
    <div className="flex flex-col h-screen w-full">
      <header className="flex items-center justify-between gap-4 p-4 border-b border-border bg-card">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center">
            <Ambulance className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">EMS AI Assistant</h1>
            <p className="text-xs text-muted-foreground">Protocol reference and documentation tools</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="icon"
            variant={aiEnabled ? "default" : "ghost"}
            onClick={() => setAiEnabled(!aiEnabled)}
            data-testid="button-ai-toggle"
            title={aiEnabled ? "AI is ON - Click to disable" : "AI is OFF - Click to enable"}
          >
            {aiEnabled ? <Bot className="w-4 h-4" /> : <BotOff className="w-4 h-4" />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            data-testid="button-theme-toggle"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-64 border-r border-border bg-muted/30 p-4 flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Tools</p>
          {tools.map((tool) => (
            <button
              key={tool.id}
              onClick={() => setActiveTool(tool.id)}
              className={`flex items-start gap-3 p-3 rounded-md text-left transition-colors ${
                activeTool === tool.id 
                  ? "bg-primary text-primary-foreground" 
                  : "hover-elevate"
              }`}
              data-testid={`button-tool-${tool.id}`}
            >
              <tool.icon className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">{tool.label}</p>
                <p className={`text-xs ${activeTool === tool.id ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {tool.description}
                </p>
              </div>
            </button>
          ))}
          
          <div className="mt-auto pt-4 border-t border-border">
            <p className="text-xs text-muted-foreground">
              This is an advisory tool only. Does not replace provider decision-making or store patient data.
            </p>
          </div>
        </aside>

        <main className="flex-1 overflow-hidden">
          {activeTool === "medical" && <MedicalAdvice aiEnabled={aiEnabled} />}
          {activeTool === "narrative" && <NarrativeAssistant aiEnabled={aiEnabled} />}
          {activeTool === "scanner" && <DocumentScanner />}
        </main>
      </div>
    </div>
  );
}
