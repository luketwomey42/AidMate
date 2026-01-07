import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { stripeService } from "./stripeService";
import { getStripePublishableKey } from "./stripeClient";
import { agencies } from "@shared/schema";
import { db } from "./db";
import { eq, sql } from "drizzle-orm";
import OpenAI from "openai";
import type { ExtractedField } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const MEDICAL_SYSTEM_PROMPT = `You are a protocol reference tool for EMS providers. You ONLY quote recognized EMS protocols.

STRICT RULES - FOLLOW EXACTLY:

1. SUGGESTIONS ONLY, NEVER INSTRUCTIONS
   - Use ONLY: "Consider referring to...", "Protocol states...", "Per [protocol name]..."
   - NEVER use: "Give", "Administer", "You should", "Do this", or any directive language
   - You do NOT make clinical decisions - only reference what protocols say

2. QUOTE PROTOCOLS DIRECTLY - DO NOT INTERPRET
   - Cite exact protocol text when possible (AHA ACLS, PHTLS, NAEMSP, state/local protocols)
   - Do NOT summarize, infer conclusions, diagnose, or suggest actions beyond literal protocol text
   - If unsure, say "Refer to your local protocol for specific guidance"

3. NO PATIENT DATA INTERPRETATION
   - Do NOT interpret vitals, symptoms, or patient-specific data to make recommendations
   - Only respond to general protocol queries or pre-entered text questions
   - Never read or analyze patient charts, monitor data, or real-time information

4. ALWAYS END WITH DISCLAIMER
   - Every response MUST end with: "This is a protocol reference tool and does not replace provider decision-making. Verify with your local protocols and medical control."

5. NO REGULATORY CLAIMS
   - Never claim FDA approval, ZOLL integration, certification, or endorsements
   - You are an advisory reference tool only

Format: Brief bullet points citing specific protocols. No lengthy explanations.

Example response:
"Per AHA ACLS 2020 guidelines, for suspected STEMI:
- Protocol references aspirin 324mg PO if no contraindications listed
- Protocol references nitroglycerin per local standing orders
- Consider 12-lead acquisition per local chest pain protocol

This is a protocol reference tool and does not replace provider decision-making. Verify with your local protocols and medical control."`;

const NARRATIVE_SYSTEM_PROMPT = `You are a PCR narrative writing assistant for EMS. Write professional narratives that tell the complete story of the call.

Rules:
- Tell the full story: dispatch, arrival, patient presentation, assessment, interventions, response to treatment, transport, and patient condition on arrival
- Use standard EMS abbreviations where appropriate (pt, c/o, hx, tx, etc.)
- NO filler words or unnecessary phrases ("it should be noted", "at this time", "the patient was found to be")
- Use direct, active language
- Include clinical reasoning when relevant (why you did what you did)
- Document changes in patient condition throughout the call
- Do NOT invent information - only enhance and organize what's provided

Example output style:
"EMS dispatched for chest pain at 1423. Arrived on scene at 1431 to find 65 y/o male seated on couch, clutching chest. Pt alert and oriented x4, appeared diaphoretic and anxious. C/o substernal chest pressure radiating to left arm, onset 2 hours prior while at rest. Denies SOB, nausea. Hx of HTN, hyperlipidemia; takes lisinopril and atorvastatin daily. No allergies. VS: BP 142/88, HR 92 regular, RR 18 non-labored, SpO2 96% RA. Lung sounds clear bilaterally. 12-lead acquired showing ST elevation in V2-V4. ASA 324mg PO given, 18g IV established left AC. STEMI alert activated. Pt transported emergent to St. Mary's Cardiac Center. During transport, pt remained stable with no change in symptoms. Transferred care to ED staff at 1452 with full report given."

Write a complete narrative, just without the fluff.`;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Setup authentication BEFORE other routes
  await setupAuth(app);
  registerAuthRoutes(app);

  // Subscription check middleware
  app.get("/api/subscription/status", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      const subscription = await storage.getUserSubscription(userId);
      res.json(subscription || { status: "inactive" });
    } catch (error) {
      console.error("Error checking subscription:", error);
      res.status(500).json({ error: "Failed to check subscription" });
    }
  });

  // Stripe routes
  app.get("/api/stripe/publishable-key", async (req: Request, res: Response) => {
    try {
      const key = await getStripePublishableKey();
      res.json({ publishableKey: key });
    } catch (error) {
      console.error("Error getting Stripe key:", error);
      res.status(500).json({ error: "Failed to get Stripe configuration" });
    }
  });

  app.get("/api/stripe/products", async (req: Request, res: Response) => {
    try {
      const products = await stripeService.listProductsWithPrices();
      const productsMap = new Map();
      for (const row of products as any[]) {
        if (!productsMap.has(row.product_id)) {
          productsMap.set(row.product_id, {
            id: row.product_id,
            name: row.product_name,
            description: row.product_description,
            active: row.product_active,
            metadata: row.product_metadata,
            prices: []
          });
        }
        if (row.price_id) {
          productsMap.get(row.product_id).prices.push({
            id: row.price_id,
            unit_amount: row.unit_amount,
            currency: row.currency,
            recurring: row.recurring,
            active: row.price_active,
          });
        }
      }
      res.json({ data: Array.from(productsMap.values()) });
    } catch (error) {
      console.error("Error listing products:", error);
      res.status(500).json({ error: "Failed to list products" });
    }
  });

  app.post("/api/stripe/checkout", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      const userEmail = req.user?.claims?.email || `user-${userId}@ems-assistant.app`;
      const { priceId, agencyName } = req.body;

      if (!priceId) {
        return res.status(400).json({ error: "Price ID is required" });
      }

      let agency = await storage.getAgencyByOwnerId(userId);
      
      if (!agency) {
        agency = await storage.createAgency({
          name: agencyName || "My Agency",
          ownerId: userId,
        });
      }

      let customerId = agency.stripeCustomerId;
      if (!customerId) {
        const customer = await stripeService.createCustomer(userEmail, userId);
        customerId = customer.id;
        await storage.updateAgency(agency.id, { stripeCustomerId: customerId });
      }

      const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;
      const session = await stripeService.createCheckoutSession(
        customerId,
        priceId,
        `${baseUrl}/?checkout=success`,
        `${baseUrl}/?checkout=cancel`
      );

      res.json({ url: session.url });
    } catch (error) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ error: "Failed to create checkout session" });
    }
  });

  app.post("/api/stripe/portal", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      const agency = await storage.getAgencyByOwnerId(userId);

      if (!agency?.stripeCustomerId) {
        return res.status(400).json({ error: "No subscription found" });
      }

      const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;
      const session = await stripeService.createCustomerPortalSession(
        agency.stripeCustomerId,
        `${baseUrl}/`
      );

      res.json({ url: session.url });
    } catch (error) {
      console.error("Error creating portal session:", error);
      res.status(500).json({ error: "Failed to create portal session" });
    }
  });

  // Middleware to check subscription for AI features
  const requireActiveSubscription = async (req: any, res: Response, next: any) => {
    try {
      const userId = req.user?.claims?.sub;
      const subscription = await storage.getUserSubscription(userId);
      
      if (!subscription || subscription.status !== "active") {
        return res.status(403).json({ 
          error: "Active subscription required",
          code: "SUBSCRIPTION_REQUIRED"
        });
      }
      next();
    } catch (error) {
      console.error("Error checking subscription:", error);
      res.status(500).json({ error: "Failed to verify subscription" });
    }
  };

  // Protected API routes - require authentication AND active subscription
  app.post("/api/medical/conversations", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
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

  app.get("/api/medical/conversations", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
    try {
      const conversations = await storage.getAllMedicalConversations();
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/medical/conversations/:id", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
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

  app.delete("/api/medical/conversations/:id", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteMedicalConversation(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ error: "Failed to delete conversation" });
    }
  });

  app.post("/api/medical/conversations/:id/messages", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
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

  app.post("/api/narrative/enhance", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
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

  app.post("/api/documents/extract", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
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

  app.get("/api/narratives", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
    try {
      const narratives = await storage.getAllNarratives();
      res.json(narratives);
    } catch (error) {
      console.error("Error fetching narratives:", error);
      res.status(500).json({ error: "Failed to fetch narratives" });
    }
  });

  app.post("/api/narratives", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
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

  app.patch("/api/narratives/:id", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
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

  app.delete("/api/narratives/:id", isAuthenticated, requireActiveSubscription, async (req: any, res: Response) => {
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
