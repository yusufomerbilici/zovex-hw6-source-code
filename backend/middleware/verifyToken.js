const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const token = req.header('auth-token');
  if (!token) return res.status(401).json({ error: 'Erişim reddedildi.' });

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || 'gizli_kelime_buraya');
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).json({ error: 'Geçersiz token.' });
  }
};