const db = require('../db');

exports.getMenuByCompany = async (req, res) => {
  const { companyId } = req.params;

  if (!companyId) {
    return res.status(400).json({ error: 'companyId gerekli.' });
  }

  try {
    const companyResult = await db.query(
      'SELECT id, name FROM companies WHERE id = $1',
      [companyId]
    );

    if (companyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Sirket bulunamadi.' });
    }

    const productsResult = await db.query(
      'SELECT id, name, price, category, image_url FROM products WHERE company_id = $1 ORDER BY category, name',
      [companyId]
    );

    res.json({
      company: companyResult.rows[0],
      products: productsResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Menu getirilemedi.' });
  }
};

