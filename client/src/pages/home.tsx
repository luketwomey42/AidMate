import { useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { 
  Stethoscope, 
  FileText, 
  Camera, 
  Ambulance,
  Sun,
  Moon,
  User,
  Activity,
  Clipboard,
  Truck,
  Clock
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  chiefComplaint: ["chief complaint", "complaint", "presenting complaint", "reason for call", "my arm hurts", "pain", "hurts"],
  complaintDuration: ["duration", "how long", "minutes", "hours"],
  bodyLocation: ["location", "body", "arm", "leg", "chest", "head", "hand", "shoulder"],
  medicalHistory: ["medical history", "surgical history", "history", "asthma", "diabetes", "hypertension"],
  currentMedications: ["medications", "current medications", "meds", "albuterol", "aspirin"],
  allergies: ["allergies", "known allergies", "allergy", "drug allergies", "nkda", "medication allergies"],
  bp: ["blood pressure", "bp", "b/p", "systolic/diastolic", "140/70", "120/80"],
  pulse: ["pulse", "heart rate", "hr", "pulse rate", "bpm"],
  spo2: ["spo2", "oxygen saturation", "o2 sat", "pulse ox", "oxygen", "o2"],
  resp: ["respirations", "respiratory rate", "rr", "breathing rate", "resp rate"],
  temp: ["temperature", "temp", "body temperature"],
  causeOfInjury: ["cause of injury", "mechanism", "mvc", "fall", "assault"],
  injuryType: ["type of injury", "injury type", "blunt", "penetrating"],
  procedures: ["procedure", "treatment", "splinting", "bandage", "iv"],
  destination: ["destination", "hospital", "facility", "transport to"],
  dispatchReason: ["dispatch reason", "type of call", "response"],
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
  
  // PCR form values - comprehensive like real PCR
  const [formValues, setFormValues] = useState({
    // Dispatch Info
    dispatchReason: "",
    incidentAddress: "",
    // Patient Info
    patientName: "",
    dob: "",
    patientAddress: "",
    // Medical History
    medicalHistory: "",
    currentMedications: "",
    allergies: "",
    // Patient Condition
    chiefComplaint: "",
    complaintDuration: "",
    bodyLocation: "",
    primarySymptom: "",
    causeOfInjury: "",
    injuryType: "",
    // Vitals
    vitalsTime: "",
    bp: "",
    pulse: "",
    resp: "",
    spo2: "",
    temp: "",
    // Assessment
    mentalStatus: "",
    skinCondition: "",
    // Treatment
    procedures: "",
    // Transport
    transportMethod: "",
    destination: "",
    transportPriority: "",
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
          <div className="max-w-5xl mx-auto space-y-4">
            
            {/* Dispatch & Response Info */}
            <Card className="p-4">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                Dispatch Information
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Dispatch Reason</label>
                  <Select value={formValues.dispatchReason} onValueChange={(v) => updateFormValue("dispatchReason", v)}>
                    <SelectTrigger data-testid="select-dispatch-reason">
                      <SelectValue placeholder="Select reason" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mvc">MVC / Traffic Incident</SelectItem>
                      <SelectItem value="medical">Medical Emergency</SelectItem>
                      <SelectItem value="trauma">Trauma</SelectItem>
                      <SelectItem value="cardiac">Cardiac / Chest Pain</SelectItem>
                      <SelectItem value="respiratory">Respiratory Distress</SelectItem>
                      <SelectItem value="fall">Fall</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Incident Address</label>
                  <Input 
                    placeholder="600 Main Street"
                    value={formValues.incidentAddress}
                    onChange={(e) => updateFormValue("incidentAddress", e.target.value)}
                    data-testid="input-incident-address"
                  />
                </div>
              </div>
            </Card>

            {/* Patient Info & Medical History */}
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="p-4">
                <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" />
                  Patient Information
                </h2>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Patient Name</label>
                    <SuggestibleInput 
                      placeholder="Last, First" 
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
                    <label className="text-xs text-muted-foreground mb-1 block">Patient Address</label>
                    <Input 
                      placeholder="Home address"
                      value={formValues.patientAddress}
                      onChange={(e) => updateFormValue("patientAddress", e.target.value)}
                      data-testid="input-patient-address"
                    />
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  Medical History
                </h2>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Medical/Surgical History</label>
                    <SuggestibleInput 
                      placeholder="Asthma, Diabetes, etc." 
                      value={formValues.medicalHistory}
                      onChange={(v) => updateFormValue("medicalHistory", v)}
                      suggestions={extractedSuggestions.medicalHistory || []}
                      data-testid="input-medical-history" 
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Current Medications</label>
                    <SuggestibleInput 
                      placeholder="Albuterol, Metformin, etc."
                      value={formValues.currentMedications}
                      onChange={(v) => updateFormValue("currentMedications", v)}
                      suggestions={extractedSuggestions.currentMedications || []}
                      data-testid="input-medications" 
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Medication Allergies</label>
                    <SuggestibleInput 
                      placeholder="NKDA or list allergies"
                      value={formValues.allergies}
                      onChange={(v) => updateFormValue("allergies", v)}
                      suggestions={extractedSuggestions.allergies || []}
                      data-testid="input-allergies" 
                    />
                  </div>
                </div>
              </Card>
            </div>

            {/* Patient Condition / Assessment */}
            <Card className="p-4">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Clipboard className="w-4 h-4 text-primary" />
                Patient Condition / Assessment
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Chief Complaint</label>
                    <SuggestibleInput 
                      placeholder="My arm hurts" 
                      value={formValues.chiefComplaint}
                      onChange={(v) => updateFormValue("chiefComplaint", v)}
                      suggestions={extractedSuggestions.chiefComplaint || []}
                      data-testid="input-chief-complaint" 
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Duration</label>
                      <SuggestibleInput 
                        placeholder="10 minutes"
                        value={formValues.complaintDuration}
                        onChange={(v) => updateFormValue("complaintDuration", v)}
                        suggestions={extractedSuggestions.complaintDuration || []}
                        data-testid="input-duration" 
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Body Location</label>
                      <SuggestibleInput 
                        placeholder="Right arm"
                        value={formValues.bodyLocation}
                        onChange={(v) => updateFormValue("bodyLocation", v)}
                        suggestions={extractedSuggestions.bodyLocation || []}
                        data-testid="input-body-location" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Primary Symptom</label>
                    <Select value={formValues.primarySymptom} onValueChange={(v) => updateFormValue("primarySymptom", v)}>
                      <SelectTrigger data-testid="select-primary-symptom">
                        <SelectValue placeholder="Select symptom" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pain-arm">Pain - Shoulder, Arm, Hand</SelectItem>
                        <SelectItem value="pain-chest">Pain - Chest</SelectItem>
                        <SelectItem value="pain-abdomen">Pain - Abdomen</SelectItem>
                        <SelectItem value="pain-head">Pain - Head</SelectItem>
                        <SelectItem value="shortness-breath">Shortness of Breath</SelectItem>
                        <SelectItem value="altered-mental">Altered Mental Status</SelectItem>
                        <SelectItem value="bleeding">Bleeding</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Cause of Injury</label>
                    <SuggestibleInput 
                      placeholder="MVC - driver"
                      value={formValues.causeOfInjury}
                      onChange={(v) => updateFormValue("causeOfInjury", v)}
                      suggestions={extractedSuggestions.causeOfInjury || []}
                      data-testid="input-cause-injury" 
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Type of Injury</label>
                    <Select value={formValues.injuryType} onValueChange={(v) => updateFormValue("injuryType", v)}>
                      <SelectTrigger data-testid="select-injury-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="blunt">Blunt</SelectItem>
                        <SelectItem value="penetrating">Penetrating</SelectItem>
                        <SelectItem value="burn">Burn</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Mental Status</label>
                      <Select value={formValues.mentalStatus} onValueChange={(v) => updateFormValue("mentalStatus", v)}>
                        <SelectTrigger data-testid="select-mental-status">
                          <SelectValue placeholder="A&O x4" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="aox4">A&O x4</SelectItem>
                          <SelectItem value="aox3">A&O x3</SelectItem>
                          <SelectItem value="aox2">A&O x2</SelectItem>
                          <SelectItem value="aox1">A&O x1</SelectItem>
                          <SelectItem value="unresponsive">Unresponsive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Skin</label>
                      <Select value={formValues.skinCondition} onValueChange={(v) => updateFormValue("skinCondition", v)}>
                        <SelectTrigger data-testid="select-skin">
                          <SelectValue placeholder="Normal" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal/Dry</SelectItem>
                          <SelectItem value="pale">Pale</SelectItem>
                          <SelectItem value="diaphoretic">Diaphoretic</SelectItem>
                          <SelectItem value="cyanotic">Cyanotic</SelectItem>
                          <SelectItem value="flushed">Flushed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Vitals & Treatment */}
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="p-4">
                <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  Vitals
                </h2>
                <div className="space-y-2">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Time Taken</label>
                    <Input 
                      type="time"
                      value={formValues.vitalsTime}
                      onChange={(e) => updateFormValue("vitalsTime", e.target.value)}
                      data-testid="input-vitals-time"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">BP</label>
                      <SuggestibleInput 
                        placeholder="140/70" 
                        value={formValues.bp}
                        onChange={(v) => updateFormValue("bp", v)}
                        suggestions={extractedSuggestions.bp || []}
                        data-testid="input-bp" 
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Pulse</label>
                      <SuggestibleInput 
                        placeholder="80" 
                        value={formValues.pulse}
                        onChange={(v) => updateFormValue("pulse", v)}
                        suggestions={extractedSuggestions.pulse || []}
                        data-testid="input-pulse" 
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Resp</label>
                      <SuggestibleInput 
                        placeholder="18" 
                        value={formValues.resp}
                        onChange={(v) => updateFormValue("resp", v)}
                        suggestions={extractedSuggestions.resp || []}
                        data-testid="input-resp" 
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">SpO2</label>
                      <SuggestibleInput 
                        placeholder="98%" 
                        value={formValues.spo2}
                        onChange={(v) => updateFormValue("spo2", v)}
                        suggestions={extractedSuggestions.spo2 || []}
                        data-testid="input-spo2" 
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Temp</label>
                      <SuggestibleInput 
                        placeholder="98.6" 
                        value={formValues.temp}
                        onChange={(v) => updateFormValue("temp", v)}
                        suggestions={extractedSuggestions.temp || []}
                        data-testid="input-temp" 
                      />
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-primary" />
                  Treatment
                </h2>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Procedures Performed</label>
                    <SuggestibleInput 
                      placeholder="Splinting, Bandaging, etc."
                      value={formValues.procedures}
                      onChange={(v) => updateFormValue("procedures", v)}
                      suggestions={extractedSuggestions.procedures || []}
                      data-testid="input-procedures" 
                    />
                  </div>
                </div>
              </Card>
            </div>

            {/* Transport */}
            <Card className="p-4">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Truck className="w-4 h-4 text-primary" />
                Transport
              </h2>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Transport Method</label>
                  <Select value={formValues.transportMethod} onValueChange={(v) => updateFormValue("transportMethod", v)}>
                    <SelectTrigger data-testid="select-transport-method">
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ground">Ground Ambulance</SelectItem>
                      <SelectItem value="helicopter">Helicopter</SelectItem>
                      <SelectItem value="fixed-wing">Fixed Wing</SelectItem>
                      <SelectItem value="no-transport">No Transport</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Destination</label>
                  <SuggestibleInput 
                    placeholder="Hospital name"
                    value={formValues.destination}
                    onChange={(v) => updateFormValue("destination", v)}
                    suggestions={extractedSuggestions.destination || []}
                    data-testid="input-destination" 
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Transport Priority</label>
                  <Select value={formValues.transportPriority} onValueChange={(v) => updateFormValue("transportPriority", v)}>
                    <SelectTrigger data-testid="select-transport-priority">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="emergent">Emergent (Lights/Sirens)</SelectItem>
                      <SelectItem value="non-emergent">Non-Emergent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </Card>

            {/* Narrative */}
            <Card className="p-4">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Narrative
              </h2>
              <Textarea
                placeholder="Describe the patient encounter, assessment findings, treatments provided, and patient response..."
                className="min-h-[150px]"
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
