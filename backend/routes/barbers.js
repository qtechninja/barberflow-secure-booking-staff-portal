const express = require('express');
const { authenticate, requireOwner } = require('../middleware/auth');
const userModel = require('../models/user');
const appointmentModel = require('../models/appointment');

const router = express.Router();

// Public: active barber list for booking page
router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const data = userModel.getBarbers(db).filter(b => b.isActive);
    // Strip email for public listing
    res.json({ data: data.map(b => ({ id: b.id, name: b.name })) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch barbers' });
  }
});

// Owner-only: full barber list with email/status
router.get('/all', authenticate, requireOwner, (req, res) => {
  try {
    const db = req.app.locals.db;
    res.json({ data: userModel.getBarbers(db) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch barbers' });
  }
});

// Owner-only: dashboard stats
router.get('/stats', authenticate, requireOwner, (req, res) => {
  try {
    const db = req.app.locals.db;
    const barbers = userModel.getBarbers(db);
    const clientCount = db.prepare('SELECT COUNT(*) AS n FROM clients').get().n;
    const todayCount = db.prepare(
      "SELECT COUNT(*) AS n FROM appointments WHERE date(startTime) = date('now')"
    ).get().n;
    const revenueRow = db.prepare(
      'SELECT COALESCE(SUM(s.depositAmount), 0) AS revenue FROM appointments a JOIN services s ON a.service = s.name WHERE a.depositPaid = 1'
    ).get();

    res.json({
      data: {
        totalBarbers: barbers.length,
        activeBarbers: barbers.filter(b => b.isActive).length,
        totalClients: clientCount,
        todayAppointments: todayCount,
        totalRevenue: revenueRow.revenue,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Owner-only: deactivate barber
router.post('/:id/deactivate', authenticate, requireOwner, (req, res) => {
  try {
    const db = req.app.locals.db;
    const barber = userModel.getById(db, req.params.id);
    if (!barber) return res.status(404).json({ error: 'Barber not found' });
    if (barber.role !== 'barber') return res.status(400).json({ error: 'User is not a barber' });

    userModel.setActive(db, req.params.id, false);
    res.json({ data: { message: `${barber.name} has been deactivated` } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to deactivate barber' });
  }
});

// Owner-only: reactivate barber
router.post('/:id/reactivate', authenticate, requireOwner, (req, res) => {
  try {
    const db = req.app.locals.db;
    const barber = userModel.getById(db, req.params.id);
    if (!barber) return res.status(404).json({ error: 'Barber not found' });

    userModel.setActive(db, req.params.id, true);
    res.json({ data: { message: `${barber.name} has been reactivated` } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reactivate barber' });
  }
});

// Owner-only: bulk reassign future appointments
router.post('/:id/reassign', authenticate, requireOwner, (req, res) => {
  try {
    const { targetBarberId } = req.body;
    if (!targetBarberId) {
      return res.status(400).json({ error: 'targetBarberId is required' });
    }

    const db = req.app.locals.db;
    const fromBarber = userModel.getById(db, req.params.id);
    const toBarber = userModel.getById(db, targetBarberId);

    if (!fromBarber) return res.status(404).json({ error: 'Source barber not found' });
    if (!toBarber) return res.status(404).json({ error: 'Target barber not found' });

    const count = appointmentModel.reassignBulk(db, req.params.id, targetBarberId);
    res.json({
      data: {
        message: `Reassigned ${count} upcoming appointments from ${fromBarber.name} to ${toBarber.name}`,
        count,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reassign appointments' });
  }
});

module.exports = router;
