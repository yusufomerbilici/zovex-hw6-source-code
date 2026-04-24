// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');

// GİZLİ ANAHTAR (authController'daki ile aynı olmalı)
const JWT_SECRET = process.env.JWT_SECRET || 'gizli_kelime_buraya';

module.exports = (req, res, next) => {
  // 1. İsteğin başlığından (Header) Token'ı al
  const token = req.header('auth-token');

  // 2. Token yoksa içeri alma
  if (!token) return res.status(401).json({ error: 'Erişim reddedildi! Token yok.' });

  try {
    // 3. Token geçerli mi diye kontrol et
    const verified = jwt.verify(token, JWT_SECRET);
    
    // 4. Token içindeki bilgileri (id, role, companyId) isteğe ekle
    req.user = verified;
    
    // 5. Her şey tamamsa geçiş izni ver
    next(); 
  } catch (err) {
    res.status(400).json({ error: 'Geçersiz Token!' });
  }
};