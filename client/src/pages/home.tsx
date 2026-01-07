import { useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { 
  Stethoscope, 
  FileText, 
  Camera, 
  Ambulance,
  Sun,
  Moon
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { MedicalAdvice } from "@/components/medical-advice";
import { NarrativeAssistant } from "@/components/narrative-assistant";
import { DocumentScanner } from "@/components/document-scanner";
import { SuggestibleInput } from "@/components/suggestible-input";
import { useTheme } from "@/lib/theme-provider";
import type { ExtractedField } from "@shared/schema";

type ActiveTool = "medical" | "narrative" | "scanner";

// Map extracted field names to PCR form fields
const FIELD_MAPPINGS: Record<string, string[]> = {
  patientName: ["patient name", "name", "patient", "full name"],
  dob: ["date of birth", "dob", "birth date", "birthdate"],
  chiefComplaint: ["chief complaint", "complaint", "presenting complaint", "reason for call", "symptoms"],
  allergies: ["allergies", "known allergies", "allergy", "drug allergies", "nkda"],
  bp: ["blood pressure", "bp", "b/p", "systolic/diastolic"],
  pulse: ["pulse", "heart rate", "hr", "pulse rate", "bpm"],
  spo2: ["spo2", "oxygen saturation", "o2 sat", "pulse ox", "oxygen", "o2"],
  resp: ["respirations", "respiratory rate", "rr", "breathing rate", "resp rate"],
  temp: ["temperature", "temp", "body temperature"],
};

function mapFieldToPCR(fieldName: string): string | null {
  const lowerField = fieldName.toLowerCase();
  for (const [pcrField, keywords] of Object.entries(FIELD_MAPPINGS)) {
    if (keywords.some(keyword => lowerField.includes(keyword))) {
      return pcrField;
    }
  }
  return null;
}

export default function Home() {
  const [activeTool, setActiveTool] = useState<ActiveTool>("medical");
  const { theme, setTheme } = useTheme();
  
  // Extracted fields from document scanner, organized by PCR field
  const [extractedSuggestions, setExtractedSuggestions] = useState<Record<string, ExtractedField[]>>({});
  
  // PCR form values
  const [formValues, setFormValues] = useState({
    patientName: "",
    dob: "",
    chiefComplaint: "",
    allergies: "",
    bp: "",
    pulse: "",
    spo2: "",
    resp: "",
    temp: "",
  });

  const handleFieldsExtracted = useCallback((fields: ExtractedField[]) => {
    setExtractedSuggestions(prev => {
      const updated = { ...prev };
      fields.forEach(field => {
        const pcrField = mapFieldToPCR(field.fieldName);
        if (pcrField) {
          if (!updated[pcrField]) {
            updated[pcrField] = [];
          }
          // Find if we already have a suggestion with the same fieldName
          const existingIndex = updated[pcrField].findIndex(f => f.fieldName === field.fieldName);
          if (existingIndex >= 0) {
            // Update the existing value
            updated[pcrField] = updated[pcrField].map((f, i) => 
              i === existingIndex ? field : f
            );
          } else if (!updated[pcrField].some(f => f.value === field.value)) {
            // Add if not already present (avoid duplicates by value)
            updated[pcrField] = [...updated[pcrField], field];
          }
        }
      });
      return updated;
    });
  }, []);

  const updateFormValue = (field: keyof typeof formValues, value: string) => {
    setFormValues(prev => ({ ...prev, [field]: value }));
  };

  const tools = [
    { id: "medical" as const, label: "Medical Advice", icon: Stethoscope },
    { id: "narrative" as const, label: "Narrative Assistant", icon: FileText },
    { id: "scanner" as const, label: "Document Scanner", icon: Camera },
  ];

  return (
    <>
      <div className="flex flex-col flex-1 min-w-0">
        <header className="flex items-center justify-between gap-4 p-3 border-b border-border bg-card sticky top-0 z-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-primary flex items-center justify-center">
              <Ambulance className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-base font-semibold">Patient Care Report</h1>
              <p className="text-xs text-muted-foreground">EMS Documentation</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              data-testid="button-theme-toggle"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <SidebarTrigger data-testid="button-sidebar-toggle" />
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="p-5">
                <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  Patient Information
                </h2>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Patient Name</label>
                    <SuggestibleInput 
                      placeholder="Enter patient name" 
                      value={formValues.patientName}
                      onChange={(v) => updateFormValue("patientName", v)}
                      suggestions={extractedSuggestions.patientName || []}
                      data-testid="input-patient-name" 
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Date of Birth</label>
                    <SuggestibleInput 
                      placeholder="MM/DD/YYYY"
                      value={formValues.dob}
                      onChange={(v) => updateFormValue("dob", v)}
                      suggestions={extractedSuggestions.dob || []}
                      data-testid="input-dob" 
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Chief Complaint</label>
                    <SuggestibleInput 
                      placeholder="Primary complaint" 
                      value={formValues.chiefComplaint}
                      onChange={(v) => updateFormValue("chiefComplaint", v)}
                      suggestions={extractedSuggestions.chiefComplaint || []}
                      data-testid="input-chief-complaint" 
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Allergies</label>
                    <SuggestibleInput 
                      placeholder="Known allergies" 
                      value={formValues.allergies}
                      onChange={(v) => updateFormValue("allergies", v)}
                      suggestions={extractedSuggestions.allergies || []}
                      data-testid="input-allergies" 
                    />
                  </div>
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-primary" />
                  Vitals
                </h2>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">Blood Pressure</span>
                    <SuggestibleInput 
                      className="w-32 text-right" 
                      placeholder="120/80" 
                      value={formValues.bp}
                      onChange={(v) => updateFormValue("bp", v)}
                      suggestions={extractedSuggestions.bp || []}
                      data-testid="input-bp" 
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">Pulse</span>
                    <SuggestibleInput 
                      className="w-32 text-right" 
                      placeholder="72 bpm" 
                      value={formValues.pulse}
                      onChange={(v) => updateFormValue("pulse", v)}
                      suggestions={extractedSuggestions.pulse || []}
                      data-testid="input-pulse" 
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">SpO2</span>
                    <SuggestibleInput 
                      className="w-32 text-right" 
                      placeholder="98%" 
                      value={formValues.spo2}
                      onChange={(v) => updateFormValue("spo2", v)}
                      suggestions={extractedSuggestions.spo2 || []}
                      data-testid="input-spo2" 
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">Respirations</span>
                    <SuggestibleInput 
                      className="w-32 text-right" 
                      placeholder="16/min" 
                      value={formValues.resp}
                      onChange={(v) => updateFormValue("resp", v)}
                      suggestions={extractedSuggestions.resp || []}
                      data-testid="input-resp" 
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">Temperature</span>
                    <SuggestibleInput 
                      className="w-32 text-right" 
                      placeholder="98.6°F" 
                      value={formValues.temp}
                      onChange={(v) => updateFormValue("temp", v)}
                      suggestions={extractedSuggestions.temp || []}
                      data-testid="input-temp" 
                    />
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-5">
              <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                PCR Narrative
              </h2>
              <Textarea
                placeholder="Describe the patient encounter, assessment findings, treatments provided, and patient response..."
                className="min-h-[200px]"
                data-testid="input-pcr-narrative"
              />
              <p className="text-xs text-muted-foreground mt-2">
                Use the Narrative Assistant in the sidebar to help write and enhance your narrative.
              </p>
            </Card>

            <div className="flex justify-end gap-3">
              <Button variant="outline" data-testid="button-save-draft">
                Save Draft
              </Button>
              <Button data-testid="button-submit-pcr">
                Submit PCR
              </Button>
            </div>
          </div>
        </main>
      </div>

      <Sidebar side="right" collapsible="icon">
        <SidebarHeader className="p-3 border-b border-sidebar-border">
          <h2 className="text-sm font-semibold">AI Assistant</h2>
        </SidebarHeader>
        <SidebarContent className="flex flex-col">
          <div className="p-2 border-b border-sidebar-border">
            <SidebarMenu>
              {tools.map((tool) => (
                <SidebarMenuItem key={tool.id}>
                  <SidebarMenuButton
                    onClick={() => setActiveTool(tool.id)}
                    isActive={activeTool === tool.id}
                    tooltip={tool.label}
                    data-testid={`button-tool-${tool.id}`}
                  >
                    <tool.icon className="w-4 h-4" />
                    <span>{tool.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </div>
          <div className="flex-1 overflow-hidden">
            {activeTool === "medical" && <MedicalAdvice />}
            {activeTool === "narrative" && <NarrativeAssistant />}
            {activeTool === "scanner" && <DocumentScanner onFieldsExtracted={handleFieldsExtracted} />}
          </div>
        </SidebarContent>
      </Sidebar>
    </>
  );
}
