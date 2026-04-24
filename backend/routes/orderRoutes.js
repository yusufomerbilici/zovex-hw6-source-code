// routes/orderRoutes.js
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const verifyToken = require('../middleware/verifyToken');

router.post('/', verifyToken, orderController.createOrder);
router.put('/:id/ready', verifyToken, orderController.markOrderReady);
router.post('/:id/partial', verifyToken, orderController.notifyPartial);

// YENİ EKLENEN ROTASYONLAR (POS SİSTEMİ İÇİN)
router.get('/kitchen', verifyToken, orderController.getKitchenOrders); // Mutfak F5 atınca çalışacak
router.get('/table/:table_no', verifyToken, orderController.getTableBill); // Masa adisyonu için
router.post('/table/:table_no/pay', verifyToken, orderController.takePayment); // Ödeme alma için

module.exports = router;