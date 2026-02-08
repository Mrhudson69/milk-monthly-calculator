const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const serviceAccountPath = path.join(__dirname, '..', 'serviceAccountKey.json');

if (fs.existsSync(serviceAccountPath)) {
  // Local development: read from file
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} else if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  // Production (Render/Railway): read from environment variable
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} else {
  console.error('============================================================');
  console.error('ERROR: Firebase credentials not found!');
  console.error('');
  console.error('Option A (local): Save serviceAccountKey.json in project root');
  console.error('Option B (deploy): Set FIREBASE_SERVICE_ACCOUNT env variable');
  console.error('   with the full JSON content of the service account key');
  console.error('============================================================');
  process.exit(1);
}

module.exports = admin;
