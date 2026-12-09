import multer from 'multer';

const storage = multer.memoryStorage();

const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const allowedDocTypes = [
  ...allowedImageTypes,
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const uploadImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (allowedImageTypes.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, WEBP, and GIF images are allowed.'));
  },
});

export const uploadParticipantFile = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (allowedDocTypes.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only images, PDF, and Word documents are allowed.'));
  },
});