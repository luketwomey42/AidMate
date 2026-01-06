import { useState, useEffect, useCallback } from "react";
import { FABButton } from "@/components/fab-button";
import { EMSPanel } from "@/components/ems-panel";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Stethoscope, FileText, Camera, Keyboard, Ambulance } from "lucide-react";

export default function Home() {
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.altKey && e.key === "e") {
      e.preventDefault();
      setIsPanelOpen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center">
              <Ambulance className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">Sample PCR System</h1>
              <p className="text-xs text-muted-foreground">Patient Care Reporting</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Keyboard className="w-4 h-4" />
            <span>Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">Alt+E</kbd> to toggle assistant</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 lg:col-span-2">
            <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Patient Information
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Patient Name</label>
                <Input placeholder="Enter patient name" data-testid="input-patient-name" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Date of Birth</label>
                <Input type="date" data-testid="input-dob" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Chief Complaint</label>
                <Input placeholder="Primary complaint" data-testid="input-chief-complaint" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Allergies</label>
                <Input placeholder="Known allergies" data-testid="input-allergies" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-primary" />
              Vitals
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">BP</span>
                <Input className="w-24 text-right" placeholder="120/80" data-testid="input-bp" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">Pulse</span>
                <Input className="w-24 text-right" placeholder="72" data-testid="input-pulse" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">SpO2</span>
                <Input className="w-24 text-right" placeholder="98%" data-testid="input-spo2" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">Resp</span>
                <Input className="w-24 text-right" placeholder="16" data-testid="input-resp" />
              </div>
            </div>
          </Card>
        </div>

        <Card className="p-6 mb-8">
          <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            PCR Narrative
          </h2>
          <Textarea
            placeholder="Enter your patient care narrative here..."
            className="min-h-[150px]"
            data-testid="input-pcr-narrative"
          />
          <p className="text-xs text-muted-foreground mt-2">
            Use the AI Assistant (Alt+E) to help write and enhance your narrative.
          </p>
        </Card>

        <div className="grid md:grid-cols-3 gap-4">
          <Card className="p-5 text-center hover-elevate active-elevate-2 cursor-pointer" onClick={() => setIsPanelOpen(true)}>
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <Stethoscope className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-sm font-medium mb-1">Medical Advice</h3>
            <p className="text-xs text-muted-foreground">Get medication and treatment suggestions</p>
          </Card>

          <Card className="p-5 text-center hover-elevate active-elevate-2 cursor-pointer" onClick={() => setIsPanelOpen(true)}>
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <FileText className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-sm font-medium mb-1">Narrative Assistant</h3>
            <p className="text-xs text-muted-foreground">AI-powered PCR narrative writing</p>
          </Card>

          <Card className="p-5 text-center hover-elevate active-elevate-2 cursor-pointer" onClick={() => setIsPanelOpen(true)}>
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <Camera className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-sm font-medium mb-1">Document Scanner</h3>
            <p className="text-xs text-muted-foreground">Extract info from photos automatically</p>
          </Card>
        </div>
      </main>

      <FABButton onClick={() => setIsPanelOpen(true)} />
      <EMSPanel isOpen={isPanelOpen} onClose={() => setIsPanelOpen(false)} />
    </div>
  );
}
