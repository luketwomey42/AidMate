import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table (kept for compatibility)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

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
export type MedicalConversation = typeof medicalConversations.$inferSelect;
export type InsertMedicalConversation = z.infer<typeof insertMedicalConversationSchema>;
export type MedicalMessage = typeof medicalMessages.$inferSelect;
export type InsertMedicalMessage = z.infer<typeof insertMedicalMessageSchema>;
export type Narrative = typeof narratives.$inferSelect;
export type InsertNarrative = z.infer<typeof insertNarrativeSchema>;
export type DocumentExtraction = typeof documentExtractions.$inferSelect;
export type InsertDocumentExtraction = z.infer<typeof insertDocumentExtractionSchema>;
