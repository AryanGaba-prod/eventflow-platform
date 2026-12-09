import { Router } from 'express';
import { protectAdmin } from '../middleware/auth.js';
import {
  getAdminStats,
  getAllOrganizations,
  toggleOrganizationStatus,
  getAllEvents,
  toggleEventTakedown,
} from '../controllers/adminController.js';

const router = Router();

router.use(protectAdmin);

router.get('/stats', getAdminStats);
router.get('/organizations', getAllOrganizations);
router.patch('/organizations/:id/toggle', toggleOrganizationStatus);
router.get('/events', getAllEvents);
router.patch('/events/:id/takedown', toggleEventTakedown);

export default router;