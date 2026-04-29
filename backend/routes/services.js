const express = require('express');
const serviceModel = require('../models/service');

const router = express.Router();

router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    res.json({ data: serviceModel.getAll(db) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

module.exports = router;
