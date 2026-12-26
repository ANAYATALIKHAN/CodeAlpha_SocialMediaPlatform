require('dotenv').config({ quiet: true });

const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  origins: (process.env.CLIENT_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean),
};

env.assertRequired = () => {
  const missing = ['MONGODB_URI', 'JWT_SECRET'].filter(k => !process.env[k]);
  if (process.env.NODE_ENV === 'production') missing.push(...['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].filter(k => !process.env[k]));
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
};

module.exports = env;
