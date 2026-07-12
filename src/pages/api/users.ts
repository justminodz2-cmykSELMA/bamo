import type { NextApiRequest, NextApiResponse } from 'next';
import * as admin from 'firebase-admin';

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  try {
    // You need to set FIREBASE_SERVICE_ACCOUNT_KEY in Vercel environment variables
    // It should be the JSON string of your Firebase service account key.
    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
    } else {
      console.warn("FIREBASE_SERVICE_ACCOUNT_KEY is not set.");
      // Optional: Initialize without credentials for local testing, though it won't work for real calls.
    }
  } catch (error) {
    console.error('Firebase admin initialization error', error);
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!admin.apps.length) {
    return res.status(500).json({ error: 'Firebase Admin not configured. Please add FIREBASE_SERVICE_ACCOUNT_KEY env var.' });
  }

  if (req.method === 'GET') {
    // Fetch all users
    try {
      const listUsersResult = await admin.auth().listUsers(1000);
      const users = listUsersResult.users.map(user => ({
        uid: user.uid,
        email: user.email,
        disabled: user.disabled,
        role: user.customClaims?.admin ? 'admin' : 'user'
      }));
      return res.status(200).json({ users });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    // Handle Ban, Kick, Make Admin
    const { uid, action } = req.body;
    if (!uid || !action) return res.status(400).json({ error: 'Missing uid or action' });

    try {
      if (action === 'ban') {
        await admin.auth().updateUser(uid, { disabled: true });
        return res.status(200).json({ success: true, message: `User ${uid} banned` });
      } 
      
      if (action === 'unban') {
        await admin.auth().updateUser(uid, { disabled: false });
        return res.status(200).json({ success: true, message: `User ${uid} unbanned` });
      }

      if (action === 'kick') {
        // Kick usually means revoking refresh tokens to force re-login
        await admin.auth().revokeRefreshTokens(uid);
        return res.status(200).json({ success: true, message: `User ${uid} kicked (sessions revoked)` });
      }

      if (action === 'makeAdmin') {
        await admin.auth().setCustomUserClaims(uid, { admin: true });
        return res.status(200).json({ success: true, message: `User ${uid} is now admin` });
      }

      return res.status(400).json({ error: 'Invalid action' });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).end(`Method ${req.method} Not Allowed`);
}
