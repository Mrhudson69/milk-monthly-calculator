const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const serviceAccountPath = path.join(__dirname, '..', 'serviceAccountKey.json');

if (fs.existsSync(serviceAccountPath)) {
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} else {
  console.error('============================================================');
  console.error('ERROR: serviceAccountKey.json NOT FOUND!');
  console.error('Firebase Auth WILL NOT WORK without it.');
  console.error('');
  console.error('Steps to fix:');
  console.error('1. Go to https://console.firebase.google.com');
  console.error('2. Select your project (milk-app-cd4c3)');
  console.error('3. Project Settings > Service Accounts');
  console.error('4. Click "Generate new private key"');
  console.error('5. Save the file as: serviceAccountKey.json');
  console.error('   in folder: ' + path.join(__dirname, '..'));
  console.error('6. Restart the server');
  console.error('============================================================');
  process.exit(1);
}

module.exports = admin;
