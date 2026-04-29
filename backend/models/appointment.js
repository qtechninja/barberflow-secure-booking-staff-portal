function getAll(db) {
  return db.prepare(`
    SELECT a.*, c.name AS clientName, c.email AS clientEmail, c.phone AS clientPhone,
           u.name AS barberName
    FROM appointments a
    JOIN clients c ON a.clientId = c.id
    JOIN users u ON a.barberId = u.id
    ORDER BY a.startTime DESC
  `).all();
}

function getTodayForBarber(db, barberId) {
  return db.prepare(`
    SELECT a.id, a.service, a.startTime, a.status, a.depositPaid,
           c.name AS clientName
    FROM appointments a
    JOIN clients c ON a.clientId = c.id
    WHERE a.barberId = ? AND date(a.startTime) = date('now')
    ORDER BY a.startTime
  `).all(barberId);
}

function getById(db, id) {
  return db.prepare(`
    SELECT a.*, c.name AS clientName, c.email AS clientEmail, c.phone AS clientPhone,
           u.name AS barberName
    FROM appointments a
    JOIN clients c ON a.clientId = c.id
    JOIN users u ON a.barberId = u.id
    WHERE a.id = ?
  `).get(id);
}

function getByClient(db, clientId) {
  return db.prepare(`
    SELECT a.*, u.name AS barberName
    FROM appointments a
    JOIN users u ON a.barberId = u.id
    WHERE a.clientId = ?
    ORDER BY a.startTime DESC
  `).all(clientId);
}

function create(db, { clientId, barberId, service, startTime }) {
  const result = db.prepare(
    'INSERT INTO appointments (clientId, barberId, service, startTime) VALUES (?, ?, ?, ?)'
  ).run(clientId, barberId, service, startTime);
  return getById(db, result.lastInsertRowid);
}

function markDepositPaid(db, id, stripeSessionId) {
  db.prepare(
    'UPDATE appointments SET depositPaid = 1, stripeSessionId = ? WHERE id = ?'
  ).run(stripeSessionId, id);
}

function markDepositPaidBySession(db, sessionId) {
  db.prepare(
    'UPDATE appointments SET depositPaid = 1 WHERE stripeSessionId = ?'
  ).run(sessionId);
}

function reassignBulk(db, fromBarberId, toBarberId) {
  const result = db.prepare(`
    UPDATE appointments
    SET barberId = ?
    WHERE barberId = ? AND startTime > datetime('now') AND status NOT IN ('cancelled', 'completed')
  `).run(toBarberId, fromBarberId);
  return result.changes;
}

function getTotalRevenue(db) {
  const row = db.prepare(`
    SELECT COUNT(*) AS count, SUM(s.depositAmount) AS revenue
    FROM appointments a
    JOIN services s ON a.service = s.name
    WHERE a.depositPaid = 1
  `).get();
  return row;
}

module.exports = { getAll, getTodayForBarber, getById, getByClient, create, markDepositPaid, markDepositPaidBySession, reassignBulk, getTotalRevenue };
