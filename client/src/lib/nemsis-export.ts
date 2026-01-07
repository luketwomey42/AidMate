// NEMSIS v3.5 XML Export Utility
// Generates NEMSIS-compliant XML for import into ZOLL and other ePCR systems

interface PCRFormValues {
  // Response Times (eTimes)
  dispatchNotified: string;
  unitDispatched: string;
  enroute: string;
  arriveScene: string;
  patientContact: string;
  enRouteHospital: string;
  arrivedDestination: string;
  unitInService: string;
  // Dispatch Info (eResponse)
  typeOfCall: string;
  dispatchReason: string;
  emdPerformed: string;
  incidentNumber: string;
  // Response (eResponse)
  unitRole: string;
  unitCallSign: string;
  vehicleNumber: string;
  responderLevel: string;
  crewMember1: string;
  crewMember2: string;
  emsShift: string;
  responseUrgency: string;
  responseMode: string;
  trafficAlert: string;
  // Incident Location (eScene)
  locationType: string;
  streetAddress: string;
  incidentZip: string;
  // Scene
  firstOnScene: string;
  otherAgencies: string;
  // Situation (eSituation)
  numPatients: string;
  disposition: string;
  possibleInjury: string;
  cardiacArrest: string;
  // Patient Info (ePatient)
  patientName: string;
  dob: string;
  patientAddress: string;
  guardianContact: string;
  // Medical History (eHistory)
  barriersToPatientCare: string;
  medicalHistory: string;
  currentMedications: string;
  medicationAllergies: string;
  environmentalAllergies: string;
  historyObtainedFrom: string;
  pregnancy: string;
  advanceDirectives: string;
  // Patient Condition (eSituation)
  initialAcuity: string;
  chiefComplaint: string;
  complaintType: string;
  complaintDuration: string;
  complaintDurationUnits: string;
  bodyLocation: string;
  organSystem: string;
  primarySymptom: string;
  symptomOnset: string;
  otherSymptoms: string;
  primaryDiagnosis: string;
  otherDiagnoses: string;
  alcoholDrugSigns: string;
  // Injury (eInjury)
  causeOfInjury: string;
  injuryType: string;
  vehicleImpactArea: string;
  patientLocationInVehicle: string;
  airbagDeployment: string;
  safetyEquipment: string;
  traumaTriageFactor: string;
  traumaCenterCriteria: string;
  spinalMechanismOfInjury: string;
  // Vitals (eVitals)
  vitalsTime: string;
  vitalsPriorToEMS: string;
  bp: string;
  pulse: string;
  resp: string;
  spo2: string;
  temp: string;
  // Assessment (eExam)
  mentalStatus: string;
  neurological: string;
  headAssessment: string;
  faceAssessment: string;
  eyesAssessment: string;
  neckAssessment: string;
  chestLungsAssessment: string;
  abdomenAssessment: string;
  pelvisAssessment: string;
  backSpineAssessment: string;
  extremitiesAssessment: string;
  skinAssessment: string;
  // Treatment (eProcedures)
  protocolUsed: string;
  procedureTime: string;
  procedureCrew: string;
  procedureType: string;
  procedureSuccessful: string;
  procedureResponse: string;
  // Transport (eDisposition)
  howMovedToAmbulance: string;
  positionDuringTransport: string;
  transportMethod: string;
  transportPriority: string;
  transportTrafficAlert: string;
  finalAcuity: string;
  destinationName: string;
  destinationType: string;
  destinationReason: string;
  transportDelay: string;
  turnAroundDelay: string;
  // Narrative (eNarrative)
  narrative: string;
  loadedMiles: string;
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatDateTime(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    return date.toISOString();
  } catch {
    return dateStr;
  }
}

function parseBloodPressure(bp: string): { systolic: string; diastolic: string } {
  const match = bp.match(/(\d+)\s*\/\s*(\d+)/);
  if (match) {
    return { systolic: match[1], diastolic: match[2] };
  }
  return { systolic: '', diastolic: '' };
}

function parsePatientName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2) {
    return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
  }
  return { firstName: fullName, lastName: '' };
}

export function generateNEMSISXml(formValues: PCRFormValues, agencyId: string = 'EMS-AGENCY-001'): string {
  const pcrNumber = `PCR-${Date.now()}`;
  const { systolic, diastolic } = parseBloodPressure(formValues.bp);
  const { firstName, lastName } = parsePatientName(formValues.patientName);
  
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<EMSDataSet xmlns="http://www.nemsis.org" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.nemsis.org NEMSIS_v3.5.0_emsDataSet_XSD.xsd">
  <Header>
    <PatientCareReportNumber>${escapeXml(pcrNumber)}</PatientCareReportNumber>
    <SoftwareApplicationGroup>
      <SoftwareName>EMS AI Assistant</SoftwareName>
      <SoftwareVersion>1.0.0</SoftwareVersion>
    </SoftwareApplicationGroup>
  </Header>
  
  <!-- eRecord: Record Information -->
  <eRecord>
    <eRecord.01>${escapeXml(pcrNumber)}</eRecord.01>
    <eRecord.SoftwareApplicationGroup>
      <eRecord.02>EMS AI Assistant</eRecord.02>
      <eRecord.03>EMS AI Assistant</eRecord.03>
      <eRecord.04>1.0.0</eRecord.04>
    </eRecord.SoftwareApplicationGroup>
  </eRecord>

  <!-- eResponse: Response Information -->
  <eResponse>
    <eResponse.AgencyGroup>
      <eResponse.01>${escapeXml(agencyId)}</eResponse.01>
    </eResponse.AgencyGroup>
    <eResponse.02>${escapeXml(formValues.incidentNumber)}</eResponse.02>
    <eResponse.05>${escapeXml(formValues.typeOfCall)}</eResponse.05>
    <eResponse.07>${escapeXml(formValues.responderLevel)}</eResponse.07>
    <eResponse.ServiceGroup>
      <eResponse.08>${escapeXml(formValues.unitCallSign)}</eResponse.08>
    </eResponse.ServiceGroup>
    <eResponse.13>${escapeXml(formValues.responseMode)}</eResponse.13>
  </eResponse>

  <!-- eTimes: Time Elements -->
  <eTimes>
    <eTimes.05>${formatDateTime(formValues.dispatchNotified)}</eTimes.05>
    <eTimes.06>${formatDateTime(formValues.enroute)}</eTimes.06>
    <eTimes.07>${formatDateTime(formValues.arriveScene)}</eTimes.07>
    <eTimes.08>${formatDateTime(formValues.patientContact)}</eTimes.08>
    <eTimes.09>${formatDateTime(formValues.enRouteHospital)}</eTimes.09>
    <eTimes.11>${formatDateTime(formValues.arrivedDestination)}</eTimes.11>
    <eTimes.13>${formatDateTime(formValues.unitInService)}</eTimes.13>
  </eTimes>

  <!-- ePatient: Patient Demographics -->
  <ePatient>
    <ePatient.PatientNameGroup>
      <ePatient.02>${escapeXml(lastName)}</ePatient.02>
      <ePatient.03>${escapeXml(firstName)}</ePatient.03>
    </ePatient.PatientNameGroup>
    <ePatient.17>${escapeXml(formValues.dob)}</ePatient.17>
    <ePatient.PatientHomeAddressGroup>
      <ePatient.05>${escapeXml(formValues.patientAddress)}</ePatient.05>
    </ePatient.PatientHomeAddressGroup>
  </ePatient>

  <!-- eSituation: Situation/Chief Complaint -->
  <eSituation>
    <eSituation.01>${formatDateTime(formValues.symptomOnset)}</eSituation.01>
    <eSituation.02>${escapeXml(formValues.possibleInjury)}</eSituation.02>
    <eSituation.03>${escapeXml(formValues.complaintType)}</eSituation.03>
    <eSituation.04>${escapeXml(formValues.chiefComplaint)}</eSituation.04>
    <eSituation.07>${escapeXml(formValues.primarySymptom)}</eSituation.07>
    <eSituation.08>${escapeXml(formValues.otherSymptoms)}</eSituation.08>
    <eSituation.09>${escapeXml(formValues.bodyLocation)}</eSituation.09>
    <eSituation.10>${escapeXml(formValues.organSystem)}</eSituation.10>
    <eSituation.11>${escapeXml(formValues.primaryDiagnosis)}</eSituation.11>
    <eSituation.12>${escapeXml(formValues.otherDiagnoses)}</eSituation.12>
    <eSituation.PatientAcuityGroup>
      <eSituation.13>${escapeXml(formValues.initialAcuity)}</eSituation.13>
    </eSituation.PatientAcuityGroup>
  </eSituation>

  <!-- eHistory: Patient History -->
  <eHistory>
    <eHistory.01>${escapeXml(formValues.barriersToPatientCare)}</eHistory.01>
    <eHistory.CurrentMedsGroup>
      <eHistory.12>${escapeXml(formValues.currentMedications)}</eHistory.12>
    </eHistory.CurrentMedsGroup>
    <eHistory.06>${escapeXml(formValues.medicationAllergies)}</eHistory.06>
    <eHistory.07>${escapeXml(formValues.environmentalAllergies)}</eHistory.07>
    <eHistory.08>${escapeXml(formValues.medicalHistory)}</eHistory.08>
    <eHistory.18>${escapeXml(formValues.advanceDirectives)}</eHistory.18>
  </eHistory>

  <!-- eVitals: Vital Signs -->
  <eVitals>
    <eVitals.VitalGroup>
      <eVitals.01>${formatDateTime(formValues.vitalsTime)}</eVitals.01>
      <eVitals.02>${escapeXml(formValues.vitalsPriorToEMS)}</eVitals.02>
      <eVitals.BloodPressureGroup>
        <eVitals.06>${escapeXml(systolic)}</eVitals.06>
        <eVitals.07>${escapeXml(diastolic)}</eVitals.07>
      </eVitals.BloodPressureGroup>
      <eVitals.HeartRateGroup>
        <eVitals.10>${escapeXml(formValues.pulse)}</eVitals.10>
      </eVitals.HeartRateGroup>
      <eVitals.12>${escapeXml(formValues.spo2)}</eVitals.12>
      <eVitals.14>${escapeXml(formValues.resp)}</eVitals.14>
      <eVitals.24>${escapeXml(formValues.temp)}</eVitals.24>
    </eVitals.VitalGroup>
  </eVitals>

  <!-- eExam: Physical Assessment -->
  <eExam>
    <eExam.01>${escapeXml(formValues.mentalStatus)}</eExam.01>
    <eExam.03>${escapeXml(formValues.neurological)}</eExam.03>
    <eExam.HeadAssessmentGroup>
      <eExam.05>${escapeXml(formValues.headAssessment)}</eExam.05>
    </eExam.HeadAssessmentGroup>
    <eExam.FaceAssessmentGroup>
      <eExam.06>${escapeXml(formValues.faceAssessment)}</eExam.06>
    </eExam.FaceAssessmentGroup>
    <eExam.NeckAssessmentGroup>
      <eExam.08>${escapeXml(formValues.neckAssessment)}</eExam.08>
    </eExam.NeckAssessmentGroup>
    <eExam.ChestLungsAssessmentGroup>
      <eExam.10>${escapeXml(formValues.chestLungsAssessment)}</eExam.10>
    </eExam.ChestLungsAssessmentGroup>
    <eExam.AbdomenAssessmentGroup>
      <eExam.14>${escapeXml(formValues.abdomenAssessment)}</eExam.14>
    </eExam.AbdomenAssessmentGroup>
    <eExam.ExtremitiesAssessmentGroup>
      <eExam.18>${escapeXml(formValues.extremitiesAssessment)}</eExam.18>
    </eExam.ExtremitiesAssessmentGroup>
    <eExam.SkinAssessmentGroup>
      <eExam.20>${escapeXml(formValues.skinAssessment)}</eExam.20>
    </eExam.SkinAssessmentGroup>
  </eExam>

  <!-- eInjury: Injury Information -->
  <eInjury>
    <eInjury.01>${escapeXml(formValues.causeOfInjury)}</eInjury.01>
    <eInjury.03>${escapeXml(formValues.injuryType)}</eInjury.03>
    <eInjury.VehicleImpactGroup>
      <eInjury.05>${escapeXml(formValues.vehicleImpactArea)}</eInjury.05>
      <eInjury.06>${escapeXml(formValues.patientLocationInVehicle)}</eInjury.06>
    </eInjury.VehicleImpactGroup>
    <eInjury.07>${escapeXml(formValues.safetyEquipment)}</eInjury.07>
    <eInjury.08>${escapeXml(formValues.airbagDeployment)}</eInjury.08>
  </eInjury>

  <!-- eProcedures: Procedures Performed -->
  <eProcedures>
    <eProcedures.ProcedureGroup>
      <eProcedures.01>${formatDateTime(formValues.procedureTime)}</eProcedures.01>
      <eProcedures.02>${escapeXml(formValues.procedureCrew)}</eProcedures.02>
      <eProcedures.03>${escapeXml(formValues.procedureType)}</eProcedures.03>
      <eProcedures.05>${escapeXml(formValues.procedureSuccessful)}</eProcedures.05>
      <eProcedures.08>${escapeXml(formValues.procedureResponse)}</eProcedures.08>
    </eProcedures.ProcedureGroup>
  </eProcedures>

  <!-- eDisposition: Disposition (v3.5 structure) -->
  <eDisposition>
    <eDisposition.DestinationGroup>
      <eDisposition.01>${escapeXml(formValues.destinationName)}</eDisposition.01>
      <eDisposition.02>${escapeXml(formValues.destinationType)}</eDisposition.02>
    </eDisposition.DestinationGroup>
    <eDisposition.17>${escapeXml(formValues.transportMethod)}</eDisposition.17>
    <eDisposition.18>${escapeXml(formValues.transportTrafficAlert)}</eDisposition.18>
    <eDisposition.21>${escapeXml(formValues.transportDelay)}</eDisposition.21>
    <eDisposition.23>${escapeXml(formValues.finalAcuity)}</eDisposition.23>
    <eDisposition.27>${escapeXml(formValues.disposition)}</eDisposition.27>
    <eDisposition.30>${escapeXml(formValues.transportPriority)}</eDisposition.30>
  </eDisposition>

  <!-- eNarrative: Narrative -->
  <eNarrative>
    <eNarrative.01>${escapeXml(formValues.narrative)}</eNarrative.01>
  </eNarrative>

  <!-- eScene: Scene Information -->
  <eScene>
    <eScene.01>${escapeXml(formValues.firstOnScene)}</eScene.01>
    <eScene.06>${escapeXml(formValues.numPatients)}</eScene.06>
    <eScene.07>${escapeXml(formValues.otherAgencies)}</eScene.07>
    <eScene.09>${escapeXml(formValues.locationType)}</eScene.09>
    <eScene.IncidentLocationGroup>
      <eScene.15>${escapeXml(formValues.streetAddress)}</eScene.15>
      <eScene.18>${escapeXml(formValues.incidentZip)}</eScene.18>
    </eScene.IncidentLocationGroup>
  </eScene>

</EMSDataSet>`;

  return xml;
}

export function downloadNEMSISXml(formValues: PCRFormValues, filename?: string): void {
  const xml = generateNEMSISXml(formValues);
  const blob = new Blob([xml], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `PCR-${Date.now()}-NEMSIS.xml`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
