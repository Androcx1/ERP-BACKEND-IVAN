const express = require('express');
const router = express.Router();

const {
  addUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser
} = require('../controllers/user.controller');

// 🔥 NUEVO
const validate = require('../middlewares/validate.middleware');
const authMiddleware = require('../middlewares/auth.middleware');
const {
  createUserSchema,
  updateUserSchema
} = require('../schemas/user.schema');

// 🔐 TODAS PROTEGIDAS CON TOKEN

router.post('/', authMiddleware, validate(createUserSchema), addUser);

router.get('/', authMiddleware, getUsers);

router.get('/:id', authMiddleware, getUserById);

router.put('/:id', authMiddleware, validate(updateUserSchema), updateUser);

router.delete('/:id', authMiddleware, deleteUser);

module.exports = router;