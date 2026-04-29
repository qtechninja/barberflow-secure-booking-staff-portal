function getAll(db) {
  return db.prepare('SELECT * FROM clients ORDER BY name').all();
}

function getById(db, id) {
  return db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
}

function create(db, { name, email, phone, servicePreferences }) {
  const result = db.prepare(
    'INSERT INTO clients (name, email, phone, servicePreferences) VALUES (?, ?, ?, ?)'
  ).run(name, email, phone || null, servicePreferences || null);
  return getById(db, result.lastInsertRowid);
}

function update(db, id, { name, email, phone, servicePreferences }) {
  db.prepare(
    'UPDATE clients SET name = ?, email = ?, phone = ?, servicePreferences = ? WHERE id = ?'
  ).run(name, email, phone || null, servicePreferences || null, id);
  return getById(db, id);
}

module.exports = { getAll, getById, create, update };
