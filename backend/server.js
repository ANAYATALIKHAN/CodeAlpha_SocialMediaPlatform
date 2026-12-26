const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

(async () => {
  try {
    env.assertRequired();
    await connectDB(env.mongoUri);
    app.listen(env.port, () => console.log(`ConnectHub running on http://localhost:${env.port}`));
  } catch (err) {
    console.error('Startup failed:', err.message);
    process.exit(1);
  }
})();
