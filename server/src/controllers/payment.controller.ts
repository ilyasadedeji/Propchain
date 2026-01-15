// server/src/controllers/payment.controller.ts
import { Request, Response } from 'express';
import { PaymentModel } from '../models/Payment.model';
import { LeaseModel } from '../models/Lease.model';
import { PaymentService } from '../services/payment.service';

export class PaymentController {
  // Create a payment
  static async create(req: Request, res: Response): Promise<any> {
    try {
      const paymentData = req.body;

      // Verify lease exists
      const lease = await LeaseModel.findById(paymentData.lease_id);
      if (!lease) {
        return res.status(404).json({
          success: false,
          message: 'Lease not found',
        });
      }

      const payment = await PaymentModel.create(paymentData);

      res.status(201).json({
        success: true,
        message: 'Payment created successfully',
        data: { payment },
      });
    } catch (error) {
      console.error('Create payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating payment',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // Get all payments
  static async getAll(req: Request, res: Response): Promise<any> {
    try {
      const { status, payment_type, lease_id, limit = 50, offset = 0 } = req.query;

      const filters: any = {};
      if (status) filters.status = status;
      if (payment_type) filters.payment_type = payment_type;
      if (lease_id) filters.lease_id = lease_id;

      const payments = await PaymentModel.getAll(
        filters,
        parseInt(limit as string),
        parseInt(offset as string)
      );

      res.status(200).json({
        success: true,
        data: {
          payments,
          count: payments.length,
        },
      });
    } catch (error) {
      console.error('Get payments error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching payments',
      });
    }
  }

  // Get payment by ID
  static async getById(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const payment = await PaymentModel.findById(id);

      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found',
        });
      }

      res.status(200).json({
        success: true,
        data: { payment },
      });
    } catch (error) {
      console.error('Get payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching payment',
      });
    }
  }

  // Update payment
  static async update(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;
      const updates = req.body;

      const payment = await PaymentModel.findById(id);
      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found',
        });
      }

      const updatedPayment = await PaymentModel.update(id, updates);

      res.status(200).json({
        success: true,
        message: 'Payment updated successfully',
        data: { payment: updatedPayment },
      });
    } catch (error) {
      console.error('Update payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating payment',
      });
    }
  }

  // Delete payment
  static async delete(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const payment = await PaymentModel.findById(id);
      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found',
        });
      }

      await PaymentModel.delete(id);

      res.status(200).json({
        success: true,
        message: 'Payment deleted successfully',
      });
    } catch (error) {
      console.error('Delete payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting payment',
      });
    }
  }

  // Create payment intent (Stripe)
  static async createPaymentIntent(req: Request, res: Response): Promise<any> {
    try {
      const { payment_id } = req.body;

      const payment = await PaymentModel.findById(payment_id);
      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found',
        });
      }

      const paymentIntent = await PaymentService.createPaymentIntent(
        payment.amount,
        'usd',
        {
          payment_id: payment.id,
          lease_id: payment.lease_id,
          tenant_id: payment.tenant_id,
        }
      );

      res.status(200).json({
        success: true,
        data: {
          client_secret: paymentIntent.client_secret,
          payment_intent_id: paymentIntent.id,
        },
      });
    } catch (error) {
      console.error('Create payment intent error:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating payment intent',
      });
    }
  }

  // Process payment (mark as paid)
  static async processPayment(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;
      const { stripe_payment_id } = req.body;

      const payment = await PaymentModel.markAsPaid(id, stripe_payment_id);

      res.status(200).json({
        success: true,
        message: 'Payment processed successfully',
        data: { payment },
      });
    } catch (error) {
      console.error('Process payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Error processing payment',
      });
    }
  }

  // Get overdue payments
  static async getOverduePayments(_req: Request, res: Response): Promise<any> {
    try {
      const payments = await PaymentModel.getOverduePayments();

      res.status(200).json({
        success: true,
        data: {
          payments,
          count: payments.length,
        },
      });
    } catch (error) {
      console.error('Get overdue payments error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching overdue payments',
      });
    }
  }

  // Get upcoming payments
  static async getUpcomingPayments(req: Request, res: Response): Promise<any> {
    try {
      const { days = 7 } = req.query;

      const payments = await PaymentModel.getUpcomingPayments(parseInt(days as string));

      res.status(200).json({
        success: true,
        data: {
          payments,
          count: payments.length,
        },
      });
    } catch (error) {
      console.error('Get upcoming payments error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching upcoming payments',
      });
    }
  }

  // Get payment statistics
  static async getStats(req: Request, res: Response): Promise<any> {
    try {
      const userId = req.user!.userId;

      const stats = await PaymentModel.getPaymentStatsByLandlord(userId);

      res.status(200).json({
        success: true,
        data: { stats },
      });
    } catch (error) {
      console.error('Get payment stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching payment statistics',
      });
    }
  }

  // Create recurring payments for lease
  static async createRecurringPayments(req: Request, res: Response): Promise<any> {
    try {
      const { lease_id } = req.body;

      const payments = await PaymentModel.createRecurringPayments(lease_id);

      res.status(201).json({
        success: true,
        message: `${payments.length} recurring payments created successfully`,
        data: { payments, count: payments.length },
      });
    } catch (error) {
      console.error('Create recurring payments error:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating recurring payments',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}