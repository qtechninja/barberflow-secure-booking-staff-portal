const bcrypt = require('bcryptjs');

function seed(db) {
  const userCount = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (userCount > 0) return;

  const ownerHash = bcrypt.hashSync('owner123', 10);
  const barberHash = bcrypt.hashSync('barber123', 10);

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, passwordHash, role, isActive) VALUES (?, ?, ?, ?, ?)'
  );
  insertUser.run('Marcus Cole', 'owner@barberflow.com', ownerHash, 'owner', 1);
  insertUser.run('James Rivera', 'james@barberflow.com', barberHash, 'barber', 1);
  insertUser.run('Devon Ellis', 'devon@barberflow.com', barberHash, 'barber', 1);
  insertUser.run('Carlos Vega', 'carlos@barberflow.com', barberHash, 'barber', 1);

  const insertService = db.prepare(
    'INSERT INTO services (name, durationMinutes, depositAmount) VALUES (?, ?, ?)'
  );
  insertService.run('Classic Cut', 30, 10);
  insertService.run('Fade & Line-up', 45, 15);
  insertService.run('Beard Trim & Shape', 20, 8);
  insertService.run('Full Grooming Package', 75, 25);
  insertService.run('Kids Cut', 20, 5);

  const insertClient = db.prepare(
    'INSERT INTO clients (name, email, phone, servicePreferences) VALUES (?, ?, ?, ?)'
  );
  insertClient.run('Anthony Williams', 'anthony.williams@gmail.com', '(310) 555-0142', 'Prefers fade cuts, high fade with line-up');
  insertClient.run('Michael Johnson', 'mjohnson@yahoo.com', '(213) 555-0189', 'Classic cuts only, no razors near the hairline');
  insertClient.run('David Martinez', 'd.martinez@gmail.com', '(424) 555-0123', 'Beard specialist needed, full beard work');
  insertClient.run('Robert Thompson', 'rthompson@gmail.com', '(310) 555-0167', 'Prefers full grooming package every 3 weeks');
  insertClient.run('Christopher Davis', 'cdavis@hotmail.com', '(213) 555-0145', 'Fade and beard combo, biweekly visits');
  insertClient.run('Daniel Garcia', 'dgarcia@gmail.com', '(424) 555-0178', 'Kids cut for son, gentle approach required');
  insertClient.run('Matthew Wilson', 'mwilson@gmail.com', '(310) 555-0156', 'Classic cut, low fade preferred');
  insertClient.run('Joseph Anderson', 'janderson@yahoo.com', '(213) 555-0134', 'High fade enthusiast, every 2 weeks');
  insertClient.run('James Taylor', 'jtaylor@gmail.com', '(424) 555-0189', 'Full grooming regular, once a month');
  insertClient.run('Kevin Brown', 'kbrown@gmail.com', '(310) 555-0112', 'New client, first visit');

  const insertAppt = db.prepare(
    'INSERT INTO appointments (clientId, barberId, service, startTime, status, depositPaid) VALUES (?, ?, ?, ?, ?, ?)'
  );

  // Today: 2026-04-29 (barber IDs: James=2, Devon=3, Carlos=4)
  insertAppt.run(1, 2, 'Fade & Line-up', '2026-04-29T09:00:00', 'confirmed', 1);
  insertAppt.run(2, 2, 'Classic Cut', '2026-04-29T10:30:00', 'confirmed', 1);
  insertAppt.run(3, 3, 'Beard Trim & Shape', '2026-04-29T11:00:00', 'scheduled', 0);
  insertAppt.run(4, 3, 'Full Grooming Package', '2026-04-29T14:00:00', 'scheduled', 0);
  insertAppt.run(5, 4, 'Classic Cut', '2026-04-29T15:30:00', 'scheduled', 0);

  // Past: completed
  insertAppt.run(6, 2, 'Kids Cut', '2026-04-28T09:00:00', 'completed', 1);
  insertAppt.run(7, 3, 'Classic Cut', '2026-04-28T11:00:00', 'completed', 1);
  insertAppt.run(8, 2, 'Fade & Line-up', '2026-04-27T10:00:00', 'completed', 1);
  insertAppt.run(9, 4, 'Full Grooming Package', '2026-04-27T14:00:00', 'completed', 1);
  insertAppt.run(10, 3, 'Classic Cut', '2026-04-26T09:00:00', 'completed', 1);
  insertAppt.run(1, 2, 'Fade & Line-up', '2026-04-25T11:00:00', 'completed', 1);
  insertAppt.run(2, 4, 'Classic Cut', '2026-04-25T10:00:00', 'completed', 1);
  insertAppt.run(3, 3, 'Beard Trim & Shape', '2026-04-24T15:00:00', 'completed', 1);
  insertAppt.run(4, 2, 'Full Grooming Package', '2026-04-23T09:00:00', 'completed', 1);
  insertAppt.run(5, 4, 'Fade & Line-up', '2026-04-22T14:00:00', 'completed', 1);
  insertAppt.run(6, 3, 'Kids Cut', '2026-04-21T10:00:00', 'completed', 1);
  insertAppt.run(7, 2, 'Classic Cut', '2026-04-20T11:00:00', 'completed', 1);

  // Future: scheduled
  insertAppt.run(6, 2, 'Kids Cut', '2026-04-30T09:00:00', 'scheduled', 1);
  insertAppt.run(7, 3, 'Classic Cut', '2026-04-30T11:00:00', 'scheduled', 1);
  insertAppt.run(1, 2, 'Fade & Line-up', '2026-05-01T10:00:00', 'scheduled', 0);
  insertAppt.run(8, 4, 'Classic Cut', '2026-05-01T14:00:00', 'scheduled', 0);
  insertAppt.run(9, 3, 'Full Grooming Package', '2026-05-02T09:00:00', 'scheduled', 0);
  insertAppt.run(10, 2, 'Classic Cut', '2026-05-03T10:00:00', 'scheduled', 0);
  insertAppt.run(3, 4, 'Beard Trim & Shape', '2026-05-05T11:00:00', 'scheduled', 0);
  insertAppt.run(5, 3, 'Fade & Line-up', '2026-05-06T15:00:00', 'scheduled', 0);

  console.log('Database seeded with demo data');
}

module.exports = { seed };
