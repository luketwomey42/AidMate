import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import OpenAI from "openai";
import type { ExtractedField } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const MEDICAL_SYSTEM_PROMPT = `You are an experienced EMS medical advisor assistant designed to help EMTs and paramedics in the field. Your role is to provide quick, accurate, and actionable medical guidance.

Guidelines:
1. Always provide concise, practical advice suitable for field conditions
2. Include specific medication dosages, routes (IV, IM, PO, SQ), and frequencies when recommending treatments
3. Always mention relevant contraindications and warnings
4. Use standard EMS terminology and protocols
5. If unsure about something, recommend consulting medical control
6. Format medication information clearly with drug name, dosage, route, and frequency
7. Include important warnings or contraindications when applicable
8. Remember that your suggestions require clinical verification - you are a support tool, not a replacement for medical judgment

Keep responses focused and practical for emergency medical situations.`;

const NARRATIVE_SYSTEM_PROMPT = `You are a professional PCR (Patient Care Report) narrative writing assistant for EMS personnel. Your role is to help enhance and format patient care narratives.

Guidelines:
1. Use proper medical terminology and abbreviations common in EMS documentation
2. Follow a logical chronological flow: dispatch, response, patient contact, assessment, treatment, transport
3. Include all relevant clinical findings and interventions
4. Use objective, professional language
5. Ensure HIPAA compliance in writing style
6. Format the narrative clearly with proper paragraph breaks
7. Include pertinent negatives when appropriate
8. Document vital signs, medications, and procedures accurately

Enhance the provided narrative while maintaining factual accuracy. Do not invent information - only improve clarity, completeness, and professionalism of what's provided.`;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.post("/api/medical/conversations", async (req: Request, res: Response) => {
    try {
      const { title } = req.body;
      const conversation = await storage.createMedicalConversation({
        title: title || "New Consultation",
      });
      res.status(201).json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  app.get("/api/medical/conversations", async (req: Request, res: Response) => {
    try {
      const conversations = await storage.getAllMedicalConversations();
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/medical/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const conversation = await storage.getMedicalConversation(id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      const messages = await storage.getMedicalMessages(id);
      res.json({ ...conversation, messages });
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  app.delete("/api/medical/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteMedicalConversation(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ error: "Failed to delete conversation" });
    }
  });

  app.post("/api/medical/conversations/:id/messages", async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      const { content } = req.body;

      if (!content) {
        return res.status(400).json({ error: "Content is required" });
      }

      await storage.createMedicalMessage({
        conversationId,
        role: "user",
        content,
      });

      const messages = await storage.getMedicalMessages(conversationId);
      const chatMessages = [
        { role: "system" as const, content: MEDICAL_SYSTEM_PROMPT },
        ...messages.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      ];

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: chatMessages,
        stream: true,
        max_completion_tokens: 2048,
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullResponse += content;
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      await storage.createMedicalMessage({
        conversationId,
        role: "assistant",
        content: fullResponse,
      });

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error sending message:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to send message" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to send message" });
      }
    }
  });

  app.post("/api/narrative/enhance", async (req: Request, res: Response) => {
    try {
      const { content } = req.body;

      if (!content) {
        return res.status(400).json({ error: "Content is required" });
      }

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: NARRATIVE_SYSTEM_PROMPT },
          { role: "user", content: `Please enhance and professionally format the following PCR narrative:\n\n${content}` },
        ],
        stream: true,
        max_completion_tokens: 4096,
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullResponse += content;
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error enhancing narrative:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to enhance narrative" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to enhance narrative" });
      }
    }
  });

  app.post("/api/documents/extract", async (req: Request, res: Response) => {
    try {
      const { imageName, imageData } = req.body;

      if (!imageData) {
        return res.status(400).json({ error: "Image data is required" });
      }

      const base64Data = imageData.includes("base64,") 
        ? imageData.split("base64,")[1] 
        : imageData;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are a document analysis assistant for EMS personnel. Analyze medical documents and extract key information, mapping values to standard PCR (Patient Care Report) fields.

IMPORTANT: Use your medical knowledge to INFER which PCR field each piece of information belongs to. For example:
- "Chest pain" or "difficulty breathing" → likely the Chief Complaint
- "120/80" or similar readings → Blood Pressure
- Numbers like "72", "88" with context → Pulse or SpO2
- Medication lists → Current Medications
- "NKDA" or drug names with "allergy" → Allergies

Standard PCR field names to use (use these exact names when applicable):
- "Patient Name" - full name of the patient
- "Date of Birth" - patient's DOB
- "Chief Complaint" - the primary reason for the call (symptoms, conditions)
- "Allergies" - known drug or other allergies
- "Blood Pressure" - BP reading
- "Pulse" - heart rate
- "SpO2" - oxygen saturation
- "Respirations" - respiratory rate
- "Temperature" - body temperature
- "Medical History" - past medical conditions
- "Current Medications" - medications the patient takes

For any other fields found, use descriptive names.

Return the extracted information as a JSON array:
{
  "extractedFields": [
    { "fieldName": "Chief Complaint", "value": "chest pain", "confidence": "high" },
    { "fieldName": "Blood Pressure", "value": "120/80", "confidence": "high" }
  ]
}

Mark confidence as:
- "high" for clearly legible text with obvious field mapping
- "medium" for legible text where the field mapping is inferred
- "low" for uncertain extractions or guessed mappings

Only return valid JSON, no additional text.`,
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Please extract all relevant medical and patient information from this document image.",
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64Data}`,
                },
              },
            ],
          },
        ],
        max_completion_tokens: 2048,
      });

      const responseContent = response.choices[0]?.message?.content || "{}";
      
      let extractedFields: ExtractedField[] = [];
      try {
        const parsed = JSON.parse(responseContent);
        extractedFields = parsed.extractedFields || [];
      } catch {
        const jsonMatch = responseContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[0]);
            extractedFields = parsed.extractedFields || [];
          } catch {
            extractedFields = [
              { fieldName: "Raw Text", value: responseContent, confidence: "low" as const }
            ];
          }
        }
      }

      await storage.createDocumentExtraction({
        imageName: imageName || "uploaded-document",
        imageData,
        extractedFields,
        status: "completed",
      });

      res.json({ extractedFields });
    } catch (error) {
      console.error("Error extracting document:", error);
      res.status(500).json({ error: "Failed to extract document" });
    }
  });

  app.get("/api/narratives", async (req: Request, res: Response) => {
    try {
      const narratives = await storage.getAllNarratives();
      res.json(narratives);
    } catch (error) {
      console.error("Error fetching narratives:", error);
      res.status(500).json({ error: "Failed to fetch narratives" });
    }
  });

  app.post("/api/narratives", async (req: Request, res: Response) => {
    try {
      const { title, content } = req.body;
      const narrative = await storage.createNarrative({
        title: title || "Untitled Narrative",
        content: content || "",
        aiEnhanced: null,
      });
      res.status(201).json(narrative);
    } catch (error) {
      console.error("Error creating narrative:", error);
      res.status(500).json({ error: "Failed to create narrative" });
    }
  });

  app.patch("/api/narratives/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      const narrative = await storage.updateNarrative(id, updates);
      if (!narrative) {
        return res.status(404).json({ error: "Narrative not found" });
      }
      res.json(narrative);
    } catch (error) {
      console.error("Error updating narrative:", error);
      res.status(500).json({ error: "Failed to update narrative" });
    }
  });

  app.delete("/api/narratives/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteNarrative(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting narrative:", error);
      res.status(500).json({ error: "Failed to delete narrative" });
    }
  });

  return httpServer;
}
