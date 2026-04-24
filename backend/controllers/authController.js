const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// GİZLİ ANAHTAR (Normalde .env dosyasında olmalı, şimdilik buraya yazalım)
const JWT_SECRET = process.env.JWT_SECRET || 'gizli_kelime_buraya';

exports.register = async (req, res) => {
  const { companyName, username, password } = req.body;

  try {
    // 1. Şifreyi şifrele (Hash)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 2. Önce ŞİRKETİ (Restoranı) oluştur
    // RETURNING id diyerek yeni oluşan şirketin ID'sini alıyoruz
    const companyResult = await db.query(
      'INSERT INTO companies (name) VALUES ($1) RETURNING id',
      [companyName]
    );
    const companyId = companyResult.rows[0].id;

    // 3. Şimdi bu şirkete bağlı ADMİNİ oluştur
    const userResult = await db.query(
      'INSERT INTO users (company_id, username, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, username, role',
      [companyId, username, hashedPassword, 'admin']
    );

    res.status(201).json({
      message: 'Restoran ve Admin başarıyla oluşturuldu! 🎉',
      companyId: companyId,
      user: userResult.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Kayıt işlemi başarısız.' });
  }
};

exports.login = async (req, res) => {
  const { username, password } = req.body;

  try {
    // 1. Kullanıcıyı bul
    const userResult = await db.query('SELECT * FROM users WHERE username = $1', [username]);
    
    if (userResult.rows.length === 0) {
      return res.status(400).json({ error: 'Kullanıcı bulunamadı!' });
    }

    const user = userResult.rows[0];

    // 2. Şifreyi kontrol et
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Hatalı şifre!' });
    }

    // 3. Giriş başarılıysa TOKEN (Giriş Kartı) oluştur
    const token = jwt.sign(
      { id: user.id, role: user.role, companyId: user.company_id },
      JWT_SECRET,
      { expiresIn: '1d' } // 1 gün geçerli
    );

    res.json({
      message: 'Giriş Başarılı! 🔓',
      token,
      user: { 
        id: user.id, 
        username: user.username, 
        role: user.role,
        companyId: user.company_id // <-- İŞTE EKLENEN KRİTİK KISIM BURASI
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Giriş hatası.' });
  }
};