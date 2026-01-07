import { getStripeSync, getUncachableStripeClient } from './stripeClient';
import { storage } from './storage';
import { db } from './db';
import { sql } from 'drizzle-orm';
import Stripe from 'stripe';

export class WebhookHandlers {
  static async processWebhook(payload: Buffer, signature: string): Promise<void> {
    if (!Buffer.isBuffer(payload)) {
      throw new Error(
        'STRIPE WEBHOOK ERROR: Payload must be a Buffer. ' +
        'Received type: ' + typeof payload + '. ' +
        'This usually means express.json() parsed the body before reaching this handler. ' +
        'FIX: Ensure webhook route is registered BEFORE app.use(express.json()).'
      );
    }

    const sync = await getStripeSync();
    await sync.processWebhook(payload, signature);
    
    const stripe = await getUncachableStripeClient();
    const webhookSecret = await WebhookHandlers.getWebhookSecret();
    
    if (webhookSecret) {
      try {
        const event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
        await WebhookHandlers.handleEvent(event);
      } catch (err: any) {
        console.log('Webhook event processing note:', err.message);
      }
    }
  }
  
  static async getWebhookSecret(): Promise<string | null> {
    try {
      const result = await db.execute(sql`
        SELECT secret FROM stripe.webhook_endpoints LIMIT 1
      `);
      return (result.rows[0] as any)?.secret || null;
    } catch {
      return null;
    }
  }
  
  static async handleEvent(event: Stripe.Event): Promise<void> {
    console.log(`Processing Stripe event: ${event.type}`);
    
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await WebhookHandlers.handleSubscriptionChange(event.data.object as Stripe.Subscription);
        break;
        
      case 'customer.subscription.deleted':
        await WebhookHandlers.handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;
        
      case 'invoice.paid':
        await WebhookHandlers.handleInvoicePaid(event.data.object as Stripe.Invoice);
        break;
        
      case 'invoice.payment_failed':
        await WebhookHandlers.handlePaymentFailed(event.data.object as Stripe.Invoice);
        break;
    }
  }
  
  static async handleSubscriptionChange(subscription: Stripe.Subscription): Promise<void> {
    const customerId = typeof subscription.customer === 'string' 
      ? subscription.customer 
      : subscription.customer.id;
      
    const agency = await storage.getAgencyByStripeCustomerId(customerId);
    if (!agency) {
      console.log(`No agency found for customer ${customerId}`);
      return;
    }
    
    let status: string;
    switch (subscription.status) {
      case 'active':
      case 'trialing':
        status = 'active';
        break;
      case 'past_due':
        status = 'past_due';
        break;
      case 'canceled':
      case 'unpaid':
        status = 'canceled';
        break;
      default:
        status = 'inactive';
    }
    
    const endsAt = subscription.current_period_end 
      ? new Date(subscription.current_period_end * 1000) 
      : null;
      
    await storage.updateAgency(agency.id, {
      stripeSubscriptionId: subscription.id,
      subscriptionStatus: status,
      subscriptionEndsAt: endsAt,
    });
    
    console.log(`Updated agency ${agency.id} subscription status to ${status}`);
  }
  
  static async handleSubscriptionDeleted(subscription: Stripe.Subscription): Promise<void> {
    const customerId = typeof subscription.customer === 'string' 
      ? subscription.customer 
      : subscription.customer.id;
      
    const agency = await storage.getAgencyByStripeCustomerId(customerId);
    if (!agency) return;
    
    await storage.updateAgency(agency.id, {
      subscriptionStatus: 'canceled',
      subscriptionEndsAt: new Date(),
    });
    
    console.log(`Agency ${agency.id} subscription canceled`);
  }
  
  static async handleInvoicePaid(invoice: Stripe.Invoice): Promise<void> {
    if (!invoice.subscription) return;
    
    const customerId = typeof invoice.customer === 'string' 
      ? invoice.customer 
      : invoice.customer?.id;
      
    if (!customerId) return;
    
    const agency = await storage.getAgencyByStripeCustomerId(customerId);
    if (!agency) return;
    
    await storage.updateAgency(agency.id, {
      subscriptionStatus: 'active',
    });
    
    console.log(`Agency ${agency.id} payment confirmed, subscription active`);
  }
  
  static async handlePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
    const customerId = typeof invoice.customer === 'string' 
      ? invoice.customer 
      : invoice.customer?.id;
      
    if (!customerId) return;
    
    const agency = await storage.getAgencyByStripeCustomerId(customerId);
    if (!agency) return;
    
    await storage.updateAgency(agency.id, {
      subscriptionStatus: 'past_due',
    });
    
    console.log(`Agency ${agency.id} payment failed, subscription past_due`);
  }
}
