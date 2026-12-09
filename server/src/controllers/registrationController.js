import crypto from 'crypto';
import mongoose from 'mongoose';
import QRCode from 'qrcode';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { uploadToCloudinary } from '../config/cloudinary.js';
import { validateDynamicResponses } from '../utils/dynamicFormValidator.js';
import { sendRegistrationEmail } from '../utils/email.js';

const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return '""';
  let str = Array.isArray(value) ? value.join('; ') : String(value);
  // Prevent CSV formula injection
  if (/^[=+\-@]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
};

// GET /api/public/events/:slug (Module 7)
export const getPublicEventBySlug = async (req, res, next) => {
  try {
    const event = await Event.findOne({ slug: req.params.slug.toLowerCase() })
      .populate('organizationId', 'name logoUrl description isActive')
      .lean();

    if (!event || !event.organizationId?.isActive) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.status === 'draft' || event.status === 'taken_down') {
      return res.status(404).json({ success: false, message: 'This event is not publicly available.' });
    }

    const now = new Date();
    const regNotStarted = event.registrationStart && now < new Date(event.registrationStart);
    const regEnded = event.registrationEnd && now > new Date(event.registrationEnd);
    const seatsRemaining = Math.max(0, event.maxCapacity - event.totalRegistered);

    const ticketCategories = event.ticketCategories.map((cat) => ({
      ...cat,
      remaining: Math.max(0, cat.quantity - cat.registeredCount),
    }));

    const isRegistrationOpen =
      event.status === 'published' &&
      !regNotStarted &&
      !regEnded &&
      seatsRemaining > 0;

    res.json({
      success: true,
      event: {
        ...event,
        seatsRemaining,
        ticketCategories,
        registrationWindow: {
          isOpen: isRegistrationOpen,
          notStarted: Boolean(regNotStarted),
          ended: Boolean(regEnded),
          soldOut: seatsRemaining === 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/public/events/:slug/register (Module 8 + Atomic Concurrency + QR + Email)
export const registerForEvent = async (req, res, next) => {
  let reservedSeat = false;
  let eventIdForRollback = null;
  let categoryObjectId = null;

  try {
    const event = await Event.findOne({ slug: req.params.slug.toLowerCase() }).populate(
      'organizationId',
      'isActive'
    );

    if (!event || !event.organizationId?.isActive || event.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'Registrations are currently closed for this event.',
      });
    }

    const now = new Date();
    if (event.registrationStart && now < new Date(event.registrationStart)) {
      return res.status(400).json({ success: false, message: 'Registration has not started yet.' });
    }
    if (event.registrationEnd && now > new Date(event.registrationEnd)) {
      return res.status(400).json({ success: false, message: 'Registration deadline has passed.' });
    }

    const { ticketCategoryId } = req.body;
    if (!ticketCategoryId || !mongoose.Types.ObjectId.isValid(ticketCategoryId)) {
      return res.status(400).json({ success: false, message: 'Please select a valid ticket category.' });
    }

    const selectedCategory = event.ticketCategories.id(ticketCategoryId);
    if (!selectedCategory) {
      return res.status(400).json({ success: false, message: 'Selected ticket category does not exist.' });
    }

    // Parse responses (supports both JSON body and multipart/form-data)
    let rawResponses = req.body.responses || {};
    if (typeof rawResponses === 'string') {
      try {
        rawResponses = JSON.parse(rawResponses);
      } catch {
        return res.status(400).json({ success: false, message: 'Invalid form responses format.' });
      }
    }

    // Handle uploaded participant files (Bonus: file upload field)
    if (Array.isArray(req.files) && req.files.length > 0) {
      for (const file of req.files) {
        const isImage = file.mimetype.startsWith('image/');
        const uploaded = await uploadToCloudinary(file.buffer, {
          folder: `eventflow/registrations/${event._id}`,
          resourceType: isImage ? 'image' : 'raw',
        });
        rawResponses[file.fieldname] = uploaded.secure_url;
      }
    }

    // Server-side validation of all dynamic fields
    const { errors, sanitized } = validateDynamicResponses(
      event.registrationForm?.fields || [],
      rawResponses
    );

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Please fix the validation errors in the form.',
        errors,
      });
    }

    // Extract standard participant identity fields for indexing & confirmation email
    const emailField = event.registrationForm?.fields.find((f) => f.type === 'email');
    const phoneField = event.registrationForm?.fields.find((f) => f.type === 'phone');
    const nameField =
      event.registrationForm?.fields.find((f) => /name/i.test(f.name) || /name/i.test(f.label)) ||
      event.registrationForm?.fields[0];

    const participantEmail = String(
      sanitized[emailField?.name] || sanitized.email || req.body.participantEmail || ''
    )
      .trim()
      .toLowerCase();
    const participantName = String(
      sanitized[nameField?.name] || sanitized.fullName || req.body.participantName || 'Participant'
    ).trim();
    const participantPhone = String(
      sanitized[phoneField?.name] || sanitized.phone || req.body.participantPhone || ''
    ).trim();

    if (!participantEmail) {
      return res.status(400).json({
        success: false,
        message: 'A valid email address is required to complete registration.',
      });
    }

    // Check duplicate registration before reserving seat
    const duplicate = await Registration.exists({
      eventId: event._id,
      participantEmail,
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'This email is already registered for this event.',
      });
    }

    // Atomic seat reservation (prevents overbooking under concurrent requests)
    categoryObjectId = new mongoose.Types.ObjectId(ticketCategoryId);
    eventIdForRollback = event._id;

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        status: 'published',
        $expr: {
          $and: [
            { $lt: ['$totalRegistered', '$maxCapacity'] },
            {
              $gt: [
                {
                  $size: {
                    $filter: {
                      input: '$ticketCategories',
                      as: 'cat',
                      cond: {
                        $and: [
                          { $eq: ['$$cat._id', categoryObjectId] },
                          { $lt: ['$$cat.registeredCount', '$$cat.quantity'] },
                        ],
                      },
                    },
                  },
                },
                0,
              ],
            },
          ],
        },
      },
      {
        $inc: {
          totalRegistered: 1,
          'ticketCategories.$[cat].registeredCount': 1,
        },
      },
      {
        arrayFilters: [{ 'cat._id': categoryObjectId }],
        new: true,
      }
    );

    if (!updatedEvent) {
      return res.status(409).json({
        success: false,
        message: 'Sorry, seats for this ticket category or event have just sold out.',
      });
    }
    reservedSeat = true;

    const year = new Date().getFullYear();
    const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const registrationId = `EVT-${year}-${randomCode}`;

    const qrPayload = JSON.stringify({
      registrationId,
      event: event.title,
      participant: participantName,
      ticket: selectedCategory.name,
    });
    const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, { width: 300, margin: 2 });

    const registration = await Registration.create({
      registrationId,
      eventId: event._id,
      organizationId: event.organizationId._id,
      ticketCategoryId: categoryObjectId,
      ticketCategoryName: selectedCategory.name,
      participantName,
      participantEmail,
      participantPhone,
      responses: sanitized,
      qrCodeDataUrl,
    });

    // Send confirmation email (non-blocking for user response)
    const emailPreviewUrl = await sendRegistrationEmail({
      to: participantEmail,
      participantName,
      event,
      registrationId,
      ticketCategoryName: selectedCategory.name,
      qrCodeDataUrl,
    });

    res.status(201).json({
      success: true,
      message: 'Registration confirmed!',
      registration: {
        id: registration._id,
        registrationId: registration.registrationId,
        participantName: registration.participantName,
        participantEmail: registration.participantEmail,
        ticketCategoryName: registration.ticketCategoryName,
        qrCodeDataUrl: registration.qrCodeDataUrl,
        createdAt: registration.createdAt,
        event: {
          title: event.title,
          slug: event.slug,
          date: event.date,
          startTime: event.startTime,
          endTime: event.endTime,
          mode: event.mode,
          venue: event.venue,
          bannerUrl: event.bannerUrl,
        },
      },
      ...(emailPreviewUrl ? { emailPreviewUrl } : {}),
    });
  } catch (error) {
    // Roll back seat count if registration save failed after atomic increment
    if (reservedSeat && eventIdForRollback && categoryObjectId) {
      await Event.updateOne(
        { _id: eventIdForRollback },
        {
          $inc: {
            totalRegistered: -1,
            'ticketCategories.$[cat].registeredCount': -1,
          },
        },
        { arrayFilters: [{ 'cat._id': categoryObjectId }] }
      ).catch(() => {});
    }
    next(error);
  }
};

// GET /api/events/:id/participants (Module 9: Stats, Chart, Search & Filter)
export const getEventParticipants = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organizationId: req.org._id,
    }).lean();

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const { search, ticketCategoryId, dateFrom, dateTo } = req.query;
    const filter = { eventId: event._id, organizationId: req.org._id };

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { participantName: regex },
        { participantEmail: regex },
        { participantPhone: regex },
        { registrationId: regex },
      ];
    }

    if (ticketCategoryId && mongoose.Types.ObjectId.isValid(ticketCategoryId)) {
      filter.ticketCategoryId = new mongoose.Types.ObjectId(ticketCategoryId);
    }

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [participants, timeline] = await Promise.all([
      Registration.find(filter).sort({ createdAt: -1 }).lean(),
      Registration.aggregate([
        { $match: { eventId: event._id } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, date: '$_id', count: 1 } },
      ]),
    ]);

    res.json({
      success: true,
      stats: {
        totalRegistrations: event.totalRegistered,
        maxCapacity: event.maxCapacity,
        seatsRemaining: Math.max(0, event.maxCapacity - event.totalRegistered),
        byCategory: event.ticketCategories.map((c) => ({
          _id: c._id,
          name: c.name,
          quantity: c.quantity,
          registeredCount: c.registeredCount,
          remaining: Math.max(0, c.quantity - c.registeredCount),
        })),
      },
      timeline,
      participants,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:id/participants/export (Module 9: CSV Export)
export const exportParticipantsCsv = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organizationId: req.org._id,
    }).lean();

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const participants = await Registration.find({
      eventId: event._id,
      organizationId: req.org._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    const dynamicFields = event.registrationForm?.fields || [];
    const headers = [
      'Registration ID',
      'Name',
      'Email',
      'Phone',
      'Ticket Category',
      'Registered At',
      ...dynamicFields.map((f) => f.label),
    ];

    const rows = participants.map((p) => [
      p.registrationId,
      p.participantName,
      p.participantEmail,
      p.participantPhone,
      p.ticketCategoryName,
      new Date(p.createdAt).toISOString(),
      ...dynamicFields.map((f) => p.responses?.[f.name] ?? ''),
    ]);

    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${event.slug}-participants.csv"`
    );
    res.send(csv);
  } catch (error) {
    next(error);
  }
};