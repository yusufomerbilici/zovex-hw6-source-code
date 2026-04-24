const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/menu/:companyId', publicController.getMenuByCompany);

module.exports = router;

