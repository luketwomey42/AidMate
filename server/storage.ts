import { db } from "./db";
import { eq } from "drizzle-orm";
import { 
  agencies, agencyMembers, medicalConversations, medicalMessages,
  narratives, documentExtractions,
  type Agency, type InsertAgency,
  type AgencyMember, type InsertAgencyMember,
  type MedicalConversation, type InsertMedicalConversation,
  type MedicalMessage, type InsertMedicalMessage,
  type Narrative, type InsertNarrative,
  type DocumentExtraction, type InsertDocumentExtraction,
} from "@shared/schema";

export interface SubscriptionStatus {
  status: "active" | "inactive" | "past_due" | "canceled";
  plan?: string;
  endsAt?: Date;
  agencyId?: number;
  agencyName?: string;
}

export interface IStorage {
  getAgency(id: number): Promise<Agency | undefined>;
  getAgencyByOwnerId(ownerId: string): Promise<Agency | undefined>;
  getAgencyByStripeCustomerId(customerId: string): Promise<Agency | undefined>;
  createAgency(agency: InsertAgency): Promise<Agency>;
  updateAgency(id: number, updates: Partial<Agency>): Promise<Agency | undefined>;
  
  getAgencyMember(userId: string): Promise<AgencyMember | undefined>;
  getAgencyMembers(agencyId: number): Promise<AgencyMember[]>;
  createAgencyMember(member: InsertAgencyMember): Promise<AgencyMember>;
  updateAgencyMember(id: number, updates: Partial<AgencyMember>): Promise<AgencyMember | undefined>;
  
  getUserSubscription(userId: string): Promise<SubscriptionStatus | undefined>;
  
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

export class DatabaseStorage implements IStorage {
  async getAgency(id: number): Promise<Agency | undefined> {
    const [agency] = await db.select().from(agencies).where(eq(agencies.id, id));
    return agency;
  }

  async getAgencyByOwnerId(ownerId: string): Promise<Agency | undefined> {
    const [agency] = await db.select().from(agencies).where(eq(agencies.ownerId, ownerId));
    return agency;
  }

  async getAgencyByStripeCustomerId(customerId: string): Promise<Agency | undefined> {
    const [agency] = await db.select().from(agencies).where(eq(agencies.stripeCustomerId, customerId));
    return agency;
  }

  async createAgency(agency: InsertAgency): Promise<Agency> {
    const [newAgency] = await db.insert(agencies).values({
      name: agency.name,
      ownerId: agency.ownerId,
      stripeCustomerId: agency.stripeCustomerId || null,
      stripeSubscriptionId: agency.stripeSubscriptionId || null,
      subscriptionStatus: agency.subscriptionStatus || "inactive",
      subscriptionPlan: agency.subscriptionPlan || null,
      subscriptionEndsAt: agency.subscriptionEndsAt || null,
    }).returning();
    return newAgency;
  }

  async updateAgency(id: number, updates: Partial<Agency>): Promise<Agency | undefined> {
    const [updated] = await db.update(agencies)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(agencies.id, id))
      .returning();
    return updated;
  }

  async getAgencyMember(userId: string): Promise<AgencyMember | undefined> {
    const [member] = await db.select().from(agencyMembers)
      .where(eq(agencyMembers.userId, userId));
    return member?.isActive ? member : undefined;
  }

  async getAgencyMembers(agencyId: number): Promise<AgencyMember[]> {
    return db.select().from(agencyMembers)
      .where(eq(agencyMembers.agencyId, agencyId));
  }

  async createAgencyMember(member: InsertAgencyMember): Promise<AgencyMember> {
    const [newMember] = await db.insert(agencyMembers).values({
      agencyId: member.agencyId,
      userId: member.userId,
      role: member.role || "member",
      isActive: member.isActive ?? true,
    }).returning();
    return newMember;
  }

  async updateAgencyMember(id: number, updates: Partial<AgencyMember>): Promise<AgencyMember | undefined> {
    const [updated] = await db.update(agencyMembers)
      .set(updates)
      .where(eq(agencyMembers.id, id))
      .returning();
    return updated;
  }

  async getUserSubscription(userId: string): Promise<SubscriptionStatus | undefined> {
    const ownedAgency = await this.getAgencyByOwnerId(userId);
    if (ownedAgency) {
      return {
        status: ownedAgency.subscriptionStatus as SubscriptionStatus["status"],
        plan: ownedAgency.subscriptionPlan || undefined,
        endsAt: ownedAgency.subscriptionEndsAt || undefined,
        agencyId: ownedAgency.id,
        agencyName: ownedAgency.name,
      };
    }

    const membership = await this.getAgencyMember(userId);
    if (membership) {
      const agency = await this.getAgency(membership.agencyId);
      if (agency) {
        return {
          status: agency.subscriptionStatus as SubscriptionStatus["status"],
          plan: agency.subscriptionPlan || undefined,
          endsAt: agency.subscriptionEndsAt || undefined,
          agencyId: agency.id,
          agencyName: agency.name,
        };
      }
    }

    return { status: "inactive" };
  }

  async getMedicalConversation(id: number): Promise<MedicalConversation | undefined> {
    const [conv] = await db.select().from(medicalConversations).where(eq(medicalConversations.id, id));
    return conv;
  }

  async getAllMedicalConversations(): Promise<MedicalConversation[]> {
    return db.select().from(medicalConversations);
  }

  async createMedicalConversation(conversation: InsertMedicalConversation): Promise<MedicalConversation> {
    const [newConv] = await db.insert(medicalConversations).values({
      title: conversation.title || "New Consultation",
    }).returning();
    return newConv;
  }

  async deleteMedicalConversation(id: number): Promise<void> {
    await db.delete(medicalMessages).where(eq(medicalMessages.conversationId, id));
    await db.delete(medicalConversations).where(eq(medicalConversations.id, id));
  }

  async getMedicalMessages(conversationId: number): Promise<MedicalMessage[]> {
    return db.select().from(medicalMessages).where(eq(medicalMessages.conversationId, conversationId));
  }

  async createMedicalMessage(message: InsertMedicalMessage): Promise<MedicalMessage> {
    const [newMsg] = await db.insert(medicalMessages).values({
      conversationId: message.conversationId,
      role: message.role,
      content: message.content,
    }).returning();
    return newMsg;
  }

  async getNarrative(id: number): Promise<Narrative | undefined> {
    const [narrative] = await db.select().from(narratives).where(eq(narratives.id, id));
    return narrative;
  }

  async getAllNarratives(): Promise<Narrative[]> {
    return db.select().from(narratives);
  }

  async createNarrative(narrative: InsertNarrative): Promise<Narrative> {
    const [newNarrative] = await db.insert(narratives).values({
      title: narrative.title || "Untitled Narrative",
      content: narrative.content || "",
      aiEnhanced: narrative.aiEnhanced || null,
    }).returning();
    return newNarrative;
  }

  async updateNarrative(id: number, updates: Partial<InsertNarrative>): Promise<Narrative | undefined> {
    const [updated] = await db.update(narratives)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(narratives.id, id))
      .returning();
    return updated;
  }

  async deleteNarrative(id: number): Promise<void> {
    await db.delete(narratives).where(eq(narratives.id, id));
  }

  async getDocumentExtraction(id: number): Promise<DocumentExtraction | undefined> {
    const [doc] = await db.select().from(documentExtractions).where(eq(documentExtractions.id, id));
    return doc;
  }

  async getAllDocumentExtractions(): Promise<DocumentExtraction[]> {
    return db.select().from(documentExtractions);
  }

  async createDocumentExtraction(extraction: InsertDocumentExtraction): Promise<DocumentExtraction> {
    const [newDoc] = await db.insert(documentExtractions).values({
      imageName: extraction.imageName,
      imageData: extraction.imageData,
      extractedFields: extraction.extractedFields || null,
      status: extraction.status || "pending",
    }).returning();
    return newDoc;
  }

  async updateDocumentExtraction(id: number, updates: Partial<DocumentExtraction>): Promise<DocumentExtraction | undefined> {
    const [updated] = await db.update(documentExtractions)
      .set(updates)
      .where(eq(documentExtractions.id, id))
      .returning();
    return updated;
  }

  async deleteDocumentExtraction(id: number): Promise<void> {
    await db.delete(documentExtractions).where(eq(documentExtractions.id, id));
  }
}

export const storage = new DatabaseStorage();
