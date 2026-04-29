const express = require('express');
const { authenticate, requireOwner } = require('../middleware/auth');
const appointmentModel = require('../models/appointment');
const clientModel = require('../models/client');

const router = express.Router();

router.get('/', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;

    if (req.user.role === 'barber') {
      if (req.query.full === 'true') {
        return res.status(403).json({ error: 'Barbers cannot access full appointment data' });
      }

      const rows = appointmentModel.getTodayForBarber(db, req.user.id);
      const data = rows.map(a => ({
        id: a.id,
        service: a.service,
        startTime: a.startTime,
        status: a.status,
        depositPaid: a.depositPaid,
        client: { firstName: a.clientName.split(' ')[0] },
      }));
      return res.json({ data });
    }

    const data = appointmentModel.getAll(db);
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

router.post('/', (req, res) => {
  try {
    const { clientId, barberId, service, startTime, clientName, clientEmail, clientPhone } = req.body;

    if (!service || !barberId || !startTime) {
      return res.status(400).json({ error: 'service, barberId, and startTime are required' });
    }

    const db = req.app.locals.db;
    let resolvedClientId = clientId;

    if (!resolvedClientId && clientName && clientEmail) {
      const newClient = clientModel.create(db, { name: clientName, email: clientEmail, phone: clientPhone });
      resolvedClientId = newClient.id;
    }

    if (!resolvedClientId) {
      return res.status(400).json({ error: 'Client information is required' });
    }

    const appointment = appointmentModel.create(db, {
      clientId: resolvedClientId,
      barberId,
      service,
      startTime,
    });

    res.status(201).json({ data: appointment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create appointment' });
  }
});

router.patch('/:id/status', authenticate, requireOwner, (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['scheduled', 'confirmed', 'completed', 'cancelled'];
    if (!status || !allowed.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${allowed.join(', ')}` });
    }
    const db = req.app.locals.db;
    db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, req.params.id);
    const data = appointmentModel.getById(db, req.params.id);
    if (!data) return res.status(404).json({ error: 'Appointment not found' });
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update appointment' });
  }
});

module.exports = router;
