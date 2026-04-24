const { Pool } = require('pg');
require('dotenv').config();

// Veritabanı havuzu oluşturuyoruz
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Bağlantı hatalarını yakalamak için
pool.on('error', (err) => {
  console.error('Beklenmeyen veritabanı hatası:', err);
  process.exit(-1);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
};