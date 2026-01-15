// server/src/services/payment.service.ts
import Stripe from 'stripe';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
}) : null;

export class PaymentService {
  // Create a payment intent
  static async createPaymentIntent(amount: number, currency: string = 'usd', metadata?: any): Promise<any> {
    if (!stripe) {
      // Mock response for development without Stripe keys
      return {
        id: `pi_mock_${Date.now()}`,
        client_secret: `mock_secret_${Date.now()}`,
        amount,
        currency,
        status: 'requires_payment_method',
      };
    }

    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        metadata: metadata || {},
        automatic_payment_methods: {
          enabled: true,
        },
      });

      return paymentIntent;
    } catch (error) {
      console.error('Stripe payment intent creation error:', error);
      throw error;
    }
  }

  // Retrieve payment intent
  static async retrievePaymentIntent(paymentIntentId: string): Promise<any> {
    if (!stripe) {
      return {
        id: paymentIntentId,
        status: 'succeeded',
        amount: 250000,
        currency: 'usd',
      };
    }

    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      return paymentIntent;
    } catch (error) {
      console.error('Stripe retrieve payment intent error:', error);
      throw error;
    }
  }

  // Cancel payment intent
  static async cancelPaymentIntent(paymentIntentId: string): Promise<any> {
    if (!stripe) {
      return { id: paymentIntentId, status: 'canceled' };
    }

    try {
      const paymentIntent = await stripe.paymentIntents.cancel(paymentIntentId);
      return paymentIntent;
    } catch (error) {
      console.error('Stripe cancel payment intent error:', error);
      throw error;
    }
  }

  // Create a customer
  static async createCustomer(email: string, name: string, metadata?: any): Promise<any> {
    if (!stripe) {
      return {
        id: `cus_mock_${Date.now()}`,
        email,
        name,
      };
    }

    try {
      const customer = await stripe.customers.create({
        email,
        name,
        metadata: metadata || {},
      });

      return customer;
    } catch (error) {
      console.error('Stripe create customer error:', error);
      throw error;
    }
  }

  // Create a refund
  static async createRefund(paymentIntentId: string, amount?: number): Promise<any> {
    if (!stripe) {
      return {
        id: `re_mock_${Date.now()}`,
        payment_intent: paymentIntentId,
        amount,
        status: 'succeeded',
      };
    }

    try {
      const refund = await stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount ? Math.round(amount * 100) : undefined,
      });

      return refund;
    } catch (error) {
      console.error('Stripe refund error:', error);
      throw error;
    }
  }

  // Verify webhook signature
  static verifyWebhookSignature(payload: string | Buffer, signature: string, secret: string): any {
    if (!stripe) {
      return JSON.parse(payload.toString());
    }

    try {
      const event = stripe.webhooks.constructEvent(payload, signature, secret);
      return event;
    } catch (error) {
      console.error('Webhook signature verification failed:', error);
      throw error;
    }
  }

  // Create a setup intent (for saving payment methods)
  static async createSetupIntent(customerId: string): Promise<any> {
    if (!stripe) {
      return {
        id: `seti_mock_${Date.now()}`,
        client_secret: `mock_setup_secret_${Date.now()}`,
      };
    }

    try {
      const setupIntent = await stripe.setupIntents.create({
        customer: customerId,
        payment_method_types: ['card'],
      });

      return setupIntent;
    } catch (error) {
      console.error('Stripe setup intent error:', error);
      throw error;
    }
  }

  // List payment methods for customer
  static async listPaymentMethods(customerId: string): Promise<any> {
    if (!stripe) {
      return { data: [] };
    }

    try {
      const paymentMethods = await stripe.paymentMethods.list({
        customer: customerId,
        type: 'card',
      });

      return paymentMethods;
    } catch (error) {
      console.error('Stripe list payment methods error:', error);
      throw error;
    }
  }

  // Charge a saved payment method
  static async chargePaymentMethod(
    customerId: string,
    paymentMethodId: string,
    amount: number,
    currency: string = 'usd',
    metadata?: any
  ): Promise<any> {
    if (!stripe) {
      return {
        id: `pi_mock_${Date.now()}`,
        status: 'succeeded',
        amount,
        currency,
      };
    }

    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100),
        currency,
        customer: customerId,
        payment_method: paymentMethodId,
        off_session: true,
        confirm: true,
        metadata: metadata || {},
      });

      return paymentIntent;
    } catch (error) {
      console.error('Stripe charge payment method error:', error);
      throw error;
    }
  }
}