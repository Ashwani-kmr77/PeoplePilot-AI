const app = require('./app');
const connectDatabase = require('./config/database');
const { port } = require('./config/env');
const { seedDatabase } = require('../scripts/seed');
async function start() {
  try {
    await connectDatabase();
    await seedDatabase();
    app.listen(port, '0.0.0.0', () => console.log(`PeoplePilot API listening on ${port}`));
  } catch (error) { console.error('Startup failed:', error.message); process.exit(1); }
}
start();
