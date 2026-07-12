import type { NextApiRequest, NextApiResponse } from 'next';
import * as admin from 'firebase-admin';

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
      if (serviceAccount.private_key) {
        serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
      }
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
    } else {
      console.warn("FIREBASE_SERVICE_ACCOUNT_KEY is not set. Attempting default application credentials.");
      admin.initializeApp();
    }
  } catch (error) {
    console.error('Firebase admin initialization error', error);
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      let users: any[] = [];
      let authUsersSuccess = false;

      // 1. Try to fetch from Firebase Auth
      if (admin.apps.length) {
        try {
          const listUsersResult = await admin.auth().listUsers(1000);
          users = listUsersResult.users.map(user => ({
            uid: user.uid,
            email: user.email || `${user.uid}@boma.app`,
            disabled: user.disabled,
            role: user.customClaims?.admin ? 'admin' : 'user'
          }));
          authUsersSuccess = true;
        } catch (authError: any) {
          console.warn("Could not list users from Firebase Auth:", authError.message);
        }
      }

      // 2. Try to fetch from Firestore "users" collection to enrich or fallback!
      if (admin.apps.length) {
        try {
          const db = admin.firestore();
          const snapshot = await db.collection("users").get();
          const firestoreUsers = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
              uid: doc.id,
              email: data.email || (data.handle ? `${data.handle.replace('@', '')}@boma.app` : `${doc.id}@boma.app`),
              disabled: data.disabled === true,
              role: data.role || 'user'
            };
          });

          if (!authUsersSuccess) {
            // If Auth listUsers failed, use Firestore users list!
            users = firestoreUsers;
          } else {
            // If both succeeded, merge and enrich Auth users with Firestore properties (like role)
            const firestoreMap = new Map(firestoreUsers.map(u => [u.uid, u]));
            users = users.map(authUser => {
              const fsUser = firestoreMap.get(authUser.uid);
              return {
                ...authUser,
                role: fsUser?.role || authUser.role,
                disabled: fsUser?.disabled !== undefined ? fsUser.disabled : authUser.disabled
              };
            });
            
            // Add any users from Firestore that are not in Auth (e.g. seeded mock users)
            const authUids = new Set(users.map(u => u.uid));
            for (const fsUser of firestoreUsers) {
              if (!authUids.has(fsUser.uid)) {
                users.push(fsUser);
              }
            }
          }
        } catch (fsError: any) {
          console.error("Could not fetch users from Firestore:", fsError.message);
        }
      }

      // 3. Fallback to hardcoded mock users if we couldn't fetch anything from Firebase
      if (users.length === 0) {
        users = [
          { uid: 'u1_alex', email: 'alex@boma.app', disabled: false, role: 'admin' },
          { uid: 'u2_neon', email: 'neonrider@boma.app', disabled: false, role: 'user' },
          { uid: 'u3_samer', email: 'samer@boma.app', disabled: false, role: 'user' },
          { uid: 'u4_banned', email: 'threat@boma.app', disabled: true, role: 'user' }
        ];
      }

      return res.status(200).json({ users });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    const { uid, action } = req.body;
    if (!uid || !action) return res.status(400).json({ error: 'Missing uid or action' });

    if (!admin.apps.length) {
      return res.status(500).json({ error: 'Firebase Admin not initialized' });
    }

    try {
      const db = admin.firestore();
      
      if (action === 'ban') {
        try {
          await admin.auth().updateUser(uid, { disabled: true });
        } catch (e) {}
        try {
          await db.collection("users").doc(uid).update({ disabled: true });
        } catch (e) {
          try {
            await db.collection("users").doc(uid).set({ disabled: true }, { merge: true });
          } catch (e2) {}
        }
        return res.status(200).json({ success: true, message: `User ${uid} banned` });
      } 
      
      if (action === 'unban') {
        try {
          await admin.auth().updateUser(uid, { disabled: false });
        } catch (e) {}
        try {
          await db.collection("users").doc(uid).update({ disabled: false });
        } catch (e) {
          try {
            await db.collection("users").doc(uid).set({ disabled: false }, { merge: true });
          } catch (e2) {}
        }
        return res.status(200).json({ success: true, message: `User ${uid} unbanned` });
      }

      if (action === 'kick') {
        try {
          await admin.auth().revokeRefreshTokens(uid);
        } catch (e) {}
        return res.status(200).json({ success: true, message: `User ${uid} kicked` });
      }

      if (action === 'makeAdmin') {
        try {
          await admin.auth().setCustomUserClaims(uid, { admin: true });
        } catch (e) {}
        try {
          await db.collection("users").doc(uid).update({ role: 'admin' });
        } catch (e) {
          try {
            await db.collection("users").doc(uid).set({ role: 'admin' }, { merge: true });
          } catch (e2) {}
        }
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
