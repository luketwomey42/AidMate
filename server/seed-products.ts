import { getUncachableStripeClient } from './stripeClient';

async function createProducts() {
  console.log('Creating subscription products in Stripe...');
  
  const stripe = await getUncachableStripeClient();

  const existingProducts = await stripe.products.search({ 
    query: "name:'EMS AI Assistant Pro'" 
  });
  
  if (existingProducts.data.length > 0) {
    console.log('Products already exist, skipping creation');
    console.log('Existing product:', existingProducts.data[0].id);
    return;
  }

  const product = await stripe.products.create({
    name: 'EMS AI Assistant Pro',
    description: 'Full access to all AI tools: Protocol Reference, Narrative Assistant, and Document Scanner. Per-agency subscription with unlimited users.',
    metadata: {
      tier: 'pro',
      features: 'protocol_reference,narrative_assistant,document_scanner',
    },
  });

  console.log('Created product:', product.id);

  const monthlyPrice = await stripe.prices.create({
    product: product.id,
    unit_amount: 4999,
    currency: 'usd',
    recurring: { interval: 'month' },
    metadata: {
      billing_period: 'monthly',
    },
  });

  console.log('Created monthly price:', monthlyPrice.id, '$49.99/month');

  const yearlyPrice = await stripe.prices.create({
    product: product.id,
    unit_amount: 49900,
    currency: 'usd',
    recurring: { interval: 'year' },
    metadata: {
      billing_period: 'yearly',
    },
  });

  console.log('Created yearly price:', yearlyPrice.id, '$499/year (save $100)');

  console.log('\nProducts created successfully!');
  console.log('Product ID:', product.id);
  console.log('Monthly Price ID:', monthlyPrice.id);
  console.log('Yearly Price ID:', yearlyPrice.id);
}

createProducts().catch(console.error);
