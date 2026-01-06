import { 
  type User, type InsertUser,
  type MedicalConversation, type InsertMedicalConversation,
  type MedicalMessage, type InsertMedicalMessage,
  type Narrative, type InsertNarrative,
  type DocumentExtraction, type InsertDocumentExtraction,
  type ExtractedField
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getMedicalConversation(id: number): Promise<MedicalConversation | undefined>;
  getAllMedicalConversations(): Promise<MedicalConversation[]>;
  createMedicalConversation(conversation: InsertMedicalConversation): Promise<MedicalConversation>;
  deleteMedicalConversation(id: number): Promise<void>;
  
  getMedicalMessages(conversationId: number): Promise<MedicalMessage[]>;
  createMedicalMessage(message: InsertMedicalMessage): Promise<MedicalMessage>;
  
  getNarrative(id: number): Promise<Narrative | undefined>;
  getAllNarratives(): Promise<Narrative[]>;
  createNarrative(narrative: InsertNarrative): Promise<Narrative>;
  updateNarrative(id: number, updates: Partial<InsertNarrative>): Promise<Narrative | undefined>;
  deleteNarrative(id: number): Promise<void>;
  
  getDocumentExtraction(id: number): Promise<DocumentExtraction | undefined>;
  getAllDocumentExtractions(): Promise<DocumentExtraction[]>;
  createDocumentExtraction(extraction: InsertDocumentExtraction): Promise<DocumentExtraction>;
  updateDocumentExtraction(id: number, updates: Partial<DocumentExtraction>): Promise<DocumentExtraction | undefined>;
  deleteDocumentExtraction(id: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private medicalConversations: Map<number, MedicalConversation>;
  private medicalMessages: Map<number, MedicalMessage>;
  private narratives: Map<number, Narrative>;
  private documentExtractions: Map<number, DocumentExtraction>;
  private nextConversationId = 1;
  private nextMessageId = 1;
  private nextNarrativeId = 1;
  private nextExtractionId = 1;

  constructor() {
    this.users = new Map();
    this.medicalConversations = new Map();
    this.medicalMessages = new Map();
    this.narratives = new Map();
    this.documentExtractions = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getMedicalConversation(id: number): Promise<MedicalConversation | undefined> {
    return this.medicalConversations.get(id);
  }

  async getAllMedicalConversations(): Promise<MedicalConversation[]> {
    return Array.from(this.medicalConversations.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createMedicalConversation(conversation: InsertMedicalConversation): Promise<MedicalConversation> {
    const id = this.nextConversationId++;
    const newConversation: MedicalConversation = {
      id,
      title: conversation.title || "New Consultation",
      createdAt: new Date(),
    };
    this.medicalConversations.set(id, newConversation);
    return newConversation;
  }

  async deleteMedicalConversation(id: number): Promise<void> {
    this.medicalConversations.delete(id);
    for (const [msgId, msg] of this.medicalMessages.entries()) {
      if (msg.conversationId === id) {
        this.medicalMessages.delete(msgId);
      }
    }
  }

  async getMedicalMessages(conversationId: number): Promise<MedicalMessage[]> {
    return Array.from(this.medicalMessages.values())
      .filter((msg) => msg.conversationId === conversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async createMedicalMessage(message: InsertMedicalMessage): Promise<MedicalMessage> {
    const id = this.nextMessageId++;
    const newMessage: MedicalMessage = {
      id,
      conversationId: message.conversationId,
      role: message.role,
      content: message.content,
      createdAt: new Date(),
    };
    this.medicalMessages.set(id, newMessage);
    return newMessage;
  }

  async getNarrative(id: number): Promise<Narrative | undefined> {
    return this.narratives.get(id);
  }

  async getAllNarratives(): Promise<Narrative[]> {
    return Array.from(this.narratives.values())
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  async createNarrative(narrative: InsertNarrative): Promise<Narrative> {
    const id = this.nextNarrativeId++;
    const now = new Date();
    const newNarrative: Narrative = {
      id,
      title: narrative.title || "Untitled Narrative",
      content: narrative.content || "",
      aiEnhanced: narrative.aiEnhanced || null,
      createdAt: now,
      updatedAt: now,
    };
    this.narratives.set(id, newNarrative);
    return newNarrative;
  }

  async updateNarrative(id: number, updates: Partial<InsertNarrative>): Promise<Narrative | undefined> {
    const existing = this.narratives.get(id);
    if (!existing) return undefined;
    const updated: Narrative = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.narratives.set(id, updated);
    return updated;
  }

  async deleteNarrative(id: number): Promise<void> {
    this.narratives.delete(id);
  }

  async getDocumentExtraction(id: number): Promise<DocumentExtraction | undefined> {
    return this.documentExtractions.get(id);
  }

  async getAllDocumentExtractions(): Promise<DocumentExtraction[]> {
    return Array.from(this.documentExtractions.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createDocumentExtraction(extraction: InsertDocumentExtraction): Promise<DocumentExtraction> {
    const id = this.nextExtractionId++;
    const newExtraction: DocumentExtraction = {
      id,
      imageName: extraction.imageName,
      imageData: extraction.imageData,
      extractedFields: extraction.extractedFields || null,
      status: extraction.status || "pending",
      createdAt: new Date(),
    };
    this.documentExtractions.set(id, newExtraction);
    return newExtraction;
  }

  async updateDocumentExtraction(id: number, updates: Partial<DocumentExtraction>): Promise<DocumentExtraction | undefined> {
    const existing = this.documentExtractions.get(id);
    if (!existing) return undefined;
    const updated: DocumentExtraction = {
      ...existing,
      ...updates,
    };
    this.documentExtractions.set(id, updated);
    return updated;
  }

  async deleteDocumentExtraction(id: number): Promise<void> {
    this.documentExtractions.delete(id);
  }
}

export const storage = new MemStorage();
