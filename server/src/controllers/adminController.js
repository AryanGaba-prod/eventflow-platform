import Organization from '../models/Organization.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';

// GET /api/admin/stats
export const getAdminStats = async (_req, res, next) => {
  try {
    const [totalOrgs, activeOrgs, totalEvents, publishedEvents, totalRegistrations] =
      await Promise.all([
        Organization.countDocuments(),
        Organization.countDocuments({ isActive: true }),
        Event.countDocuments(),
        Event.countDocuments({ status: 'published' }),
        Registration.countDocuments(),
      ]);

    res.json({
      success: true,
      stats: {
        totalOrgs,
        activeOrgs,
        totalEvents,
        publishedEvents,
        totalRegistrations,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/organizations
export const getAllOrganizations = async (_req, res, next) => {
  try {
    const orgs = await Organization.find().sort({ createdAt: -1 }).lean();

    // Attach event counts per organization
    const counts = await Event.aggregate([
      { $group: { _id: '$organizationId', eventCount: { $sum: 1 }, totalReg: { $sum: '$totalRegistered' } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c]));

    const enriched = orgs.map((org) => ({
      ...org,
      eventCount: countMap.get(org._id.toString())?.eventCount || 0,
      totalRegistrations: countMap.get(org._id.toString())?.totalReg || 0,
    }));

    res.json({ success: true, organizations: enriched });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/organizations/:id/toggle
export const toggleOrganizationStatus = async (req, res, next) => {
  try {
    const org = await Organization.findById(req.params.id);
    if (!org) {
      return res.status(404).json({ success: false, message: 'Organization not found.' });
    }

    org.isActive = !org.isActive;
    await org.save();

    res.json({
      success: true,
      message: `Organization ${org.isActive ? 'activated' : 'deactivated'}.`,
      organization: org,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/events
export const getAllEvents = async (_req, res, next) => {
  try {
    const events = await Event.find()
      .populate('organizationId', 'name email isActive')
      .select('title slug category date status totalRegistered maxCapacity organizationId takenDownReason createdAt')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, events });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/events/:id/takedown
export const toggleEventTakedown = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.status === 'taken_down') {
      event.status = 'draft';
      event.takenDownReason = '';
    } else {
      event.status = 'taken_down';
      event.takenDownReason = req.body.reason || 'Policy violation';
    }

    await event.save();

    res.json({
      success: true,
      message: event.status === 'taken_down' ? 'Event taken down.' : 'Event restored to draft.',
      event,
    });
  } catch (error) {
    next(error);
  }
};