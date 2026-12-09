import Organization from '../models/Organization.js';
import Admin from '../models/Admin.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/jwt.js';
import { orgRegisterSchema, loginSchema } from '../validators/authValidator.js';
import { uploadToCloudinary } from '../config/cloudinary.js';
export const registerOrg = async (req, res, next) => {
  try {
    const data = orgRegisterSchema.parse(req.body);

    const existing = await Organization.findOne({ email: data.email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An organization with this email already exists.',
      });
    }

    let logoUrl = '';
    if (req.file) {
      const uploaded = await uploadToCloudinary(req.file.buffer, {
        folder: 'eventflow/org-logos',
        resourceType: 'image',
      });
      logoUrl = uploaded.secure_url;
    }

    const org = await Organization.create({
      ...data,
      logoUrl,
    });

    const token = signToken({ id: org._id, role: 'organization' });
    setAuthCookie(res, 'org_token', token);

    res.status(201).json({
      success: true,
      token,
      organization: {
        id: org._id,
        name: org.name,
        email: org.email,
        phone: org.phone,
        logoUrl: org.logoUrl,
        description: org.description,
        isActive: org.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const loginOrg = async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const org = await Organization.findOne({ email: email.toLowerCase() }).select('+password');
    if (!org || !(await org.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!org.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This organization account has been deactivated by the administrator.',
      });
    }

    const token = signToken({ id: org._id, role: 'organization' });
    setAuthCookie(res, 'org_token', token);

    res.json({
      success: true,
      token,
      organization: {
        id: org._id,
        name: org.name,
        email: org.email,
        phone: org.phone,
        logoUrl: org.logoUrl,
        description: org.description,
        isActive: org.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logoutOrg = (_req, res) => {
  clearAuthCookie(res, 'org_token');
  res.json({ success: true, message: 'Logged out successfully.' });
};

export const getOrgMe = (req, res) => {
  const org = req.org;
  res.json({
    success: true,
    organization: {
      id: org._id,
      name: org.name,
      email: org.email,
      phone: org.phone,
      logoUrl: org.logoUrl,
      description: org.description,
      isActive: org.isActive,
    },
  });
};

// --- Platform Admin Auth ---
export const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+password');
    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin credentials.',
      });
    }

    const token = signToken({ id: admin._id, role: 'admin' });
    setAuthCookie(res, 'admin_token', token);

    res.json({
      success: true,
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logoutAdmin = (_req, res) => {
  clearAuthCookie(res, 'admin_token');
  res.json({ success: true, message: 'Admin logged out.' });
};

export const getAdminMe = (req, res) => {
  res.json({
    success: true,
    admin: {
      id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
    },
  });
};