import { Router } from 'express';
import {
  getPublicEventBySlug,
  registerForEvent,
} from '../controllers/registrationController.js';
import { uploadParticipantFile } from '../middleware/upload.js';

const router = Router();

router.get('/events/:slug', getPublicEventBySlug);
router.post('/events/:slug/register', uploadParticipantFile.any(), registerForEvent);

export default router;