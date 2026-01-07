import { 
  type Agency, type InsertAgency,
  type AgencyMember, type InsertAgencyMember,
  type MedicalConversation, type InsertMedicalConversation,
  type MedicalMessage, type InsertMedicalMessage,
  type Narrative, type InsertNarrative,
  type DocumentExtraction, type InsertDocumentExtraction,
  type ExtractedField
} from "@shared/schema";

export interface SubscriptionStatus {
  status: "active" | "inactive" | "past_due" | "canceled";
  plan?: string;
  endsAt?: Date;
  agencyId?: number;
  agencyName?: string;
}

export interface IStorage {
  // Agency operations
  getAgency(id: number): Promise<Agency | undefined>;
  getAgencyByOwnerId(ownerId: string): Promise<Agency | undefined>;
  createAgency(agency: InsertAgency): Promise<Agency>;
  updateAgency(id: number, updates: Partial<Agency>): Promise<Agency | undefined>;
  
  // Agency member operations
  getAgencyMember(userId: string): Promise<AgencyMember | undefined>;
  getAgencyMembers(agencyId: number): Promise<AgencyMember[]>;
  createAgencyMember(member: InsertAgencyMember): Promise<AgencyMember>;
  updateAgencyMember(id: number, updates: Partial<AgencyMember>): Promise<AgencyMember | undefined>;
  
  // Subscription status check
  getUserSubscription(userId: string): Promise<SubscriptionStatus | undefined>;
  
  // Medical conversations
  getMedicalConversation(id: number): Promise<MedicalConversation | undefined>;
  getAllMedicalConversations(): Promise<MedicalConversation[]>;
  createMedicalConversation(conversation: InsertMedicalConversation): Promise<MedicalConversation>;
  deleteMedicalConversation(id: number): Promise<void>;
  
  // Medical messages
  getMedicalMessages(conversationId: number): Promise<MedicalMessage[]>;
  createMedicalMessage(message: InsertMedicalMessage): Promise<MedicalMessage>;
  
  // Narratives
  getNarrative(id: number): Promise<Narrative | undefined>;
  getAllNarratives(): Promise<Narrative[]>;
  createNarrative(narrative: InsertNarrative): Promise<Narrative>;
  updateNarrative(id: number, updates: Partial<InsertNarrative>): Promise<Narrative | undefined>;
  deleteNarrative(id: number): Promise<void>;
  
  // Document extractions
  getDocumentExtraction(id: number): Promise<DocumentExtraction | undefined>;
  getAllDocumentExtractions(): Promise<DocumentExtraction[]>;
  createDocumentExtraction(extraction: InsertDocumentExtraction): Promise<DocumentExtraction>;
  updateDocumentExtraction(id: number, updates: Partial<DocumentExtraction>): Promise<DocumentExtraction | undefined>;
  deleteDocumentExtraction(id: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private agencies: Map<number, Agency>;
  private agencyMembers: Map<number, AgencyMember>;
  private medicalConversations: Map<number, MedicalConversation>;
  private medicalMessages: Map<number, MedicalMessage>;
  private narratives: Map<number, Narrative>;
  private documentExtractions: Map<number, DocumentExtraction>;
  private nextAgencyId = 1;
  private nextMemberId = 1;
  private nextConversationId = 1;
  private nextMessageId = 1;
  private nextNarrativeId = 1;
  private nextExtractionId = 1;

  constructor() {
    this.agencies = new Map();
    this.agencyMembers = new Map();
    this.medicalConversations = new Map();
    this.medicalMessages = new Map();
    this.narratives = new Map();
    this.documentExtractions = new Map();
  }

  // Agency operations
  async getAgency(id: number): Promise<Agency | undefined> {
    return this.agencies.get(id);
  }

  async getAgencyByOwnerId(ownerId: string): Promise<Agency | undefined> {
    return Array.from(this.agencies.values()).find(a => a.ownerId === ownerId);
  }

  async createAgency(agency: InsertAgency): Promise<Agency> {
    const id = this.nextAgencyId++;
    const now = new Date();
    const newAgency: Agency = {
      id,
      name: agency.name,
      ownerId: agency.ownerId,
      stripeCustomerId: agency.stripeCustomerId || null,
      stripeSubscriptionId: agency.stripeSubscriptionId || null,
      subscriptionStatus: agency.subscriptionStatus || "inactive",
      subscriptionPlan: agency.subscriptionPlan || null,
      subscriptionEndsAt: agency.subscriptionEndsAt || null,
      createdAt: now,
      updatedAt: now,
    };
    this.agencies.set(id, newAgency);
    return newAgency;
  }

  async updateAgency(id: number, updates: Partial<Agency>): Promise<Agency | undefined> {
    const existing = this.agencies.get(id);
    if (!existing) return undefined;
    const updated: Agency = { ...existing, ...updates, updatedAt: new Date() };
    this.agencies.set(id, updated);
    return updated;
  }

  // Agency member operations
  async getAgencyMember(userId: string): Promise<AgencyMember | undefined> {
    return Array.from(this.agencyMembers.values()).find(m => m.userId === userId && m.isActive);
  }

  async getAgencyMembers(agencyId: number): Promise<AgencyMember[]> {
    return Array.from(this.agencyMembers.values()).filter(m => m.agencyId === agencyId && m.isActive);
  }

  async createAgencyMember(member: InsertAgencyMember): Promise<AgencyMember> {
    const id = this.nextMemberId++;
    const newMember: AgencyMember = {
      id,
      agencyId: member.agencyId,
      userId: member.userId,
      role: member.role || "member",
      isActive: member.isActive ?? true,
      createdAt: new Date(),
    };
    this.agencyMembers.set(id, newMember);
    return newMember;
  }

  async updateAgencyMember(id: number, updates: Partial<AgencyMember>): Promise<AgencyMember | undefined> {
    const existing = this.agencyMembers.get(id);
    if (!existing) return undefined;
    const updated: AgencyMember = { ...existing, ...updates };
    this.agencyMembers.set(id, updated);
    return updated;
  }

  // Subscription status check
  async getUserSubscription(userId: string): Promise<SubscriptionStatus | undefined> {
    // Check if user is an agency owner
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

    // Check if user is an agency member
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

  // Medical conversations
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
