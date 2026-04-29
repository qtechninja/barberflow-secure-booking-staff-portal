const express = require('express');
const { authenticate, requireOwner } = require('../middleware/auth');
const clientModel = require('../models/client');
const appointmentModel = require('../models/appointment');

const router = express.Router();

router.use(authenticate, requireOwner);

router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const data = clientModel.getAll(db);
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch clients' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const client = clientModel.getById(db, req.params.id);
    if (!client) return res.status(404).json({ error: 'Client not found' });

    const appointments = appointmentModel.getByClient(db, req.params.id);
    res.json({ data: { ...client, appointments } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch client' });
  }
});

module.exports = router;
