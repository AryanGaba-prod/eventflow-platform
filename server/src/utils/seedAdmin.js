import Admin from '../models/Admin.js';

export const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL || 'admin@eventflow.app';
  const password = process.env.ADMIN_PASSWORD || 'Admin@123456';

  const exists = await Admin.findOne({ email });
  if (!exists) {
    await Admin.create({
      name: 'Platform Admin',
      email,
      password,
    });
    console.log(`Seeded default admin account: ${email}`);
  }
};