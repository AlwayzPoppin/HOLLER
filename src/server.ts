import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import {join} from 'node:path';
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import type {Favor, User, Database} from './shared/models';
import * as admin from 'firebase-admin';

// --- Typed Interfaces ---
interface AuthenticatedRequest extends express.Request {
  uid?: string;
}

interface FeedbackEntry {
  id: string;
  type: string;
  message: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  createdAt: string;
}

interface StripeWebhookEvent {
  type: string;
  data?: { object?: { metadata?: { favorId?: string } } };
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

// Initialize Firebase Admin (uses default credentials or env)
if (!admin.apps.length) {
  admin.initializeApp();
}


// --- Centralized Environment Config ---
const config = {
  stripeSecretKey: process.env['STRIPE_SECRET_KEY'] || '',
  stripeWebhookSecret: process.env['STRIPE_WEBHOOK_SECRET'] || '',
  geminiApiKey: process.env['GEMINI_API_KEY'] || '',
  isProduction: process.env['NODE_ENV'] === 'production',
  port: process.env['PORT'] || 4000,
};

const browserDistFolder = join(import.meta.dirname, '../browser');
const DB_PATH = join(import.meta.dirname, '../../data/db.json');

const app = express();
app.use(express.json({ limit: '50mb' }));

// --- Rate Limiting Middleware ---
const rateLimitStore: Record<string, { count: number; resetAt: number }> = {};
function rateLimit(maxRequests: number, windowMs: number): express.RequestHandler {
  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    if (!rateLimitStore[key] || now > rateLimitStore[key].resetAt) {
      rateLimitStore[key] = { count: 0, resetAt: now + windowMs };
    }
    rateLimitStore[key].count++;
    if (rateLimitStore[key].count > maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
      return;
    }
    next();
  };
}
// Clean up stale rate limit entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const key in rateLimitStore) {
    if (rateLimitStore[key].resetAt < now) delete rateLimitStore[key];
  }
}, 5 * 60 * 1000);

// Apply general rate limit (60 req/min) to all API routes
app.use('/api/', rateLimit(60, 60 * 1000));
// Stricter rate limit for sensitive endpoints
app.use('/api/auth/', rateLimit(10, 60 * 1000));
app.use('/api/payments/', rateLimit(5, 60 * 1000));

// --- Map Tile Proxy (bypasses browser 503 block on external tile requests) ---
app.get('/api/tiles/:z/:x/:y', async (req, res) => {
  const { z, x, y } = req.params;
  const subdomains = ['a', 'b', 'c', 'd'];
  const s = subdomains[Math.floor(Math.random() * subdomains.length)];
  const tileUrl = `https://${s}.basemaps.cartocdn.com/rastertiles/voyager/${z}/${x}/${y}@2x.png`;
  try {
    const response = await fetch(tileUrl);
    if (!response.ok) { res.status(response.status).end(); return; }
    res.set('Content-Type', 'image/png');
    res.set('Cache-Control', 'public, max-age=86400'); // Cache tiles for 24h
    const buffer = Buffer.from(await response.arrayBuffer());
    res.send(buffer);
  } catch {
    res.status(502).end();
  }
});

const angularApp = new AngularNodeAppEngine();

// --- Firebase Token Verification Middleware ---
// In dev mode, extracts UID from request body as fallback (no service account needed)
const verifyToken: express.RequestHandler = async (req, res, next) => {
  if (!config.isProduction) {
    // Dev mode: trust the UID from the request body
    (req as AuthenticatedRequest).uid = req.body?.userId || req.body?.askerId || req.body?.uid || 'dev-user';
    next();
    return;
  }
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header.' });
    return;
  }
  try {
    const token = authHeader.split('Bearer ')[1];
    const decoded = await admin.auth().verifyIdToken(token);
    (req as AuthenticatedRequest).uid = decoded.uid;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

// --- Claim Lock (prevents double-claiming race condition) ---
const claimLocks = new Set<string>();

// --- Server-side State Machine ---
const VALID_TRANSITIONS: Record<string, string[]> = {
  'Open': ['Claimed', 'Cancelled'],
  'Scheduled': ['Open', 'Cancelled'],
  'Requested': ['Confirmed', 'Cancelled'],
  'Confirmed': ['Check-in', 'Cancelled'],
  'Claimed': ['Check-in', 'Open'],
  'Check-in': ['Completed', 'Open'],
  'Completed': ['Paid'],
};

function getAllowedTransitions(status: string): string[] {
  return VALID_TRANSITIONS[status] ?? [];
}

function isValidTransition(from: string, to: string): boolean {
  return getAllowedTransitions(from).includes(to);
}

function withTransitions(favor: Favor): Favor & { allowedTransitions: string[] } {
  return { ...favor, allowedTransitions: getAllowedTransitions(favor.status) };
}

// --- Data Persistence ---
function loadDb(): Database {
  if (existsSync(DB_PATH)) {
    try {
      const raw = readFileSync(DB_PATH, 'utf-8');
      return JSON.parse(raw) as Database;
    } catch {
      console.warn('Failed to parse db.json, using seed data.');
    }
  }
  return getSeedData();
}

function saveDb(db: Database) {
  const dir = join(import.meta.dirname, '../../data');
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

function getSeedData(): Database {
  return {
    users: [
      { id: 'u1', name: 'Alice (Asker)', neighborhood: 'Haymount', favorites: ['u2'], rating: 4.8, emailVerified: true, phoneNumber: '910-555-0123', hasCompletedOnboarding: true, isAdmin: true },
      { id: 'u2', name: 'Bob (Doer)', neighborhood: 'Terry Sanford', favorites: [], rating: 4.9, emailVerified: true, phoneNumber: '910-555-0124', isFounderVerified: true, hasCompletedOnboarding: true },
      { id: 'u3', name: 'Charlie (Doer)', neighborhood: 'Westover', favorites: [], rating: 4.5, emailVerified: false, hasCompletedOnboarding: true },
    ],
    favors: [
      {
        id: 'f1',
        askerId: 'u1',
        title: 'Mow Front & Back Yard',
        description: 'About 1/4 acre with a few trees to mow around. Please bring your own mower and bags. Gate code is 4521.',
        category: 'Lawn Care',
        pay: 40,
        location: 'Haymount',
        status: 'Open',
        notifyFavoritesFirst: true,
        createdAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
        statusUpdates: [{ timestamp: new Date().toISOString(), status: 'Created', note: 'Task posted.' }]
      },
      {
        id: 'f2',
        askerId: 'u1',
        title: 'Hang Shelves & Mount TV',
        description: '3 floating shelves in the living room and mount a 55" TV. I have the brackets and a stud finder. Should take about an hour.',
        category: 'Handyman',
        pay: 50,
        location: 'Westover',
        status: 'Open',
        notifyFavoritesFirst: false,
        createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        statusUpdates: [{ timestamp: new Date().toISOString(), status: 'Created', note: 'Task posted.' }]
      },
      {
        id: 'f3',
        askerId: 'u2',
        title: 'Help Move Couch & Dresser',
        description: 'Moving from a 2nd floor apartment to a house about 10 min away. Just need help with the heavy furniture — couch, dresser, and a bookshelf. I have the truck.',
        category: 'Moving Help',
        pay: 60,
        location: 'Terry Sanford',
        status: 'Open',
        notifyFavoritesFirst: true,
        createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        statusUpdates: [{ timestamp: new Date().toISOString(), status: 'Created', note: 'Task posted.' }]
      },
      {
        id: 'f4',
        askerId: 'u3',
        title: 'Walk My Dog (Afternoon)',
        description: 'Golden retriever, very friendly. 30-min walk around the neighborhood. Leash and bags are by the front door. I\'ll leave it unlocked.',
        category: 'Pet Care',
        pay: 15,
        location: 'Haymount',
        status: 'Open',
        notifyFavoritesFirst: false,
        createdAt: new Date().toISOString(),
        statusUpdates: [{ timestamp: new Date().toISOString(), status: 'Created', note: 'Task posted.' }]
      },
      {
        id: 'f5',
        askerId: 'u1',
        title: 'Ride to Fort Liberty Gate',
        description: 'Need a ride from Haymount to the Fort Liberty main gate by 0700. Can be picked up at 0630. Will pay extra for early morning.',
        category: 'Rides',
        pay: 20,
        location: 'Haymount',
        status: 'Open',
        notifyFavoritesFirst: true,
        createdAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
        statusUpdates: [{ timestamp: new Date().toISOString(), status: 'Created', note: 'Favor posted.' }]
      }
    ]
  };
}

// Initialize DB
let db = loadDb() as any;
let { users, favors } = db;
if (!db.verification_requests) db.verification_requests = [];
let verification_requests = db.verification_requests;

if (!existsSync(DB_PATH)) {
  saveDb(db);
}

// --- Admin Verification Backend ---
app.get('/api/admin/verifications', verifyToken, (req, res) => {
  const adminUser = users.find(u => u.id === (req as AuthenticatedRequest).uid);
  if (!adminUser || !(adminUser as any).isAdmin) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  res.json(verification_requests);
});

app.post('/api/admin/verifications/:id/approve', verifyToken, (req, res) => {
  const adminUser = users.find(u => u.id === (req as AuthenticatedRequest).uid);
  if (!adminUser || !(adminUser as any).isAdmin) { res.status(403).json({ error: 'Forbidden' }); return; }

  const reqId = req.params.id;
  const idx = verification_requests.findIndex((r: any) => r.id === reqId);
  if (idx === -1) { res.status(404).json({ error: 'Request not found' }); return; }

  const vreq = verification_requests[idx];
  vreq.status = 'approved';

  const user = users.find(u => u.id === vreq.userId);
  if (user) {
    if (!user.verificationBadges) user.verificationBadges = [];
    user.verificationBadges.push({ type: vreq.badgeType, status: 'verified', verifiedAt: new Date().toISOString() });
  }

  saveDb({ users, favors, verification_requests });
  res.json({ success: true, request: vreq });
});

app.post('/api/admin/verifications/:id/deny', verifyToken, (req, res) => {
  const adminUser = users.find(u => u.id === (req as AuthenticatedRequest).uid);
  if (!adminUser || !(adminUser as any).isAdmin) { res.status(403).json({ error: 'Forbidden' }); return; }

  const reqId = req.params.id;
  const idx = verification_requests.findIndex((r: any) => r.id === reqId);
  if (idx === -1) { res.status(404).json({ error: 'Request not found' }); return; }

  verification_requests[idx].status = 'denied';
  saveDb({ users, favors, verification_requests });
  res.json({ success: true, request: verification_requests[idx] });
});

// --- API Routes ---

// Identity Bridge: sync Firebase UID with local db.json user
app.post('/api/auth/sync', (req, res) => {
  const { uid, displayName, email, neighborhood } = req.body;
  if (!uid) { res.status(400).json({ error: 'Missing uid' }); return; }

  let user = users.find(u => u.id === uid);
  if (!user) {
    // Create new local user entry mapped to Firebase UID
    user = {
      id: uid,
      name: displayName || email || 'Favor User',
      neighborhood: neighborhood || 'Haymount',
      favorites: [],
      rating: 5.0,
      isProfessional: req.body.isProfessional || false,
      emailVerified: req.body.emailVerified || false,
      phoneNumber: req.body.phoneNumber || '',
      isFounderVerified: false,
      profession: req.body.profession || '',
      bio: req.body.bio || '',
      baseRate: req.body.baseRate || 0,
      hasCompletedOnboarding: false,
    };
    users.push(user);
    db.users = users;
    saveDb(db);
  } else if (req.body.isProfessional !== undefined) {
    // Allow updating professional status
    user.isProfessional = req.body.isProfessional;
    if (req.body.profession) user.profession = req.body.profession;
    if (req.body.bio) user.bio = req.body.bio;
    if (req.body.baseRate) user.baseRate = req.body.baseRate;
    if (req.body.certificationUrl) user.certificationUrl = req.body.certificationUrl;
    saveDb(db);
  }
  console.log('[Server/Sync] user:', user.id, 'hasCompletedOnboarding:', user.hasCompletedOnboarding);
  res.json(user);
});

// Get a user's profile
app.get('/api/users/:id', (req, res) => {
  const user = users.find(u => u.id === req.params['id']);
  if (!user) { res.status(404).json({ error: 'User not found.' }); return; }
  res.json(user);
});

// Update a user's profile
app.patch('/api/users/:id', verifyToken, (req, res) => {
  const user = users.find(u => u.id === req.params['id']);
  if (!user) { res.status(404).json({ error: 'User not found.' }); return; }

  const { name, neighborhood, bio, phoneNumber, isProfessional, profession, baseRate, certificationUrl, hasCompletedOnboarding } = req.body;
  if (name !== undefined) user.name = name;
  if (neighborhood !== undefined) user.neighborhood = neighborhood;
  if (bio !== undefined) user.bio = bio;
  if (phoneNumber !== undefined) user.phoneNumber = phoneNumber;
  if (isProfessional !== undefined) user.isProfessional = isProfessional;
  if (profession !== undefined) user.profession = profession;
  if (baseRate !== undefined) user.baseRate = baseRate;
  if (certificationUrl !== undefined) user.certificationUrl = certificationUrl;
  if (hasCompletedOnboarding !== undefined) user.hasCompletedOnboarding = hasCompletedOnboarding;

  saveDb(db);
  res.json(user);
});

// FCM Token Persistence: store push notification token for a user
const fcmTokens: Record<string, string[]> = {}; // userId -> tokens
app.post('/api/users/:id/fcm-token', verifyToken, (req, res) => {
  const userId = req.params['id'] as string;
  const { token } = req.body;
  if (!token) { res.status(400).json({ error: 'Missing token' }); return; }

  if (!fcmTokens[userId]) fcmTokens[userId] = [];
  if (!fcmTokens[userId].includes(token)) {
    fcmTokens[userId].push(token);
  }
  res.json({ success: true, tokenCount: fcmTokens[userId].length });
});

// --- Push Notification Helper ---
async function sendPushNotification(
  targetUserId: string,
  title: string,
  body: string,
  data?: Record<string, string>
) {
  const tokens = fcmTokens[targetUserId];
  if (!tokens || tokens.length === 0) {
    console.log(`[Push] No FCM tokens for user ${targetUserId}, skipping.`);
    return;
  }
  try {
    const messaging = admin.messaging();
    const staleTokens: string[] = [];
    for (const token of tokens) {
      try {
        await messaging.send({
          token,
          notification: { title, body },
          data: data || {},
          webpush: {
            notification: {
              icon: '/icons/holler-logo.jpg',
              badge: '/icons/holler-logo.jpg',
              tag: data?.['favorId'] || 'holler',
            },
            fcmOptions: {
              link: data?.['url'] || '/',
            },
          },
        });
        console.log(`[Push] Sent to ${targetUserId}: "${title}"`);
      } catch (err: any) {
        // Token is invalid or expired — mark for cleanup
        if (err?.code === 'messaging/invalid-registration-token' ||
            err?.code === 'messaging/registration-token-not-registered') {
          staleTokens.push(token);
        } else {
          console.warn(`[Push] Failed to send to ${targetUserId}:`, err?.message || err);
        }
      }
    }
    // Clean up stale tokens
    if (staleTokens.length > 0) {
      fcmTokens[targetUserId] = tokens.filter(t => !staleTokens.includes(t));
      console.log(`[Push] Cleaned ${staleTokens.length} stale token(s) for ${targetUserId}.`);
    }
  } catch (err) {
    console.warn('[Push] FCM not available:', err);
  }
}



// Rate a completed favor (doer rates asker or asker rates doer)
app.post('/api/favors/:favorId/rate', verifyToken, (req, res) => {
  const { favorId } = req.params;
  const { userId, score, review } = req.body;

  if (!userId || !score || score < 1 || score > 5) {
    res.status(400).json({ error: 'userId and score (1-5) are required.' });
    return;
  }

  const favor = favors.find(f => f.id === favorId);
  if (!favor) { res.status(404).json({ error: 'Favor not found.' }); return; }

  if (favor.status !== 'Completed' && favor.status !== 'Paid') {
    res.status(400).json({ error: 'Can only rate completed or paid favors.' });
    return;
  }

  // Determine who is being rated
  const isAsker = favor.askerId === userId;
  const targetUserId = isAsker ? favor.doerId : favor.askerId;
  const targetUser = users.find(u => u.id === targetUserId);

  if (!targetUser) { res.status(404).json({ error: 'Target user not found.' }); return; }

  // Store the rating on the favor
  if (isAsker) {
    favor.doerRating = score;
    (favor as any).doerReview = review || '';
  } else {
    favor.askerRating = score;
    (favor as any).askerReview = review || '';
  }

  // Update user's rolling average rating
  const userFavors = favors.filter(f =>
    (f.doerId === targetUserId && f.doerRating) ||
    (f.askerId === targetUserId && f.askerRating)
  );
  const ratings = userFavors.map(f =>
    f.doerId === targetUserId ? f.doerRating! : f.askerRating!
  ).filter(r => r > 0);
  if (ratings.length > 0) {
    targetUser.rating = +(ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1);
  }

  saveDb(db);
  res.json({ success: true, newRating: targetUser.rating });
});

// Image upload for tasks (base64)
app.post('/api/favors/:favorId/image', verifyToken, (req, res) => {
  const { favorId } = req.params;
  const { image } = req.body; // base64 data URI

  const favor = favors.find(f => f.id === favorId);
  if (!favor) { res.status(404).json({ error: 'Favor not found.' }); return; }

  (favor as any).imageUrl = image;
  saveDb(db);
  res.json({ success: true });
});

// --- Firebase Storage Image Upload ---
app.post('/api/upload', verifyToken, async (req, res) => {
  const { image, path: storagePath } = req.body;
  if (!image || !storagePath) {
    res.status(400).json({ error: 'Missing image data or storage path.' });
    return;
  }

  try {
    const bucket = admin.storage().bucket('favor-fayetteville.firebasestorage.app');
    
    // Extract base64 data from data URI
    const matches = image.match(/^data:(.+);base64,(.+)$/);
    if (!matches) {
      res.status(400).json({ error: 'Invalid image format. Expected base64 data URI.' });
      return;
    }
    const contentType = matches[1];
    const buffer = Buffer.from(matches[2], 'base64');
    const ext = contentType.split('/')[1] || 'jpg';
    const fileName = `${storagePath}/${Date.now()}.${ext}`;
    
    const file = bucket.file(fileName);
    await file.save(buffer, {
      metadata: { contentType },
      public: true,
    });
    
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;
    console.log(`[Upload] Saved ${fileName} (${(buffer.length / 1024).toFixed(1)}KB)`);
    res.json({ url: publicUrl, path: fileName });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upload failed.';
    console.error('[Upload] Error:', msg);
    res.status(500).json({ error: msg });
  }
});

// List all verified professionals
app.get('/api/pros', (_req, res) => {
  const pros = users
    .filter(u => u.isProfessional)
    .map(u => ({
      id: u.id,
      name: u.name,
      profession: u.profession,
      bio: u.bio,
      neighborhood: u.neighborhood,
      rating: u.rating,
      baseRate: u.baseRate,
      certificationUrl: u.certificationUrl,
      completedJobs: favors.filter(f => f.doerId === u.id && f.status === 'Paid').length,
      emailVerified: u.emailVerified || false,
      phoneNumber: u.phoneNumber || '',
      isFounderVerified: u.isFounderVerified || false,
      trustTags: u.trustTags || {},
    }));
  res.json(pros);
});

// Get a single professional's profile
app.get('/api/pro/:id', (req, res) => {
  const user = users.find(u => u.id === req.params['id']);
  if (!user || !user.isProfessional) {
    res.status(404).json({ error: 'Professional not found.' });
    return;
  }
  res.json({
    id: user.id,
    name: user.name,
    profession: user.profession,
    bio: user.bio,
    neighborhood: user.neighborhood,
    rating: user.rating,
    baseRate: user.baseRate,
    certificationUrl: user.certificationUrl,
    completedJobs: favors.filter(f => f.doerId === user.id && f.status === 'Paid').length,
    emailVerified: user.emailVerified || false,
    phoneNumber: user.phoneNumber || '',
    isFounderVerified: user.isFounderVerified || false,
    trustTags: user.trustTags || {},
  });
});

// --- Stripe Connect (Helper Payouts) ---
app.post('/api/payments/connect-onboarding', verifyToken, async (req, res) => {
  const { userId } = req.body;
  if (!userId) { res.status(400).json({ error: 'Missing userId' }); return; }
  const user = users.find(u => u.id === userId);
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }

  try {
    const Stripe = require('stripe');
    const stripe = new Stripe(config.stripeSecretKey);

    // Create or retrieve Stripe Connect account ID
    let accountId = (user as any).stripeAccountId;
    if (!accountId) {
      const account = await stripe.accounts.create({
        type: 'express',
        country: 'US',
        email: (user as any).email || 'helper@example.com',
        capabilities: {
          transfers: { requested: true },
        },
        business_type: 'individual',
      });
      accountId = account.id;
      (user as any).stripeAccountId = accountId;
      saveDb(db);
    }

    const appUrl = config.isProduction ? 'https://holler.app' : 'http://localhost:4200';
    // Create onboarding link
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${appUrl}/settings?connect=refresh`,
      return_url: `${appUrl}/settings?connect=success`,
      type: 'account_onboarding',
    });

    res.json({ url: accountLink.url });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Error creating Connect account' });
  }
});

app.post('/api/payments/payout', verifyToken, async (req, res) => {
  const { userId, amount } = req.body;
  if (!userId || !amount) { res.status(400).json({ error: 'Missing userId or amount' }); return; }
  const user = users.find(u => u.id === userId);
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }

  const accountId = (user as any).stripeAccountId;
  if (!accountId) { res.status(400).json({ error: 'User not connected to Stripe' }); return; }

  const paidFavors = favors.filter(f => f.doerId === userId && f.status === 'Paid' && !(f as any).payoutId);
  const totalOwed = paidFavors.reduce((sum, f) => sum + (f.pay || 0), 0);
  
  if (totalOwed === 0 || amount > totalOwed + 0.01) {
    res.status(400).json({ error: 'Invalid payout amount or no funds available' });
    return;
  }

  try {
    const Stripe = require('stripe');
    const stripe = new Stripe(config.stripeSecretKey);

    // Transfer funds to their Connect account
    const transfer = await stripe.transfers.create({
      amount: Math.round(totalOwed * 100), // convert to cents
      currency: 'usd',
      destination: accountId,
      description: `Holler Payout for ${paidFavors.length} task(s)`,
    });

    // Mark favors as paid out
    for (const f of paidFavors) {
      (f as any).payoutId = transfer.id;
    }
    saveDb(db);

    res.json({ success: true, payoutId: transfer.id });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Error processing payout' });
  }
});

// Stripe Webhook: server-side payment confirmation
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), (req, res) => {
  if (!config.stripeSecretKey) { res.status(500).json({ error: 'Stripe not configured.' }); return; }

  // In production, always require webhook signature verification
  if (config.isProduction && !config.stripeWebhookSecret) {
    console.error('[Stripe Webhook] STRIPE_WEBHOOK_SECRET is required in production.');
    res.status(500).json({ error: 'Webhook secret not configured.' });
    return;
  }

  let event: StripeWebhookEvent;
  try {
    if (config.stripeWebhookSecret) {
      // Verify signature when webhook secret is configured
      const sig = req.headers['stripe-signature'] as string;
      const Stripe = require('stripe');
      const stripe = new Stripe(config.stripeSecretKey);
      event = stripe.webhooks.constructEvent(req.body, sig, config.stripeWebhookSecret);
    } else {
      // Dev mode only: trust the payload directly
      console.warn('[Stripe Webhook] Running without signature verification (dev mode).');
      event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error(`[Stripe Webhook] Signature verification failed: ${msg}`);
    res.status(400).json({ error: `Webhook signature verification failed: ${msg}` });
    return;
  }

  console.log(`[Stripe Webhook] Received event: ${event.type}`);

  if (event.type === 'checkout.session.completed') {
    const session = event.data?.object;
    const favorId = session?.metadata?.favorId;
    if (favorId) {
      const favor = favors.find(f => f.id === favorId);
      if (favor && favor.status === 'Completed') {
        favor.status = 'Paid';
        favor.statusUpdates.push({
          timestamp: new Date().toISOString(),
          status: 'Paid',
          note: 'Payment confirmed via Stripe webhook.',
        });
        saveDb(db);
        console.log(`[Stripe Webhook] Favor ${favorId} marked as Paid.`);
      } else {
        console.warn(`[Stripe Webhook] Favor ${favorId} not in 'Completed' state (current: ${favor?.status ?? 'not found'}).`);
      }
    }
  }

  res.status(200).json({ received: true });
});

// User Feedback: Store suggestions from users
const FEEDBACK_PATH = join(import.meta.dirname, '../../data/feedback.json');
app.post('/api/feedback', verifyToken, (req, res) => {
  const { type, message, userId, userName, userEmail } = req.body;
  if (!message) { res.status(400).json({ error: 'Missing message' }); return; }

  let feedback: FeedbackEntry[] = [];
  try {
    if (existsSync(FEEDBACK_PATH)) {
      feedback = JSON.parse(readFileSync(FEEDBACK_PATH, 'utf-8'));
    }
  } catch { /* fresh file */ }

  feedback.push({
    id: `fb_${Date.now()}`,
    type: type || 'suggestion',
    message,
    userId,
    userName,
    userEmail,
    createdAt: new Date().toISOString(),
  });

  const dir = join(import.meta.dirname, '../../data');
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(FEEDBACK_PATH, JSON.stringify(feedback, null, 2));
  res.json({ success: true });
});

// --- Helper Analytics ---
app.get('/api/users/:id/stats', (req, res) => {
  const uid = req.params.id;
  const userFavors = favors.filter(f => f.doerId === uid || f.askerId === uid);
  const asDoer = favors.filter(f => f.doerId === uid);
  const asAsker = favors.filter(f => f.askerId === uid);

  // Earnings: sum of pay for tasks this user completed as doer and got paid
  const paidAsDoer = asDoer.filter(f => f.status === 'Paid');
  const totalEarnings = paidAsDoer.reduce((sum, f) => sum + (f.pay || 0), 0);

  // Task counts
  const tasksCompleted = asDoer.filter(f => ['Completed', 'Paid'].includes(f.status)).length;
  const tasksPosted = asAsker.length;
  const activeTasks = userFavors.filter(f => ['Open', 'Claimed', 'Check-in', 'Scheduled'].includes(f.status)).length;

  // Average rating
  const ratings = asDoer.filter(f => f.doerRating).map(f => f.doerRating!);
  const avgRating = ratings.length > 0 ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length : null;

  // Top category (by count as doer)
  const catCounts: Record<string, number> = {};
  for (const f of asDoer) {
    catCounts[f.category] = (catCounts[f.category] || 0) + 1;
  }
  const topCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  // Weekly earnings (last 4 weeks)
  const now = new Date();
  const weeklyEarnings: { week: string; earnings: number; tasks: number }[] = [];
  for (let w = 3; w >= 0; w--) {
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay() - (w * 7));
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const weekFavors = paidAsDoer.filter(f => {
      const d = new Date(f.createdAt);
      return d >= weekStart && d < weekEnd;
    });

    const weekLabel = `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    weeklyEarnings.push({
      week: weekLabel,
      earnings: weekFavors.reduce((sum, f) => sum + (f.pay || 0), 0),
      tasks: weekFavors.length,
    });
  }

  // Member since
  const user = (db as any).users?.find((u: any) => u.uid === uid || u.id === uid);
  const memberSince = user?.createdAt || user?.joinedAt || null;

  res.json({
    totalEarnings,
    tasksCompleted,
    tasksPosted,
    activeTasks,
    avgRating,
    topCategory,
    weeklyEarnings,
    memberSince,
    totalRatings: ratings.length,
  });
});


// --- Task Images ---
// POST multiple images (or single image) to a task
app.post('/api/favors/:id/images', (req, res) => {
  const favor = favors.find(f => f.id === req.params.id);
  if (!favor) { res.status(404).json({ error: 'Task not found' }); return; }
  const { images: newImages, userId, role } = req.body;
  if (!newImages || !Array.isArray(newImages) || newImages.length === 0) {
    res.status(400).json({ error: 'No images provided' }); return;
  }
  if (!favor.images) favor.images = [];
  for (const img of newImages) {
    favor.images.push({
      url: img,
      role: role || 'general',
      addedBy: userId || '',
      addedAt: new Date().toISOString(),
    });
  }
  saveDb({ users, favors });
  res.json({ success: true, imageCount: favor.images.length });
});

// Legacy single image upload
app.post('/api/favors/:id/image', (req, res) => {
  const favor = favors.find(f => f.id === req.params.id);
  if (!favor) { res.status(404).json({ error: 'Task not found' }); return; }
  const { image, userId } = req.body;
  if (!image) { res.status(400).json({ error: 'No image provided' }); return; }
  if (!favor.images) favor.images = [];
  favor.images.push({
    url: image,
    role: 'general',
    addedBy: userId || '',
    addedAt: new Date().toISOString(),
  });
  saveDb({ users, favors });
  res.json({ success: true, imageCount: favor.images.length });
});

// Add after-photos (helper uploads completion photos)
app.post('/api/favors/:id/after-photos', (req, res) => {
  const favor = favors.find(f => f.id === req.params.id);
  if (!favor) { res.status(404).json({ error: 'Task not found' }); return; }
  const { images: newImages, userId } = req.body;
  if (!newImages || !Array.isArray(newImages)) { res.status(400).json({ error: 'No images' }); return; }
  if (!favor.images) favor.images = [];
  for (const img of newImages) {
    favor.images.push({
      url: img,
      role: 'after',
      addedBy: userId || '',
      addedAt: new Date().toISOString(),
    });
  }
  saveDb({ users, favors });
  res.json({ success: true, imageCount: favor.images.length });
});


// --- Pro Portfolio ---
app.post('/api/users/:id/portfolio', (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }
  const { images, captions } = req.body;
  if (!images || !Array.isArray(images)) { res.status(400).json({ error: 'No images' }); return; }
  if (!user.portfolioImages) user.portfolioImages = [];
  const remaining = 8 - user.portfolioImages.length;
  const toAdd = images.slice(0, remaining);
  for (let i = 0; i < toAdd.length; i++) {
    user.portfolioImages.push({
      url: toAdd[i],
      caption: captions?.[i] || '',
      addedAt: new Date().toISOString(),
    });
  }
  saveDb({ users, favors });
  res.json({ success: true, count: user.portfolioImages.length });
});

app.delete('/api/users/:id/portfolio/:index', (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }
  const idx = parseInt(req.params.index, 10);
  if (!user.portfolioImages || idx < 0 || idx >= user.portfolioImages.length) {
    res.status(400).json({ error: 'Invalid index' }); return;
  }
  user.portfolioImages.splice(idx, 1);
  saveDb({ users, favors });
  res.json({ success: true, count: user.portfolioImages.length });
});


// --- Trust Tags ---
app.post('/api/users/:id/trust-tags', (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }
  const { tags } = req.body;
  if (!tags || !Array.isArray(tags)) { res.status(400).json({ error: 'No tags' }); return; }
  if (!user.trustTags) user.trustTags = {};
  for (const tag of tags) {
    if (typeof tag === 'string') {
      user.trustTags[tag] = (user.trustTags[tag] || 0) + 1;
    }
  }
  saveDb({ users, favors });
  res.json({ success: true, trustTags: user.trustTags });
});

// --- Flag / Report a Favor ---
app.post('/api/favors/:id/flag', (req, res) => {
  const favor = favors.find(f => f.id === req.params.id);
  if (!favor) { res.status(404).json({ error: 'Favor not found' }); return; }
  const { userId, reason } = req.body;
  if (!userId || !reason) { res.status(400).json({ error: 'Missing userId or reason' }); return; }

  if (!(favor as any).flags) (favor as any).flags = [];
  (favor as any).flags.push({
    userId,
    reason,
    timestamp: new Date().toISOString()
  });

  saveDb({ users, favors });
  res.json({ success: true });
});

// --- Verification Badges ---
app.post('/api/users/:id/verify', (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }
  const { badgeType, evidence } = req.body;
  if (!badgeType) { res.status(400).json({ error: 'Missing badge type' }); return; }
  
  if (!user.verificationBadges) user.verificationBadges = [];
  const existing = user.verificationBadges.find(b => b.type === badgeType);
  if (existing) {
    res.json({ success: true, badge: existing });
    return;
  }

  // Add to verification requests queue
  const vreq = {
    id: `vr_${Date.now()}`,
    userId: user.id,
    userName: user.name,
    badgeType,
    evidence: evidence || 'No evidence provided',
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  verification_requests.push(vreq);
  saveDb({ users, favors, verification_requests });
  
  res.json({ success: true, request: vreq, pending: true });
});


// --- Review / Shoutout on a Favor ---
app.post('/api/favors/:id/review', (req, res) => {
  const favor = favors.find(f => f.id === req.params.id);
  if (!favor) { res.status(404).json({ error: 'Favor not found' }); return; }
  const { score, review, fromUserId, trustTags } = req.body;
  if (!score || !fromUserId) { res.status(400).json({ error: 'Missing score or fromUserId' }); return; }

  // Determine target user (the person being rated)
  const targetUserId = fromUserId === favor.askerId ? favor.doerId : favor.askerId;
  if (!targetUserId) { res.status(400).json({ error: 'No target user to rate' }); return; }

  // Save rating on the favor
  (favor as any).rating = {
    score,
    review: review || '',
    fromUserId,
    fromName: fromUserId === favor.askerId ? (favor.askerName || 'Anonymous') : ((favor as any).doerName || 'Anonymous'),
    trustTags: trustTags || [],
    timestamp: new Date().toISOString(),
  };

  // Update target user's average rating
  const targetUser = users.find(u => u.id === targetUserId);
  if (targetUser) {
    // Collect all ratings for this user
    const allRatings = favors
      .filter(f => (f as any).rating && (f.doerId === targetUserId || f.askerId === targetUserId) && (f as any).rating.fromUserId !== targetUserId)
      .map(f => (f as any).rating.score);
    if (allRatings.length > 0) {
      targetUser.rating = parseFloat((allRatings.reduce((a: number, b: number) => a + b, 0) / allRatings.length).toFixed(1));
    }

    // Increment trust tags on target user
    if (trustTags && Array.isArray(trustTags) && trustTags.length > 0) {
      if (!targetUser.trustTags) targetUser.trustTags = {};
      for (const tag of trustTags) {
        targetUser.trustTags[tag] = (targetUser.trustTags[tag] || 0) + 1;
      }
    }
  }

  saveDb({ users, favors });
  res.json({ success: true });
});


// Get all open favors (with exclusivity logic + upcoming locked)
app.get('/api/favors', (req, res) => {
  const userId = req.query['userId'] as string;
  if (!userId) {
    res.status(400).json({ error: 'Missing userId parameter.' });
    return;
  }
  const user = users.find(u => u.id === userId);
  
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const now = new Date().getTime();
  const available: (Favor & { askerName?: string; askerRating?: number })[] = [];
  const upcoming: (Favor & { availableAt: string; askerName?: string; askerRating?: number })[] = [];
  
  let needsSave = false;
  for (const favor of favors) {
    if (!(favor as any).jitterOffset) {
      (favor as any).jitterOffset = [(Math.random() - 0.5) * 0.004, (Math.random() - 0.5) * 0.004];
      needsSave = true;
    }
    if (favor.status !== 'Open') continue;
    // Hide direct bookings from the general feed
    if (favor.requestedDoerId) continue;
    const asker = users.find(u => u.id === favor.askerId);
    const askerInfo = { askerName: asker?.name, askerRating: asker?.rating };
    
    if (favor.notifyFavoritesFirst) {
      const isFavorite = asker?.favorites.includes(userId);
      const createdAtTime = new Date(favor.createdAt).getTime();
      const ageInMinutes = (now - createdAtTime) / (1000 * 60);
      
      if (ageInMinutes < 5 && !isFavorite) {
        upcoming.push({
          ...favor,
          ...withTransitions(favor),
          ...askerInfo,
          availableAt: new Date(createdAtTime + 5 * 60 * 1000).toISOString()
        });
        continue;
      }
    }
    available.push({ ...withTransitions(favor), ...askerInfo } as Favor & { askerName?: string; askerRating?: number });
  }

  if (needsSave) saveDb(db);

  res.json({ available, upcoming });
});

// Get user's own favors — MUST be before :favorId
app.get('/api/favors/mine', (req, res) => {
  const userId = req.query['userId'] as string;
  if (!userId) {
    res.status(400).json({ error: 'userId is required' });
    return;
  }

  const myFavors = favors.filter(f => f.doerId === userId || f.askerId === userId);
  res.json(myFavors.map(withTransitions));
});

// Get single favor by ID
app.get('/api/favors/:favorId', (req, res) => {
  const { favorId } = req.params;
  const favor = favors.find(f => f.id === favorId);
  if (!favor) {
    res.status(404).json({ error: 'Favor not found' });
    return;
  }
  res.json(withTransitions(favor));
});

// Post a new favor (with input validation)
app.post('/api/favors', verifyToken, (req, res) => {
  const { title, description, category, pay, location, askerId } = req.body;

  const errors: string[] = [];
  if (!title || typeof title !== 'string' || title.trim().length === 0) errors.push('title is required');
  if (!description || typeof description !== 'string') errors.push('description is required');
  if (!category || typeof category !== 'string') errors.push('category is required');
  if (pay === undefined || pay === null || typeof pay !== 'number' || pay < 5 || pay > 500) errors.push('pay must be between $5 and $500');
  if (!location || typeof location !== 'string') errors.push('location is required');
  if (!askerId || typeof askerId !== 'string') errors.push('askerId is required');

  if (errors.length > 0) {
    res.status(400).json({ error: `Validation failed: ${errors.join(', ')}` });
    return;
  }

  const newFavor: Favor = {
    id: `f${Date.now()}`,
    title: title.trim(),
    description: description.trim(),
    category,
    pay,
    location,
    askerId,
    notifyFavoritesFirst: req.body.notifyFavoritesFirst || false,
    status: req.body.scheduledDate ? 'Scheduled' : 'Open',
    createdAt: new Date().toISOString(),
    statusUpdates: [
      { timestamp: new Date().toISOString(), status: 'Created', note: 'Task posted.' },
      { timestamp: new Date().toISOString(), status: req.body.scheduledDate ? 'Scheduled' : 'Open', note: req.body.scheduledDate ? `Scheduled for ${req.body.scheduledDate}` : 'Task is now open for claiming.' }
    ],
    jitterOffset: [(Math.random() - 0.5) * 0.004, (Math.random() - 0.5) * 0.004]
  } as Favor;

  // Scheduling metadata
  if (req.body.scheduledDate) {
    (newFavor as any).scheduledDate = req.body.scheduledDate;
  }
  if (req.body.recurring) {
    (newFavor as any).recurring = true;
    (newFavor as any).recurringFreq = req.body.recurringFreq || 'biweekly';
  }
  favors.push(newFavor);
  saveDb(db);

  // FCM Push Notification: broadcast to all registered helpers (except the poster)
  const categoryEmojis: Record<string, string> = {
    'Lawn Care': '🌿', 'Handyman': '🔧', 'Pet Care': '🐾', 'Rides': '🚗',
    'Beauty': '💇', 'Moving': '📦', 'Tutoring': '📚', 'Cleaning': '🧹',
    'Tech Help': '💻', 'Event Help': '🎉', 'Errands': '🏃', 'Fitness': '💪',
  };
  const emoji = categoryEmojis[category] || '📌';

  // Collect all tokens except the poster's
  const allTokens: string[] = [];
  for (const [uid, tokens] of Object.entries(fcmTokens)) {
    if (uid !== askerId) allTokens.push(...tokens);
  }

  if (allTokens.length > 0) {
    try {
      const message = {
        notification: {
          title: `${emoji} New ${category} task in ${location}!`,
          body: `"${title.trim()}" — $${pay}`,
        },
        data: {
          favorId: newFavor.id,
          url: `/favor/${newFavor.id}`,
        },
        tokens: allTokens,
      };
      admin.messaging().sendEachForMulticast(message).then((response) => {
        console.log(`[FCM] Broadcast sent: ${response.successCount} success, ${response.failureCount} failed`);
        // Clean up invalid tokens
        response.responses.forEach((resp, idx) => {
          if (!resp.success && resp.error?.code === 'messaging/registration-token-not-registered') {
            const badToken = allTokens[idx];
            for (const tokens of Object.values(fcmTokens)) {
              const i = tokens.indexOf(badToken);
              if (i !== -1) tokens.splice(i, 1);
            }
          }
        });
      }).catch((err: unknown) => {
        console.warn('[FCM] Broadcast failed:', err instanceof Error ? err.message : err);
      });
    } catch (err: unknown) {
      console.warn('[FCM] Could not send broadcast:', err instanceof Error ? err.message : err);
    }
  }

  res.status(201).json(withTransitions(newFavor));
});

// Edit a favor (asker only — title, description, pay)
app.patch('/api/favors/:favorId', verifyToken, (req, res) => {
  const { favorId } = req.params;
  const { title, description, pay, userId } = req.body;

  const favor = favors.find(f => f.id === favorId);
  if (!favor) {
    res.status(404).json({ error: 'Favor not found' });
    return;
  }

  if (favor.askerId !== userId) {
    res.status(403).json({ error: 'Only the asker can edit a favor.' });
    return;
  }

  if (favor.status !== 'Open') {
    res.status(400).json({ error: 'Can only edit favors in Open status.' });
    return;
  }

  if (title) favor.title = title.trim();
  if (description) favor.description = description.trim();
  if (pay !== undefined && typeof pay === 'number' && pay >= 1) favor.pay = pay;

  favor.statusUpdates.push({ timestamp: new Date().toISOString(), status: 'Open', note: 'Task edited by poster.' });
  saveDb(db);

  res.json(withTransitions(favor));
});

// Add a doer to favorites
app.post('/api/users/:userId/favorites', verifyToken, (req, res) => {
  const { userId } = req.params;
  const { doerId } = req.body;
  
  const user = users.find(u => u.id === userId);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  
  if (!user.favorites.includes(doerId)) {
    user.favorites.push(doerId);
    saveDb(db);
  }
  
  res.json({ success: true, favorites: user.favorites });
});

// Update Favor Status (with state machine validation)
app.patch('/api/favors/:favorId/status', verifyToken, (req, res) => {
  const { favorId } = req.params;
  const { status, note, doerId } = req.body;
  
  const favor = favors.find(f => f.id === favorId);
  if (!favor) {
    res.status(404).json({ error: 'Favor not found' });
    return;
  }

  if (!isValidTransition(favor.status, status)) {
    res.status(400).json({ 
      error: `Invalid transition: ${favor.status} → ${status}`,
      allowedTransitions: getAllowedTransitions(favor.status)
    });
    return;
  }

  // Prevent asker from claiming their own task
  if (status === 'Claimed' && doerId && favor.askerId === doerId) {
    res.status(403).json({ error: 'You cannot claim your own task.' });
    return;
  }

  // Atomic claim lock — prevent double-claiming
  if (status === 'Claimed') {
    if (claimLocks.has(favorId as string)) {
      res.status(409).json({ error: 'This task is currently being claimed by someone else.' });
      return;
    }
    claimLocks.add(favorId as string);
  }

  try {
    favor.status = status;
    if (doerId) {
      favor.doerId = doerId;
    }
    if (status === 'Open') {
      favor.doerId = undefined;
    }
    favor.statusUpdates.push({ timestamp: new Date().toISOString(), status, note });
    saveDb(db);

    // --- Push notifications for lifecycle events ---
    const doerUser = users.find(u => u.id === favor.doerId);
    const askerUser = users.find(u => u.id === favor.askerId);
    const doerName = doerUser?.name || 'A helper';
    const askerName = askerUser?.name || 'Someone';

    if (status === 'Claimed' && favor.askerId) {
      sendPushNotification(favor.askerId,
        '🤝 Task Claimed!',
        `${doerName} claimed your task: "${favor.title}"`,
        { favorId: favor.id, url: `/favor/${favor.id}` }
      );
    } else if (status === 'Check-in' && favor.askerId) {
      sendPushNotification(favor.askerId,
        '📍 Helper Checked In',
        `${doerName} has arrived for: "${favor.title}"`,
        { favorId: favor.id, url: `/favor/${favor.id}` }
      );
    } else if (status === 'Completed' && favor.askerId) {
      sendPushNotification(favor.askerId,
        '✅ Task Completed!',
        `${doerName} finished: "${favor.title}" — ready for payment!`,
        { favorId: favor.id, url: `/favor/${favor.id}` }
      );
    } else if (status === 'Paid' && favor.doerId) {
      sendPushNotification(favor.doerId,
        '💰 Payment Received!',
        `You got paid $${favor.pay} for: "${favor.title}"`,
        { favorId: favor.id, url: `/favor/${favor.id}` }
      );
    }

    res.json(withTransitions(favor));
  } finally {
    claimLocks.delete(favorId as string);
  }
});

// Cancel a favor (asker only)
app.patch('/api/favors/:favorId/cancel', verifyToken, (req, res) => {
  const { favorId } = req.params;
  const { userId } = req.body;

  const favor = favors.find(f => f.id === favorId);
  if (!favor) {
    res.status(404).json({ error: 'Favor not found' });
    return;
  }

  if (favor.askerId !== userId) {
    res.status(403).json({ error: 'Only the asker can cancel a favor.' });
    return;
  }

  if (favor.status === 'Completed' || favor.status === 'Paid' || favor.status === 'Cancelled') {
    res.status(400).json({ error: `Cannot cancel a favor in '${favor.status}' state.` });
    return;
  }

  favor.status = 'Cancelled';
  favor.doerId = undefined;
  favor.statusUpdates.push({ timestamp: new Date().toISOString(), status: 'Cancelled', note: 'Task cancelled by poster.' });
  saveDb(db);

  res.json(withTransitions(favor));
});

// Rate a doer after favor is Paid
app.post('/api/favors/:favorId/rate', (req, res) => {
  const { favorId } = req.params;
  const { userId, score } = req.body;

  const favor = favors.find(f => f.id === favorId);
  if (!favor) { res.status(404).json({ error: 'Favor not found' }); return; }
  if (favor.askerId !== userId) { res.status(403).json({ error: 'Only the asker can rate.' }); return; }
  if (favor.status !== 'Paid') { res.status(400).json({ error: 'Can only rate after payment.' }); return; }
  if (favor.doerRating) { res.status(400).json({ error: 'Already rated.' }); return; }
  if (!score || score < 1 || score > 5) { res.status(400).json({ error: 'Score must be 1-5.' }); return; }

  favor.doerRating = score;
  favor.statusUpdates.push({ timestamp: new Date().toISOString(), status: 'Paid', note: `Doer rated ${score}/5 stars.` });
  saveDb(db);

  res.json(withTransitions(favor));
});


// Public User Profile
app.get('/api/users/:id/profile', (req, res) => {
  const db = loadDb();
  const userId = req.params['id'];
  const user = db.users.find(u => u.id === userId);
  if (!user) { res.status(404).json({ error: 'User not found.' }); return; }

  // Stats: count tasks completed as doer and tasks posted as asker
  const allFavors = db.favors || [];
  const tasksCompleted = allFavors.filter(f => f.doerId === userId && ['Completed', 'Paid'].includes(f.status)).length;
  const tasksPosted = allFavors.filter(f => f.askerId === userId).length;

  // Reviews / shoutouts received (from favors where this user was doer or asker and a rating was left)
  const reviews = allFavors
    .filter(f => (f as any).rating && ((f.doerId === userId) || (f.askerId === userId)))
    .map(f => ({
      favorId: f.id,
      category: f.category,
      title: f.title,
      score: (f as any).rating?.score || 0,
      review: (f as any).rating?.review || '',
      fromName: f.doerId === userId ? (f.askerName || 'Someone') : ((f as any).doerName || 'Someone'),
      date: f.createdAt,
    }))
    .filter(r => r.review);  // only include reviews with text

  // Member since: earliest favor or fallback to now
  const userFavors = allFavors.filter(f => f.askerId === userId || f.doerId === userId);
  const memberSince = userFavors.length > 0
    ? userFavors.reduce((earliest, f) => f.createdAt < earliest ? f.createdAt : earliest, userFavors[0].createdAt)
    : new Date().toISOString();

  res.json({
    id: user.id,
    name: user.name,
    neighborhood: user.neighborhood,
    rating: user.rating,
    isProfessional: user.isProfessional || false,
    profession: user.profession || null,
    bio: user.bio || null,
    tasksCompleted,
    tasksPosted,
    reviews,
    memberSince,
    portfolioImages: user.portfolioImages || [],
    trustTags: user.trustTags || {},
    verificationBadges: (user.verificationBadges || []).filter(b => b.status === 'verified'),
    emailVerified: user.emailVerified || false,
    phoneNumber: user.phoneNumber || '',
    isFounderVerified: user.isFounderVerified || false,
  });
});

// Stripe Checkout — create payment session
app.post('/api/payments/checkout', async (req, res) => {
  const { favorId, amount, title, userId } = req.body;

  if (!config.stripeSecretKey) {
    res.status(500).json({ error: 'Stripe is not configured. Set STRIPE_SECRET_KEY env variable.' });
    return;
  }

  try {
    const Stripe = (await import('stripe')).default;
    const stripe = new Stripe(config.stripeSecretKey);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: { name: `Favor: ${title}` },
          unit_amount: Math.round(amount * 100),
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${req.protocol}://${req.get('host')}/favor/${favorId}?paid=true`,
      cancel_url: `${req.protocol}://${req.get('host')}/favor/${favorId}`,
      metadata: { favorId, userId },
    });

    res.json({ url: session.url });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Stripe checkout failed.';
    res.status(500).json({ error: msg });
  }
});

// --- End API Routes ---

app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = config.port;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
