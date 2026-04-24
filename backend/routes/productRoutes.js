// routes/productRoutes.js
const express = require('express');
const router = express.Router(); // "Router" büyük harfle olmalı
const productController = require('../controllers/productController');
const verifyToken = require('../middleware/authMiddleware'); 

// --- Rotalar ---

// 1. Ürün Ekleme (Sadece Token'ı olan girebilir)
// verifyToken middleware'i önce çalışır, geçerse productController çalışır
router.post('/', verifyToken, productController.addProduct);

// 2. Ürünleri Listeleme (Sadece Token'ı olan görebilir)
router.get('/', verifyToken, productController.getProducts);

// BU SATIR ÇOK ÖNEMLİ! Bunu unutursak server.js hata verir.
module.exports = router;