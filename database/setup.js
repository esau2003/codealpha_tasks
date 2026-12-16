// Optional helper: npm run db:setup  -> runs schema.sql and seed.sql using your .env credentials.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
  });
  try {
    for (const file of ['schema.sql', 'seed.sql']) {
      await conn.query(fs.readFileSync(path.join(__dirname, file), 'utf8'));
      console.log(`Ran ${file}`);
    }
    console.log('Database ready.');
  } catch (err) {
    console.error('Database setup failed:', err.message);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
})();
