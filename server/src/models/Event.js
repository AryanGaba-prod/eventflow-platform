import mongoose from 'mongoose';

const ticketCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    registeredCount: { type: Number, default: 0, min: 0 },
  },
  { _id: true }
);

const landingSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact'],
    },
    title: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    // Flexible payload per section type (highlights, agenda items, speakers list, FAQ pairs, etc.)
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const formFieldSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: [
        'short_text',
        'long_text',
        'email',
        'phone',
        'number',
        'dropdown',
        'radio',
        'checkbox',
        'date',
        'file',
      ],
    },
    placeholder: { type: String, default: '' },
    required: { type: Boolean, default: false },
    options: [{ type: String }], // for dropdown, radio, checkbox
    validation: {
      minLength: { type: Number },
      maxLength: { type: Number },
      min: { type: Number },
      max: { type: Number },
    },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    title: { type: String, required: [true, 'Event title is required'], trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    description: { type: String, required: [true, 'Description is required'] },
    category: { type: String, required: true, default: 'Conference' },

    // Schedule & Location
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    mode: { type: String, enum: ['online', 'offline', 'hybrid'], default: 'offline' },
    venue: { type: String, default: '' },
    meetingLink: { type: String, default: '' },

    // Organizer & Contact
    organizerName: { type: String, default: '' },
    contactEmail: { type: String, default: '' },
    contactPhone: { type: String, default: '' },

    // Media (Core + Bonus)
    bannerUrl: { type: String, default: '' },
    logoUrl: { type: String, default: '' },
    galleryImages: [{ type: String }],
    promoVideoUrl: { type: String, default: '' },

    // Lifecycle & Registration Window
    status: {
      type: String,
      enum: ['draft', 'published', 'closed', 'cancelled', 'taken_down'],
      default: 'draft',
      index: true,
    },
    takenDownReason: { type: String, default: '' },
    registrationStart: { type: Date },
    registrationEnd: { type: Date },
    maxCapacity: { type: Number, required: true, min: 1, default: 100 },
    totalRegistered: { type: Number, default: 0, min: 0 },

    // Module 6: Ticket Categories
    ticketCategories: {
      type: [ticketCategorySchema],
      default: () => [{ name: 'General', description: 'Standard free entry', quantity: 100, registeredCount: 0 }],
    },

    // Module 4: Landing Page Builder
    landingPage: {
      template: {
        type: String,
        enum: ['modern', 'minimal', 'bold'],
        default: 'modern',
      },
      heroHeading: { type: String, default: '' },
      heroSubheading: { type: String, default: '' },
      highlights: [{ type: String }],
      theme: {
        primaryColor: { type: String, default: '#4f46e5' },
        accentColor: { type: String, default: '#0ea5e9' },
        backgroundColor: { type: String, default: '#ffffff' },
        fontFamily: {
          type: String,
          enum: ['Inter', 'Poppins', 'Playfair Display', 'Space Grotesk'],
          default: 'Inter',
        },
      },
      sections: { type: [landingSectionSchema], default: [] },
    },

    // Module 5: Dynamic Registration Form Builder
    registrationForm: {
      fields: {
        type: [formFieldSchema],
        default: () => [
          {
            id: 'field_full_name',
            label: 'Full Name',
            name: 'fullName',
            type: 'short_text',
            placeholder: 'Enter your full name',
            required: true,
            order: 0,
          },
          {
            id: 'field_email',
            label: 'Email Address',
            name: 'email',
            type: 'email',
            placeholder: 'you@example.com',
            required: true,
            order: 1,
          },
          {
            id: 'field_phone',
            label: 'Phone Number',
            name: 'phone',
            type: 'phone',
            placeholder: '+91 98765 43210',
            required: true,
            order: 2,
          },
        ],
      },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Event', eventSchema);