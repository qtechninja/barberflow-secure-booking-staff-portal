function getAll(db) {
  return db.prepare('SELECT id, name, email, role, isActive, createdAt FROM users').all();
}

function getById(db, id) {
  return db.prepare('SELECT id, name, email, role, isActive, createdAt FROM users WHERE id = ?').get(id);
}

function getByEmail(db, email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function getBarbers(db) {
  return db.prepare("SELECT id, name, email, isActive, createdAt FROM users WHERE role = 'barber' ORDER BY name").all();
}

function create(db, { name, email, passwordHash, role }) {
  const result = db.prepare(
    'INSERT INTO users (name, email, passwordHash, role) VALUES (?, ?, ?, ?)'
  ).run(name, email, passwordHash, role);
  return getById(db, result.lastInsertRowid);
}

function setActive(db, id, isActive) {
  db.prepare('UPDATE users SET isActive = ? WHERE id = ?').run(isActive ? 1 : 0, id);
  return getById(db, id);
}

module.exports = { getAll, getById, getByEmail, getBarbers, create, setActive };
