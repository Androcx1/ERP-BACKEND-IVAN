const express = require('express');
const router = express.Router();

const {
  createGroup,
  getGroups,
  getGroupById,
  updateGroup,
  deleteGroup,
  addMember,
  getMembers,
  removeMember,
  assignGroupPermission,
  getUserGroupPermissions,
  removeGroupPermission
} = require('../controllers/group.controller');

const authMiddleware = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  createGroupSchema,
  updateGroupSchema
} = require('../schemas/group.schema');

router.post('/', authMiddleware, validate(createGroupSchema), createGroup);
router.get('/', authMiddleware, getGroups);

router.post('/:id/members', authMiddleware, addMember);
router.get('/:id/members', authMiddleware, getMembers);
router.delete('/:id/members/:userId', authMiddleware, removeMember);

router.get('/:id', authMiddleware, getGroupById);
router.put('/:id', authMiddleware, validate(updateGroupSchema), updateGroup);
router.delete('/:id', authMiddleware, deleteGroup);

router.post('/:id/permissions', authMiddleware, assignGroupPermission);
router.get('/:id/permissions/:userId', authMiddleware, getUserGroupPermissions);
router.delete('/:id/permissions/:userId/:permissionId', authMiddleware, removeGroupPermission);

module.exports = router;