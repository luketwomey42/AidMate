import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, integer, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Re-export auth models (users and sessions tables)
export * from "./models/auth";

// Extracted field type for OCR - defined before use
export interface ExtractedField {
  fieldName: string;
  value: string;
  confidence: "high" | "medium" | "low";
}

// Medication suggestion type for medical advice
export interface MedicationSuggestion {
  drugName: string;
  dosage: string;
  route: string;
  frequency: string;
  contraindications?: string[];
  warnings?: string[];
  confidence: "high" | "medium" | "low";
}

// Agencies table - organizations that subscribe
export const agencies = pgTable("agencies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ownerId: varchar("owner_id").notNull(), // References users.id
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  subscriptionStatus: text("subscription_status").notNull().default("inactive"), // active, inactive, past_due, canceled
  subscriptionPlan: text("subscription_plan"), // e.g., "basic", "pro"
  subscriptionEndsAt: timestamp("subscription_ends_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// Agency members - links users to agencies
export const agencyMembers = pgTable("agency_members", {
  id: serial("id").primaryKey(),
  agencyId: integer("agency_id").notNull(),
  userId: varchar("user_id").notNull(), // References users.id
  role: text("role").notNull().default("member"), // owner, admin, member
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// Medical Advice Conversations
export const medicalConversations = pgTable("medical_conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull().default("New Consultation"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const medicalMessages = pgTable("medical_messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// Narratives for PCR
export const narratives = pgTable("narratives", {
  id: serial("id").primaryKey(),
  title: text("title").notNull().default("Untitled Narrative"),
  content: text("content").notNull().default(""),
  aiEnhanced: text("ai_enhanced"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// Document Extractions
export const documentExtractions = pgTable("document_extractions", {
  id: serial("id").primaryKey(),
  imageName: text("image_name").notNull(),
  imageData: text("image_data").notNull(),
  extractedFields: jsonb("extracted_fields").$type<ExtractedField[]>(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// Insert schemas
export const insertAgencySchema = createInsertSchema(agencies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAgencyMemberSchema = createInsertSchema(agencyMembers).omit({
  id: true,
  createdAt: true,
});

export const insertMedicalConversationSchema = createInsertSchema(medicalConversations).omit({
  id: true,
  createdAt: true,
});

export const insertMedicalMessageSchema = createInsertSchema(medicalMessages).omit({
  id: true,
  createdAt: true,
});

export const insertNarrativeSchema = createInsertSchema(narratives).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDocumentExtractionSchema = createInsertSchema(documentExtractions).omit({
  id: true,
  createdAt: true,
});

// Types
export type Agency = typeof agencies.$inferSelect;
export type InsertAgency = z.infer<typeof insertAgencySchema>;
export type AgencyMember = typeof agencyMembers.$inferSelect;
export type InsertAgencyMember = z.infer<typeof insertAgencyMemberSchema>;
export type MedicalConversation = typeof medicalConversations.$inferSelect;
export type InsertMedicalConversation = z.infer<typeof insertMedicalConversationSchema>;
export type MedicalMessage = typeof medicalMessages.$inferSelect;
export type InsertMedicalMessage = z.infer<typeof insertMedicalMessageSchema>;
export type Narrative = typeof narratives.$inferSelect;
export type InsertNarrative = z.infer<typeof insertNarrativeSchema>;
export type DocumentExtraction = typeof documentExtractions.$inferSelect;
export type InsertDocumentExtraction = z.infer<typeof insertDocumentExtractionSchema>;
