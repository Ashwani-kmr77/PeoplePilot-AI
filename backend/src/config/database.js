const mongoose = require('mongoose');
const { mongoUri } = require('./env');
async function connectDatabase() {
  if (!mongoUri) throw new Error('MONGO_URI is missing. Add it to the root .env file.');
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 12000 });
  console.log('Connected to MongoDB');
}
module.exports = connectDatabase;
