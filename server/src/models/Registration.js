import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
  {
    registrationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    ticketCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    ticketCategoryName: {
      type: String,
      required: true,
    },
    // Core indexed participant fields for fast search & email delivery
    participantName: {
      type: String,
      required: true,
      trim: true,
    },
    participantEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    participantPhone: {
      type: String,
      default: '',
      trim: true,
    },
    // All submitted dynamic form fields (including uploaded file URLs)
    responses: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    qrCodeDataUrl: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

// Prevent duplicate registration with the same email for the same event
registrationSchema.index({ eventId: 1, participantEmail: 1 }, { unique: true });

export default mongoose.model('Registration', registrationSchema);