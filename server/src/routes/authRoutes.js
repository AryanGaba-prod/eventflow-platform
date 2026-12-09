import { Router } from 'express';
import {
  registerOrg,
  loginOrg,
  logoutOrg,
  getOrgMe,
  loginAdmin,
  logoutAdmin,
  getAdminMe,
} from '../controllers/authController.js';
import { protectOrg, protectAdmin } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';

const router = Router();

// Organization auth
router.post('/register', uploadImage.single('logo'), registerOrg);
router.post('/login', loginOrg);
router.post('/logout', logoutOrg);
router.get('/me', protectOrg, getOrgMe);

// Platform admin auth
router.post('/admin/login', loginAdmin);
router.post('/admin/logout', logoutAdmin);
router.get('/admin/me', protectAdmin, getAdminMe);

export default router;