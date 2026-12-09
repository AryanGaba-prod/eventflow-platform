import { Router } from 'express';
import { protectOrg } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import {
  getOrgDashboard,
  uploadEventMedia,
  createEvent,
  getOrgEvents,
  getOrgEventById,
  updateEvent,
  updateEventStatus,
  deleteEvent,
} from '../controllers/eventController.js';
import {
  getEventParticipants,
  exportParticipantsCsv,
} from '../controllers/registrationController.js';

const router = Router();

// Every route below requires an authenticated, active Organization
router.use(protectOrg);

router.get('/dashboard', getOrgDashboard);
router.post('/upload-media', uploadImage.single('image'), uploadEventMedia);

router.route('/').get(getOrgEvents).post(createEvent);
router.route('/:id').get(getOrgEventById).put(updateEvent).delete(deleteEvent);
router.patch('/:id/status', updateEventStatus);

router.get('/:id/participants', getEventParticipants);
router.get('/:id/participants/export', exportParticipantsCsv);

export default router;