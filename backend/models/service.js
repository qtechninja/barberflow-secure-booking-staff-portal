function getAll(db) {
  return db.prepare('SELECT * FROM services ORDER BY name').all();
}

function getById(db, id) {
  return db.prepare('SELECT * FROM services WHERE id = ?').get(id);
}

function getByName(db, name) {
  return db.prepare('SELECT * FROM services WHERE name = ?').get(name);
}

module.exports = { getAll, getById, getByName };
