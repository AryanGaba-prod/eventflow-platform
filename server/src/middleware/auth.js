import jwt from 'jsonwebtoken';
import Organization from '../models/Organization.js';
import Admin from '../models/Admin.js';

const extractToken = (req, cookieName) => {
  if (req.cookies && req.cookies[cookieName]) {
    return req.cookies[cookieName];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  return null;
};

export const protectOrg = async (req, res, next) => {
  try {
    const token = extractToken(req, 'org_token');
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized. Please log in.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'organization') {
      return res.status(403).json({ success: false, message: 'Invalid organization session.' });
    }

    const org = await Organization.findById(decoded.id);
    if (!org) {
      return res.status(401).json({ success: false, message: 'Organization account not found.' });
    }
    if (!org.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your organization account has been deactivated by the platform administrator.',
      });
    }

    req.org = org;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Session expired or invalid token.' });
  }
};

export const protectAdmin = async (req, res, next) => {
  try {
    const token = extractToken(req, 'admin_token');
    if (!token) {
      return res.status(401).json({ success: false, message: 'Admin authorization required.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin privileges required.' });
    }

    const admin = await Admin.findById(decoded.id);
    if (!admin) {
      return res.status(401).json({ success: false, message: 'Admin account not found.' });
    }

    req.admin = admin;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired admin session.' });
  }
};