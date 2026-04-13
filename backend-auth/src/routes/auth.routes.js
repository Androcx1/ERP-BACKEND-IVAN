const express = require('express');
const router = express.Router();

const { testDb, login, register } = require('../controllers/auth.controller');

// 🔥 NUEVO
const validate = require('../middlewares/validate.middleware');
const { loginSchema, registerSchema } = require('../schemas/auth.schema');

router.get('/test-db', testDb);

// 🔥 CON VALIDACIÓN
router.post('/login', validate(loginSchema), login);
router.post('/register', validate(registerSchema), register);

module.exports = router;