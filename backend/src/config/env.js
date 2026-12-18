const path = require('path');
const dotenv = require('dotenv');
// Local runs load the monorepo root .env; Docker injects env vars through env_file.
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
module.exports = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET || 'local-development-secret-change-before-deployment',
  aiServiceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
  aiServiceToken: process.env.AI_SERVICE_TOKEN || 'local-ai-service-token-change-before-deployment',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  nodeEnv: process.env.NODE_ENV || 'development'
};
