import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { generateUniqueSlug } from '../utils/slug.js';
import { uploadToCloudinary } from '../config/cloudinary.js';

const buildDefaultSections = (eventData) => [
  {
    id: 'sec_about',
    type: 'about',
    title: 'About the Event',
    enabled: true,
    order: 0,
    data: {
      content: eventData.description || '',
      highlights: ['Networking with peers', 'Interactive sessions', 'Free certificate of participation'],
    },
  },
  {
    id: 'sec_schedule',
    type: 'schedule',
    title: 'Event Schedule',
    enabled: true,
    order: 1,
    data: {
      items: [
        { time: eventData.startTime || '10:00', title: 'Check-in & Welcome', description: 'Registration desk opens.' },
      ],
    },
  },
  {
    id: 'sec_speakers',
    type: 'speakers',
    title: 'Speakers & Guests',
    enabled: true,
    order: 2,
    data: { items: [] },
  },
  {
    id: 'sec_sponsors',
    type: 'sponsors',
    title: 'Sponsors & Partners',
    enabled: false,
    order: 3,
    data: { items: [] },
  },
  {
    id: 'sec_venue',
    type: 'venue',
    title: 'Venue Details',
    enabled: true,
    order: 4,
    data: {
      venueName: eventData.venue || '',
      address: eventData.venue || '',
      directions: '',
    },
  },
  {
    id: 'sec_faqs',
    type: 'faqs',
    title: 'Frequently Asked Questions',
    enabled: true,
    order: 5,
    data: {
      items: [
        { question: 'Is this event free to attend?', answer: 'Yes, registration is completely free.' },
      ],
    },
  },
  {
    id: 'sec_contact',
    type: 'contact',
    title: 'Contact Information',
    enabled: true,
    order: 6,
    data: {
      organizerName: eventData.organizerName || '',
      email: eventData.contactEmail || '',
      phone: eventData.contactPhone || '',
    },
  },
];

// GET /api/events/dashboard (Module 2)
export const getOrgDashboard = async (req, res, next) => {
  try {
    const orgId = req.org._id;
    const now = new Date();

    const [events, totalRegistrations, recentRegistrations] = await Promise.all([
      Event.find({ organizationId: orgId })
        .select('title slug category date startTime endTime mode status totalRegistered maxCapacity bannerUrl createdAt')
        .sort({ date: 1 })
        .lean(),
      Registration.countDocuments({ organizationId: orgId }),
      Registration.find({ organizationId: orgId })
        .populate('eventId', 'title slug')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    const totalEvents = events.length;
    const activeEvents = events.filter((e) => e.status === 'published').length;
    const upcomingEvents = events.filter((e) => new Date(e.date) >= now && e.status !== 'cancelled');
    const pastEvents = events
      .filter((e) => new Date(e.date) < now || e.status === 'cancelled')
      .reverse();

    res.json({
      success: true,
      stats: {
        totalEvents,
        activeEvents,
        totalRegistrations,
      },
      upcomingEvents,
      pastEvents,
      recentRegistrations,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/events/upload-media (Cloudinary image upload helper)
export const uploadEventMedia = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided.' });
    }
    const folder = req.body.folder ? `eventflow/${req.body.folder}` : 'eventflow/events';
    const result = await uploadToCloudinary(req.file.buffer, { folder, resourceType: 'image' });

    res.status(201).json({
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/events (Module 3)
export const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      date,
      startTime,
      endTime,
      mode,
      venue,
      meetingLink,
      organizerName,
      contactEmail,
      contactPhone,
      bannerUrl,
      logoUrl,
      galleryImages,
      promoVideoUrl,
      registrationStart,
      registrationEnd,
      maxCapacity,
      ticketCategories,
      landingPage,
      registrationForm,
      status,
    } = req.body;

    if (!title || !description || !date || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, date, start time, and end time are required.',
      });
    }

    const slug = await generateUniqueSlug(title);

    const parsedCategories =
      Array.isArray(ticketCategories) && ticketCategories.length > 0
        ? ticketCategories.map((c) => ({
            name: c.name,
            description: c.description || '',
            quantity: Number(c.quantity) || 1,
            registeredCount: 0,
          }))
        : [{ name: 'General', description: 'Standard free pass', quantity: Number(maxCapacity) || 100, registeredCount: 0 }];

    const computedMaxCap =
      Number(maxCapacity) || parsedCategories.reduce((sum, c) => sum + c.quantity, 0);

    const event = await Event.create({
      organizationId: req.org._id,
      title,
      slug,
      description,
      category: category || 'Conference',
      date,
      startTime,
      endTime,
      mode: mode || 'offline',
      venue: venue || '',
      meetingLink: meetingLink || '',
      organizerName: organizerName || req.org.name,
      contactEmail: contactEmail || req.org.email,
      contactPhone: contactPhone || req.org.phone,
      bannerUrl: bannerUrl || '',
      logoUrl: logoUrl || req.org.logoUrl || '',
      galleryImages: Array.isArray(galleryImages) ? galleryImages : [],
      promoVideoUrl: promoVideoUrl || '',
      registrationStart: registrationStart || new Date(),
      registrationEnd: registrationEnd || date,
      maxCapacity: computedMaxCap,
      ticketCategories: parsedCategories,
      status: status === 'published' ? 'published' : 'draft',
      landingPage: landingPage || {
        template: 'modern',
        heroHeading: title,
        heroSubheading: description.slice(0, 160),
        highlights: [],
        theme: {
          primaryColor: '#4f46e5',
          accentColor: '#0ea5e9',
          backgroundColor: '#ffffff',
          fontFamily: 'Inter',
        },
        sections: buildDefaultSections({
          description,
          startTime,
          venue,
          organizerName: organizerName || req.org.name,
          contactEmail: contactEmail || req.org.email,
          contactPhone: contactPhone || req.org.phone,
        }),
      },
      ...(registrationForm ? { registrationForm } : {}),
    });

    res.status(201).json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

// GET /api/events (Org's own events only)
export const getOrgEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ organizationId: req.org._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, events });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:id (Org-isolated)
export const getOrgEventById = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organizationId: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    res.json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

// PUT /api/events/:id (Updates basic info, landing page, form builder, or ticket categories)
export const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organizationId: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.status === 'taken_down') {
      return res.status(403).json({
        success: false,
        message: 'This event was taken down by an administrator and cannot be modified.',
      });
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'date',
      'startTime',
      'endTime',
      'mode',
      'venue',
      'meetingLink',
      'organizerName',
      'contactEmail',
      'contactPhone',
      'bannerUrl',
      'logoUrl',
      'galleryImages',
      'promoVideoUrl',
      'registrationStart',
      'registrationEnd',
      'maxCapacity',
      'landingPage',
      'registrationForm',
    ];

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        event[key] = req.body[key];
      }
    }

    // Safely update ticket categories while preserving existing registeredCount
    if (Array.isArray(req.body.ticketCategories)) {
      const existingMap = new Map(
        event.ticketCategories.map((c) => [c._id.toString(), c.registeredCount])
      );

      event.ticketCategories = req.body.ticketCategories.map((cat) => {
        const prevCount = cat._id ? existingMap.get(String(cat._id)) || 0 : 0;
        const qty = Math.max(Number(cat.quantity) || 1, prevCount);
        return {
          ...(cat._id ? { _id: cat._id } : {}),
          name: cat.name,
          description: cat.description || '',
          quantity: qty,
          registeredCount: prevCount,
        };
      });
    }

    await event.save();
    res.json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/events/:id/status (Publish / Unpublish / Close / Cancel)
export const updateEventStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['draft', 'published', 'closed', 'cancelled'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid event status.' });
    }

    const event = await Event.findOne({
      _id: req.params.id,
      organizationId: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.status === 'taken_down') {
      return res.status(403).json({
        success: false,
        message: 'Cannot change status of an event taken down by the platform admin.',
      });
    }

    event.status = status;
    await event.save();

    res.json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/events/:id
export const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findOneAndDelete({
      _id: req.params.id,
      organizationId: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    await Registration.deleteMany({ eventId: event._id });

    res.json({ success: true, message: 'Event and associated registrations deleted.' });
  } catch (error) {
    next(error);
  }
};