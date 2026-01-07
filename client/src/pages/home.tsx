import { useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Clock,
  MapPin,
  Heart,
  Shield,
  Bot,
  BotOff,
  Download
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
import { downloadNEMSISXml } from "@/lib/nemsis-export";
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
  const [aiEnabled, setAiEnabled] = useState(true);
  const { theme, setTheme } = useTheme();
  
  // Extracted fields from document scanner, organized by PCR field
  const [extractedSuggestions, setExtractedSuggestions] = useState<Record<string, ExtractedField[]>>({});
  
  // PCR form values - matching real SIREN PCR structure
  const [formValues, setFormValues] = useState({
    // Response Times
    dispatchNotified: "",
    unitDispatched: "",
    enroute: "",
    arriveScene: "",
    patientContact: "",
    enRouteHospital: "",
    arrivedDestination: "",
    unitInService: "",
    // Dispatch Info
    typeOfCall: "",
    dispatchReason: "",
    emdPerformed: "",
    incidentNumber: "",
    // Response
    unitRole: "",
    unitCallSign: "",
    vehicleNumber: "",
    responderLevel: "",
    crewMember1: "",
    crewMember2: "",
    emsShift: "",
    responseUrgency: "",
    responseMode: "",
    trafficAlert: "",
    // Incident Location
    locationType: "",
    streetAddress: "",
    incidentZip: "",
    // Scene
    firstOnScene: "",
    otherAgencies: "",
    // Situation
    numPatients: "",
    disposition: "",
    possibleInjury: "",
    cardiacArrest: "",
    // Patient Info
    patientName: "",
    dob: "",
    patientAddress: "",
    guardianContact: "",
    // Medical History
    barriersToPatientCare: "",
    medicalHistory: "",
    currentMedications: "",
    medicationAllergies: "",
    environmentalAllergies: "",
    historyObtainedFrom: "",
    pregnancy: "",
    advanceDirectives: "",
    // Patient Condition - Assessment
    initialAcuity: "",
    chiefComplaint: "",
    complaintType: "",
    complaintDuration: "",
    complaintDurationUnits: "",
    bodyLocation: "",
    organSystem: "",
    primarySymptom: "",
    symptomOnset: "",
    otherSymptoms: "",
    primaryDiagnosis: "",
    otherDiagnoses: "",
    alcoholDrugSigns: "",
    // Injury/Trauma
    causeOfInjury: "",
    injuryType: "",
    vehicleImpactArea: "",
    patientLocationInVehicle: "",
    airbagDeployment: "",
    safetyEquipment: "",
    traumaTriageFactor: "",
    traumaCenterCriteria: "",
    // Spinal Assessment
    spinalMechanismOfInjury: "",
    // Vitals
    vitalsTime: "",
    vitalsPriorToEMS: "",
    bp: "",
    pulse: "",
    resp: "",
    spo2: "",
    temp: "",
    // Assessment
    mentalStatus: "",
    neurological: "",
    headAssessment: "",
    faceAssessment: "",
    eyesAssessment: "",
    neckAssessment: "",
    chestLungsAssessment: "",
    abdomenAssessment: "",
    pelvisAssessment: "",
    backSpineAssessment: "",
    extremitiesAssessment: "",
    skinAssessment: "",
    // Treatment
    protocolUsed: "",
    procedureTime: "",
    procedureCrew: "",
    procedureType: "",
    procedureSuccessful: "",
    procedureResponse: "",
    // Transport
    howMovedToAmbulance: "",
    positionDuringTransport: "",
    transportMethod: "",
    transportPriority: "",
    transportTrafficAlert: "",
    finalAcuity: "",
    destinationName: "",
    destinationType: "",
    destinationReason: "",
    transportDelay: "",
    turnAroundDelay: "",
    // Narrative
    narrative: "",
    loadedMiles: "",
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
          // Only add if this exact value doesn't already exist (allow multiple different values)
          const valueExists = updated[pcrField].some(f => f.value.toLowerCase() === field.value.toLowerCase());
          if (!valueExists) {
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
            <SidebarTrigger data-testid="button-sidebar-toggle" />
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <Tabs defaultValue="dispatch" className="h-full flex flex-col">
            {/* Tab Navigation - matching real PCR tabs */}
            <div className="border-b bg-muted/30 px-4 sticky top-0 z-40">
              <TabsList className="h-10 bg-transparent gap-1">
                <TabsTrigger value="dispatch" className="text-xs" data-testid="tab-dispatch">Dispatch Info</TabsTrigger>
                <TabsTrigger value="response" className="text-xs" data-testid="tab-response">Response</TabsTrigger>
                <TabsTrigger value="patient" className="text-xs" data-testid="tab-patient">Patient Info</TabsTrigger>
                <TabsTrigger value="condition" className="text-xs" data-testid="tab-condition">Patient Condition</TabsTrigger>
                <TabsTrigger value="provider" className="text-xs" data-testid="tab-provider">Provider Action</TabsTrigger>
                <TabsTrigger value="transport" className="text-xs" data-testid="tab-transport">Transport</TabsTrigger>
                <TabsTrigger value="narrative" className="text-xs" data-testid="tab-narrative">Narrative</TabsTrigger>
              </TabsList>
            </div>

            <div className="flex-1 overflow-auto p-4">
              {/* DISPATCH INFO TAB */}
              <TabsContent value="dispatch" className="mt-0 space-y-4">
                {/* Response Times Panel */}
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Response Times</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Dispatch Notified</label>
                      <Input type="time" value={formValues.dispatchNotified} onChange={(e) => updateFormValue("dispatchNotified", e.target.value)} data-testid="input-dispatch-notified" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Unit Dispatched</label>
                      <Input type="time" value={formValues.unitDispatched} onChange={(e) => updateFormValue("unitDispatched", e.target.value)} data-testid="input-unit-dispatched" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Enroute</label>
                      <Input type="time" value={formValues.enroute} onChange={(e) => updateFormValue("enroute", e.target.value)} data-testid="input-enroute" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Arrive Scene</label>
                      <Input type="time" value={formValues.arriveScene} onChange={(e) => updateFormValue("arriveScene", e.target.value)} data-testid="input-arrive-scene" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Patient Contact</label>
                      <Input type="time" value={formValues.patientContact} onChange={(e) => updateFormValue("patientContact", e.target.value)} data-testid="input-patient-contact" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">En Route Hospital</label>
                      <Input type="time" value={formValues.enRouteHospital} onChange={(e) => updateFormValue("enRouteHospital", e.target.value)} data-testid="input-enroute-hospital" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Arrived Destination</label>
                      <Input type="time" value={formValues.arrivedDestination} onChange={(e) => updateFormValue("arrivedDestination", e.target.value)} data-testid="input-arrived-destination" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Unit In Service</label>
                      <Input type="time" value={formValues.unitInService} onChange={(e) => updateFormValue("unitInService", e.target.value)} data-testid="input-unit-in-service" />
                    </div>
                  </div>
                </Card>

                {/* Dispatch Information Panel */}
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Dispatch Information</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Type of Call</label>
                      <Select value={formValues.typeOfCall} onValueChange={(v) => updateFormValue("typeOfCall", v)}>
                        <SelectTrigger data-testid="select-type-of-call"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="911-scene">911 Response (Scene)</SelectItem>
                          <SelectItem value="911-transfer">911 Response (Transfer)</SelectItem>
                          <SelectItem value="interfacility">Interfacility Transfer</SelectItem>
                          <SelectItem value="mutual-aid">Mutual Aid</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Dispatch Reason</label>
                      <Select value={formValues.dispatchReason} onValueChange={(v) => updateFormValue("dispatchReason", v)}>
                        <SelectTrigger data-testid="select-dispatch-reason"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mvc">MVC / Traffic / Transportation Incident</SelectItem>
                          <SelectItem value="chest-pain">Chest Pain / Cardiac</SelectItem>
                          <SelectItem value="breathing">Breathing Problem</SelectItem>
                          <SelectItem value="fall">Fall</SelectItem>
                          <SelectItem value="unconscious">Unconscious / Unresponsive</SelectItem>
                          <SelectItem value="trauma">Traumatic Injury</SelectItem>
                          <SelectItem value="medical">Medical Emergency - Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">EMD Performed</label>
                      <Select value={formValues.emdPerformed} onValueChange={(v) => updateFormValue("emdPerformed", v)}>
                        <SelectTrigger data-testid="select-emd"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes-instructions">Yes, Pre-arrival instructions given</SelectItem>
                          <SelectItem value="yes-unknown">Yes, Unknown if instructions given</SelectItem>
                          <SelectItem value="no">No</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Incident Number</label>
                      <Input value={formValues.incidentNumber} onChange={(e) => updateFormValue("incidentNumber", e.target.value)} placeholder="Enter incident #" data-testid="input-incident-number" />
                    </div>
                  </div>
                </Card>
              </TabsContent>

              {/* RESPONSE TAB */}
              <TabsContent value="response" className="mt-0 space-y-4">
                {/* Responding Unit Panel */}
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Responding Unit</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Primary Role of Unit</label>
                      <Select value={formValues.unitRole} onValueChange={(v) => updateFormValue("unitRole", v)}>
                        <SelectTrigger data-testid="select-unit-role"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="als-transport">ALS Ground Transport</SelectItem>
                          <SelectItem value="bls-transport">BLS Ground Transport</SelectItem>
                          <SelectItem value="als-nontransport">ALS Non-Transport</SelectItem>
                          <SelectItem value="first-response">First Response</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Highest Responder Level</label>
                      <Select value={formValues.responderLevel} onValueChange={(v) => updateFormValue("responderLevel", v)}>
                        <SelectTrigger data-testid="select-responder-level"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="paramedic">Paramedic</SelectItem>
                          <SelectItem value="aemt">AEMT</SelectItem>
                          <SelectItem value="emt">EMT</SelectItem>
                          <SelectItem value="emr">EMR</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Unit Call Sign</label>
                      <Input value={formValues.unitCallSign} onChange={(e) => updateFormValue("unitCallSign", e.target.value)} placeholder="Unit call sign" data-testid="input-call-sign" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Vehicle Number</label>
                      <Input value={formValues.vehicleNumber} onChange={(e) => updateFormValue("vehicleNumber", e.target.value)} placeholder="Vehicle #" data-testid="input-vehicle-number" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Crew Member 1</label>
                      <Input value={formValues.crewMember1} onChange={(e) => updateFormValue("crewMember1", e.target.value)} placeholder="Name / ID" data-testid="input-crew-1" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Crew Member 2</label>
                      <Input value={formValues.crewMember2} onChange={(e) => updateFormValue("crewMember2", e.target.value)} placeholder="Name / ID" data-testid="input-crew-2" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Response Mode</label>
                      <Select value={formValues.responseMode} onValueChange={(v) => updateFormValue("responseMode", v)}>
                        <SelectTrigger data-testid="select-response-mode"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="emergent">Emergent (Immediate Response)</SelectItem>
                          <SelectItem value="non-emergent">Non-Emergent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Traffic Alert</label>
                      <Select value={formValues.trafficAlert} onValueChange={(v) => updateFormValue("trafficAlert", v)}>
                        <SelectTrigger data-testid="select-traffic-alert"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="lights-sirens">Lights and Sirens</SelectItem>
                          <SelectItem value="lights-only">Lights Only</SelectItem>
                          <SelectItem value="none">No Lights or Sirens</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>

                {/* Incident Location Panel */}
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Incident Location</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Location Type</label>
                      <Select value={formValues.locationType} onValueChange={(v) => updateFormValue("locationType", v)}>
                        <SelectTrigger data-testid="select-location-type"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="street">Local/Residential/Business Road or Street</SelectItem>
                          <SelectItem value="highway">Highway/Freeway</SelectItem>
                          <SelectItem value="residence">Private Residence</SelectItem>
                          <SelectItem value="healthcare">Healthcare Facility</SelectItem>
                          <SelectItem value="public">Public Building</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Incident Zip Code</label>
                      <Input value={formValues.incidentZip} onChange={(e) => updateFormValue("incidentZip", e.target.value)} placeholder="Zip code" data-testid="input-incident-zip" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs text-muted-foreground mb-1 block">Street Address</label>
                      <Input value={formValues.streetAddress} onChange={(e) => updateFormValue("streetAddress", e.target.value)} placeholder="600 Main Street" data-testid="input-street-address" />
                    </div>
                  </div>
                </Card>

                {/* Scene & Situation Panel */}
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Scene / Situation</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">First EMS Unit on Scene?</label>
                      <Select value={formValues.firstOnScene} onValueChange={(v) => updateFormValue("firstOnScene", v)}>
                        <SelectTrigger data-testid="select-first-on-scene"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">Yes</SelectItem>
                          <SelectItem value="no">No</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Other Agencies on Scene</label>
                      <Input value={formValues.otherAgencies} onChange={(e) => updateFormValue("otherAgencies", e.target.value)} placeholder="Fire, Police, etc." data-testid="input-other-agencies" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Number of Patients</label>
                      <Select value={formValues.numPatients} onValueChange={(v) => updateFormValue("numPatients", v)}>
                        <SelectTrigger data-testid="select-num-patients"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="single">Single</SelectItem>
                          <SelectItem value="multiple">Multiple</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Patient Disposition</label>
                      <Select value={formValues.disposition} onValueChange={(v) => updateFormValue("disposition", v)}>
                        <SelectTrigger data-testid="select-disposition"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="treated-transported">Patient Treated, Transported by this EMS Unit</SelectItem>
                          <SelectItem value="treated-other">Patient Treated, Transported by Another EMS Unit</SelectItem>
                          <SelectItem value="treated-refused">Patient Treated, Refused Transport</SelectItem>
                          <SelectItem value="no-patient">No Patient Found</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Possible Injury?</label>
                      <Select value={formValues.possibleInjury} onValueChange={(v) => updateFormValue("possibleInjury", v)}>
                        <SelectTrigger data-testid="select-possible-injury"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">Yes</SelectItem>
                          <SelectItem value="no">No</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Cardiac Arrest?</label>
                      <Select value={formValues.cardiacArrest} onValueChange={(v) => updateFormValue("cardiacArrest", v)}>
                        <SelectTrigger data-testid="select-cardiac-arrest"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="no">No</SelectItem>
                          <SelectItem value="yes-prior">Yes, Prior to EMS Arrival</SelectItem>
                          <SelectItem value="yes-after">Yes, After EMS Arrival</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>
              </TabsContent>

              {/* PATIENT INFO TAB */}
              <TabsContent value="patient" className="mt-0 space-y-4">
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Patient Information</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Patient Name</label>
                      <SuggestibleInput value={formValues.patientName} onChange={(v) => updateFormValue("patientName", v)} suggestions={extractedSuggestions.patientName || []} placeholder="Last, First" data-testid="input-patient-name" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Date of Birth</label>
                      <SuggestibleInput value={formValues.dob} onChange={(v) => updateFormValue("dob", v)} suggestions={extractedSuggestions.dob || []} placeholder="MM/DD/YYYY" data-testid="input-dob" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs text-muted-foreground mb-1 block">Patient Address</label>
                      <Input value={formValues.patientAddress} onChange={(e) => updateFormValue("patientAddress", e.target.value)} placeholder="Address" data-testid="input-patient-address" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs text-muted-foreground mb-1 block">Guardian / Emergency Contact</label>
                      <Input value={formValues.guardianContact} onChange={(e) => updateFormValue("guardianContact", e.target.value)} placeholder="Name and phone" data-testid="input-guardian" />
                    </div>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Medical History</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Barriers to Patient Care</label>
                      <Select value={formValues.barriersToPatientCare} onValueChange={(v) => updateFormValue("barriersToPatientCare", v)}>
                        <SelectTrigger data-testid="select-barriers"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None Noted</SelectItem>
                          <SelectItem value="language">Language Barrier</SelectItem>
                          <SelectItem value="hearing">Hearing Impaired</SelectItem>
                          <SelectItem value="vision">Vision Impaired</SelectItem>
                          <SelectItem value="cognitive">Cognitive Impairment</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Medical History Obtained From</label>
                      <Select value={formValues.historyObtainedFrom} onValueChange={(v) => updateFormValue("historyObtainedFrom", v)}>
                        <SelectTrigger data-testid="select-history-from"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="patient">Patient</SelectItem>
                          <SelectItem value="family">Family Member</SelectItem>
                          <SelectItem value="bystander">Bystander</SelectItem>
                          <SelectItem value="ems">Other EMS Provider</SelectItem>
                          <SelectItem value="records">Medical Records</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Medical/Surgical History</label>
                      <SuggestibleInput value={formValues.medicalHistory} onChange={(v) => updateFormValue("medicalHistory", v)} suggestions={extractedSuggestions.medicalHistory || []} placeholder="Asthma, Diabetes, etc." data-testid="input-medical-history" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Current Medications</label>
                      <SuggestibleInput value={formValues.currentMedications} onChange={(v) => updateFormValue("currentMedications", v)} suggestions={extractedSuggestions.currentMedications || []} placeholder="Albuterol, etc." data-testid="input-medications" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Medication Allergies</label>
                      <SuggestibleInput value={formValues.medicationAllergies} onChange={(v) => updateFormValue("medicationAllergies", v)} suggestions={extractedSuggestions.allergies || []} placeholder="NKDA" data-testid="input-med-allergies" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Environmental/Food Allergies</label>
                      <Input value={formValues.environmentalAllergies} onChange={(e) => updateFormValue("environmentalAllergies", e.target.value)} placeholder="None" data-testid="input-env-allergies" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Pregnancy</label>
                      <Select value={formValues.pregnancy} onValueChange={(v) => updateFormValue("pregnancy", v)}>
                        <SelectTrigger data-testid="select-pregnancy"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="no">No</SelectItem>
                          <SelectItem value="yes">Yes</SelectItem>
                          <SelectItem value="na">N/A</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Advance Directives</label>
                      <Select value={formValues.advanceDirectives} onValueChange={(v) => updateFormValue("advanceDirectives", v)}>
                        <SelectTrigger data-testid="select-directives"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="dnr">DNR</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>
              </TabsContent>

              {/* PATIENT CONDITION TAB */}
              <TabsContent value="condition" className="mt-0 space-y-4">
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Assessment</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Initial Patient Acuity</label>
                      <Select value={formValues.initialAcuity} onValueChange={(v) => updateFormValue("initialAcuity", v)}>
                        <SelectTrigger data-testid="select-initial-acuity"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="critical">Critical (Life Threatening)</SelectItem>
                          <SelectItem value="emergent">Emergent (Time Sensitive)</SelectItem>
                          <SelectItem value="unstable">Potentially Unstable</SelectItem>
                          <SelectItem value="stable">Stable</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Complaint Type</label>
                      <Select value={formValues.complaintType} onValueChange={(v) => updateFormValue("complaintType", v)}>
                        <SelectTrigger data-testid="select-complaint-type"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="primary">Primary</SelectItem>
                          <SelectItem value="secondary">Secondary</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs text-muted-foreground mb-1 block">Chief Complaint</label>
                      <SuggestibleInput value={formValues.chiefComplaint} onChange={(v) => updateFormValue("chiefComplaint", v)} suggestions={extractedSuggestions.chiefComplaint || []} placeholder="My arm hurts" data-testid="input-chief-complaint" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Duration of Complaint</label>
                      <div className="flex gap-2">
                        <Input value={formValues.complaintDuration} onChange={(e) => updateFormValue("complaintDuration", e.target.value)} placeholder="10" className="w-20" data-testid="input-duration" />
                        <Select value={formValues.complaintDurationUnits} onValueChange={(v) => updateFormValue("complaintDurationUnits", v)}>
                          <SelectTrigger data-testid="select-duration-units"><SelectValue placeholder="Units" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="minutes">Minutes</SelectItem>
                            <SelectItem value="hours">Hours</SelectItem>
                            <SelectItem value="days">Days</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Date/Time of Symptom Onset</label>
                      <Input type="time" value={formValues.symptomOnset} onChange={(e) => updateFormValue("symptomOnset", e.target.value)} data-testid="input-symptom-onset" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Location on Body</label>
                      <SuggestibleInput value={formValues.bodyLocation} onChange={(v) => updateFormValue("bodyLocation", v)} suggestions={extractedSuggestions.bodyLocation || []} placeholder="Hand, Arm, Shoulder" data-testid="input-body-location" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Organ/Body System</label>
                      <Select value={formValues.organSystem} onValueChange={(v) => updateFormValue("organSystem", v)}>
                        <SelectTrigger data-testid="select-organ-system"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="musculoskeletal">Musculoskeletal/Skin</SelectItem>
                          <SelectItem value="cardiovascular">Cardiovascular</SelectItem>
                          <SelectItem value="respiratory">Respiratory</SelectItem>
                          <SelectItem value="neurological">Neurological</SelectItem>
                          <SelectItem value="gi">Gastrointestinal</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Primary Symptom</label>
                      <Select value={formValues.primarySymptom} onValueChange={(v) => updateFormValue("primarySymptom", v)}>
                        <SelectTrigger data-testid="select-primary-symptom"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pain-arm">Pain, Shoulder, Arm, Hand</SelectItem>
                          <SelectItem value="pain-chest">Pain, Chest</SelectItem>
                          <SelectItem value="pain-abdomen">Pain, Abdomen</SelectItem>
                          <SelectItem value="shortness-breath">Shortness of Breath</SelectItem>
                          <SelectItem value="altered-mental">Altered Mental Status</SelectItem>
                          <SelectItem value="bleeding">Bleeding</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Provider's Primary Diagnosis</label>
                      <Input value={formValues.primaryDiagnosis} onChange={(e) => updateFormValue("primaryDiagnosis", e.target.value)} placeholder="Injury, Wrist, Hand or Fingers" data-testid="input-primary-diagnosis" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Other Associated Symptoms</label>
                      <Input value={formValues.otherSymptoms} onChange={(e) => updateFormValue("otherSymptoms", e.target.value)} placeholder="None" data-testid="input-other-symptoms" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Alcohol/Drug Signs</label>
                      <Input value={formValues.alcoholDrugSigns} onChange={(e) => updateFormValue("alcoholDrugSigns", e.target.value)} placeholder="None observed" data-testid="input-alcohol-drug" />
                    </div>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Injury / Trauma</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Cause of Injury</label>
                      <Select value={formValues.causeOfInjury} onValueChange={(v) => updateFormValue("causeOfInjury", v)}>
                        <SelectTrigger data-testid="select-cause-injury"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mvc-driver">MVC - Injured occupant (driver/passenger)</SelectItem>
                          <SelectItem value="fall">Fall</SelectItem>
                          <SelectItem value="assault">Assault</SelectItem>
                          <SelectItem value="machinery">Machinery</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Type of Injury</label>
                      <Select value={formValues.injuryType} onValueChange={(v) => updateFormValue("injuryType", v)}>
                        <SelectTrigger data-testid="select-injury-type"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="blunt">Blunt</SelectItem>
                          <SelectItem value="penetrating">Penetrating</SelectItem>
                          <SelectItem value="burn">Burn</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Vehicle Impact Area</label>
                      <Input value={formValues.vehicleImpactArea} onChange={(e) => updateFormValue("vehicleImpactArea", e.target.value)} placeholder="e.g., 2 (clock position)" data-testid="input-impact-area" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Patient Location in Vehicle</label>
                      <Select value={formValues.patientLocationInVehicle} onValueChange={(v) => updateFormValue("patientLocationInVehicle", v)}>
                        <SelectTrigger data-testid="select-vehicle-location"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="front-left">Front Seat - Left Side (Driver)</SelectItem>
                          <SelectItem value="front-right">Front Seat - Right Side (Passenger)</SelectItem>
                          <SelectItem value="rear-left">Rear Seat - Left</SelectItem>
                          <SelectItem value="rear-right">Rear Seat - Right</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Airbag Deployment</label>
                      <Select value={formValues.airbagDeployment} onValueChange={(v) => updateFormValue("airbagDeployment", v)}>
                        <SelectTrigger data-testid="select-airbag"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="deployed">Deployed</SelectItem>
                          <SelectItem value="not-deployed">Not Deployed</SelectItem>
                          <SelectItem value="no-airbag">No Airbag Present</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Safety Equipment Used</label>
                      <Select value={formValues.safetyEquipment} onValueChange={(v) => updateFormValue("safetyEquipment", v)}>
                        <SelectTrigger data-testid="select-safety-equipment"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="seatbelt">Seatbelt</SelectItem>
                          <SelectItem value="child-seat">Child Safety Seat</SelectItem>
                          <SelectItem value="helmet">Helmet</SelectItem>
                          <SelectItem value="none">None</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>
              </TabsContent>

              {/* PROVIDER ACTION TAB */}
              <TabsContent value="provider" className="mt-0 space-y-4">
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Vitals</h3>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Date/Time</label>
                      <Input type="time" value={formValues.vitalsTime} onChange={(e) => updateFormValue("vitalsTime", e.target.value)} data-testid="input-vitals-time" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">BP</label>
                      <SuggestibleInput value={formValues.bp} onChange={(v) => updateFormValue("bp", v)} suggestions={extractedSuggestions.bp || []} placeholder="140/70" data-testid="input-bp" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Resp</label>
                      <SuggestibleInput value={formValues.resp} onChange={(v) => updateFormValue("resp", v)} suggestions={extractedSuggestions.resp || []} placeholder="18" data-testid="input-resp" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Pulse</label>
                      <SuggestibleInput value={formValues.pulse} onChange={(v) => updateFormValue("pulse", v)} suggestions={extractedSuggestions.pulse || []} placeholder="80" data-testid="input-pulse" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">SpO2</label>
                      <SuggestibleInput value={formValues.spo2} onChange={(v) => updateFormValue("spo2", v)} suggestions={extractedSuggestions.spo2 || []} placeholder="98%" data-testid="input-spo2" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Temp</label>
                      <SuggestibleInput value={formValues.temp} onChange={(v) => updateFormValue("temp", v)} suggestions={extractedSuggestions.temp || []} placeholder="98.6" data-testid="input-temp" />
                    </div>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Medical Assessment</h3>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Mental Status</label>
                      <Select value={formValues.mentalStatus} onValueChange={(v) => updateFormValue("mentalStatus", v)}>
                        <SelectTrigger data-testid="select-mental-status"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="aox4">Oriented to Event, Person, Place, Time</SelectItem>
                          <SelectItem value="aox3">A&O x3</SelectItem>
                          <SelectItem value="confused">Confused</SelectItem>
                          <SelectItem value="unresponsive">Unresponsive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Neurological</label>
                      <Select value={formValues.neurological} onValueChange={(v) => updateFormValue("neurological", v)}>
                        <SelectTrigger data-testid="select-neurological"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="tremors">Tremors</SelectItem>
                          <SelectItem value="weakness">Weakness</SelectItem>
                          <SelectItem value="numbness">Numbness/Tingling</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Head</label>
                      <Select value={formValues.headAssessment} onValueChange={(v) => updateFormValue("headAssessment", v)}>
                        <SelectTrigger data-testid="select-head"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="laceration">Laceration</SelectItem>
                          <SelectItem value="contusion">Contusion</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Face</label>
                      <Select value={formValues.faceAssessment} onValueChange={(v) => updateFormValue("faceAssessment", v)}>
                        <SelectTrigger data-testid="select-face"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="asymmetry">Asymmetry</SelectItem>
                          <SelectItem value="laceration">Laceration</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Eyes</label>
                      <Input value={formValues.eyesAssessment} onChange={(e) => updateFormValue("eyesAssessment", e.target.value)} placeholder="PERRL, 5mm" data-testid="input-eyes" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Neck</label>
                      <Select value={formValues.neckAssessment} onValueChange={(v) => updateFormValue("neckAssessment", v)}>
                        <SelectTrigger data-testid="select-neck"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="jvd">JVD Present</SelectItem>
                          <SelectItem value="tenderness">Tenderness</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Chest/Lungs</label>
                      <Select value={formValues.chestLungsAssessment} onValueChange={(v) => updateFormValue("chestLungsAssessment", v)}>
                        <SelectTrigger data-testid="select-chest"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="wheezes">Wheezes</SelectItem>
                          <SelectItem value="rales">Rales</SelectItem>
                          <SelectItem value="diminished">Diminished Breath Sounds</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Abdomen</label>
                      <Select value={formValues.abdomenAssessment} onValueChange={(v) => updateFormValue("abdomenAssessment", v)}>
                        <SelectTrigger data-testid="select-abdomen"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal, Soft, Non-tender</SelectItem>
                          <SelectItem value="tender">Tender</SelectItem>
                          <SelectItem value="rigid">Rigid</SelectItem>
                          <SelectItem value="distended">Distended</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Skin</label>
                      <Select value={formValues.skinAssessment} onValueChange={(v) => updateFormValue("skinAssessment", v)}>
                        <SelectTrigger data-testid="select-skin"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="dry">Dry</SelectItem>
                          <SelectItem value="diaphoretic">Diaphoretic</SelectItem>
                          <SelectItem value="pale">Pale</SelectItem>
                          <SelectItem value="cyanotic">Cyanotic</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Extremities</label>
                      <Input value={formValues.extremitiesAssessment} onChange={(e) => updateFormValue("extremitiesAssessment", e.target.value)} placeholder="Right arm: abrasion, contusion" data-testid="input-extremities" />
                    </div>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Treatment</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Protocol Used</label>
                      <Input value={formValues.protocolUsed} onChange={(e) => updateFormValue("protocolUsed", e.target.value)} placeholder="General - Routine Patient Care" data-testid="input-protocol" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Procedure Time</label>
                      <Input type="time" value={formValues.procedureTime} onChange={(e) => updateFormValue("procedureTime", e.target.value)} data-testid="input-procedure-time" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Procedure Performed</label>
                      <Select value={formValues.procedureType} onValueChange={(v) => updateFormValue("procedureType", v)}>
                        <SelectTrigger data-testid="select-procedure"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="splinting">Splinting</SelectItem>
                          <SelectItem value="bandaging">Bandaging</SelectItem>
                          <SelectItem value="iv">IV Access</SelectItem>
                          <SelectItem value="oxygen">Oxygen Therapy</SelectItem>
                          <SelectItem value="medication">Medication Administration</SelectItem>
                          <SelectItem value="spinal">Spinal Immobilization</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Procedure Successful</label>
                      <Select value={formValues.procedureSuccessful} onValueChange={(v) => updateFormValue("procedureSuccessful", v)}>
                        <SelectTrigger data-testid="select-procedure-success"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">Yes</SelectItem>
                          <SelectItem value="no">No</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Response to Procedure</label>
                      <Select value={formValues.procedureResponse} onValueChange={(v) => updateFormValue("procedureResponse", v)}>
                        <SelectTrigger data-testid="select-procedure-response"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="improved">Improved</SelectItem>
                          <SelectItem value="unchanged">Unchanged</SelectItem>
                          <SelectItem value="worsened">Worsened</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>
              </TabsContent>

              {/* TRANSPORT TAB */}
              <TabsContent value="transport" className="mt-0 space-y-4">
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Transport Status</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">How Patient Moved to Ambulance</label>
                      <Select value={formValues.howMovedToAmbulance} onValueChange={(v) => updateFormValue("howMovedToAmbulance", v)}>
                        <SelectTrigger data-testid="select-how-moved"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="stretcher">Stretcher</SelectItem>
                          <SelectItem value="stair-chair">Stair Chair</SelectItem>
                          <SelectItem value="walk">Walked</SelectItem>
                          <SelectItem value="carried">Carried</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Position During Transport</label>
                      <Select value={formValues.positionDuringTransport} onValueChange={(v) => updateFormValue("positionDuringTransport", v)}>
                        <SelectTrigger data-testid="select-position"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="supine">Supine</SelectItem>
                          <SelectItem value="fowlers">Fowler's</SelectItem>
                          <SelectItem value="lateral">Lateral Recumbent</SelectItem>
                          <SelectItem value="seated">Seated</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">EMS Transport Method</label>
                      <Select value={formValues.transportMethod} onValueChange={(v) => updateFormValue("transportMethod", v)}>
                        <SelectTrigger data-testid="select-transport-method"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ground">Ground Ambulance</SelectItem>
                          <SelectItem value="helicopter">Helicopter</SelectItem>
                          <SelectItem value="fixed-wing">Fixed Wing Aircraft</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Transport Priority</label>
                      <Select value={formValues.transportPriority} onValueChange={(v) => updateFormValue("transportPriority", v)}>
                        <SelectTrigger data-testid="select-transport-priority"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="emergent">Emergent</SelectItem>
                          <SelectItem value="non-emergent">Non-Emergent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Transporting Traffic Alert</label>
                      <Select value={formValues.transportTrafficAlert} onValueChange={(v) => updateFormValue("transportTrafficAlert", v)}>
                        <SelectTrigger data-testid="select-transport-traffic"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="lights-sirens">Lights and Sirens</SelectItem>
                          <SelectItem value="lights-only">Lights Only</SelectItem>
                          <SelectItem value="none">No Lights or Sirens</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Final Patient Acuity</label>
                      <Select value={formValues.finalAcuity} onValueChange={(v) => updateFormValue("finalAcuity", v)}>
                        <SelectTrigger data-testid="select-final-acuity"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="stable">Stable</SelectItem>
                          <SelectItem value="improved">Improved</SelectItem>
                          <SelectItem value="unchanged">Unchanged</SelectItem>
                          <SelectItem value="worsened">Worsened</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Destination Information</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Destination Name</label>
                      <SuggestibleInput value={formValues.destinationName} onChange={(v) => updateFormValue("destinationName", v)} suggestions={extractedSuggestions.destination || []} placeholder="Hospital name" data-testid="input-destination-name" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Type of Destination</label>
                      <Select value={formValues.destinationType} onValueChange={(v) => updateFormValue("destinationType", v)}>
                        <SelectTrigger data-testid="select-destination-type"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hospital-ed">Hospital - Emergency Department</SelectItem>
                          <SelectItem value="trauma-center">Trauma Center</SelectItem>
                          <SelectItem value="cardiac-center">Cardiac Center</SelectItem>
                          <SelectItem value="stroke-center">Stroke Center</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Reason for Choosing Destination</label>
                      <Select value={formValues.destinationReason} onValueChange={(v) => updateFormValue("destinationReason", v)}>
                        <SelectTrigger data-testid="select-destination-reason"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="closest">Closest Facility</SelectItem>
                          <SelectItem value="patient-request">Patient/Family Request</SelectItem>
                          <SelectItem value="protocol">Protocol/Diversion</SelectItem>
                          <SelectItem value="specialty">Specialty Care Needed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Loaded Miles</label>
                      <Input value={formValues.loadedMiles} onChange={(e) => updateFormValue("loadedMiles", e.target.value)} placeholder="12" data-testid="input-loaded-miles" />
                    </div>
                  </div>
                </Card>
              </TabsContent>

              {/* NARRATIVE TAB */}
              <TabsContent value="narrative" className="mt-0 space-y-4">
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Narrative</h3>
                  <Textarea
                    value={formValues.narrative}
                    onChange={(e) => updateFormValue("narrative", e.target.value)}
                    placeholder="Describe the patient encounter, assessment findings, treatments provided, and patient response..."
                    className="min-h-[300px]"
                    data-testid="input-narrative"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Use the Narrative Assistant in the sidebar to help write and enhance your narrative.
                  </p>
                </Card>

                <div className="flex justify-end gap-3">
                  <Button 
                    variant="outline" 
                    onClick={() => downloadNEMSISXml(formValues)}
                    data-testid="button-export-zoll"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Export to ZOLL (NEMSIS)
                  </Button>
                  <Button variant="outline" data-testid="button-save-draft">Save Draft</Button>
                  <Button data-testid="button-submit-pcr">Submit PCR</Button>
                </div>
              </TabsContent>
            </div>
          </Tabs>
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
            {activeTool === "medical" && <MedicalAdvice aiEnabled={aiEnabled} />}
            {activeTool === "narrative" && <NarrativeAssistant aiEnabled={aiEnabled} />}
            {activeTool === "scanner" && <DocumentScanner onFieldsExtracted={handleFieldsExtracted} />}
          </div>
        </SidebarContent>
      </Sidebar>
    </>
  );
}
