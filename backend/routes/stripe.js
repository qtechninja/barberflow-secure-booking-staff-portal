const express = require('express');
const appointmentModel = require('../models/appointment');
const serviceModel = require('../models/service');

const router = express.Router();

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  try {
    return require('stripe')(process.env.STRIPE_SECRET_KEY);
  } catch {
    return null;
  }
}

router.post('/create-checkout-session', async (req, res) => {
  try {
    const { appointmentId, successUrl, cancelUrl } = req.body;
    if (!appointmentId) {
      return res.status(400).json({ error: 'appointmentId is required' });
    }

    const db = req.app.locals.db;
    const appointment = appointmentModel.getById(db, appointmentId);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });

    const service = serviceModel.getByName(db, appointment.service);
    const depositAmount = service ? service.depositAmount : 10;

    const stripe = getStripe();
    if (!stripe) {
      return res.json({
        data: {
          url: null,
          demo: true,
          message: 'Stripe not configured — deposit would be $' + depositAmount,
          depositAmount,
        },
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            unit_amount: Math.round(depositAmount * 100),
            product_data: {
              name: `Deposit — ${appointment.service}`,
              description: `Appointment deposit for ${appointment.service} on ${appointment.startTime}`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: { appointmentId: String(appointmentId) },
      success_url: successUrl || `${process.env.FRONTEND_URL}/book?success=1`,
      cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/book?cancelled=1`,
    });

    db.prepare('UPDATE appointments SET stripeSessionId = ? WHERE id = ?').run(session.id, appointmentId);

    res.json({ data: { url: session.url, sessionId: session.id } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const stripe = getStripe();
  if (!stripe) return res.json({ received: true });

  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).json({ error: 'Webhook signature verification failed' });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const db = req.app.locals.db;
    appointmentModel.markDepositPaidBySession(db, session.id);
    console.log(`Deposit marked paid for session ${session.id}`);
  }

  res.json({ received: true });
});

module.exports = router;
