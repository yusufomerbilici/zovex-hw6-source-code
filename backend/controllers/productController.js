// controllers/productController.js
const db = require('../db');

exports.addProduct = async (req, res) => {
  // Kullanıcı giriş yapmış mı? (Middleware sayesinde req.user dolu gelir)
  const { companyId } = req.user; 
  const { name, price, category, description, image_url } = req.body;

  try {
    // Ürünü veritabanına ekle
    const result = await db.query(
      'INSERT INTO products (company_id, name, price, category, image_url) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [companyId, name, price, category, image_url]
    );

    res.status(201).json({
      message: 'Ürün başarıyla eklendi! 🥗',
      product: result.rows[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ürün eklenirken hata oluştu.' });
  }
};

exports.getProducts = async (req, res) => {
    // Sadece kendi restoranının ürünlerini getir
    const { companyId } = req.user;
    
    try {
        const result = await db.query('SELECT * FROM products WHERE company_id = $1', [companyId]);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ürünler getirilemedi.' });
    }
};