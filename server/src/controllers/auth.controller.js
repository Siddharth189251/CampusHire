import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { getLastDbError } from '../config/db.js';
import User from '../models/User.js';

const SALT_ROUNDS = 10;
const TOKEN_COOKIE_NAME = 'token';
const OAUTH_STATE_COOKIE_NAME = 'oauth_state';
const TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    authProvider: user.authProvider || 'local',
    createdAt: user.createdAt,
  };
}

function getCookieOptions(maxAge = TOKEN_MAX_AGE_MS) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}

function getJwtSecret() {
  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret) {
    const err = new Error('JWT_SECRET is not configured on the server.');
    err.statusCode = 500;
    throw err;
  }
  return jwtSecret;
}

function getClientUrl() {
  const configured = process.env.CLIENT_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return 'http://localhost:5173';
}

function getGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const port = process.env.PORT || 5000;
  const fallbackOrigin = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : `http://localhost:${port}`;
  const callbackUrl =
    process.env.GOOGLE_CALLBACK_URL?.trim() ||
    `${fallbackOrigin}/api/auth/google/callback`;

  return { clientId, clientSecret, callbackUrl };
}

function redirectWithOAuthError(res, message) {
  const clientUrl = getClientUrl();
  const encoded = encodeURIComponent(message);
  return res.redirect(`${clientUrl}/login?oauthError=${encoded}`);
}

function issueAuthCookie(res, user) {
  const jwtSecret = getJwtSecret();

  const token = jwt.sign(
    { userId: user._id.toString(), role: user.role },
    jwtSecret,
    { algorithm: 'HS256', expiresIn: '7d' }
  );

  res.cookie(TOKEN_COOKIE_NAME, token, getCookieOptions());
}

export async function register(req, res, next) {
  try {
    getJwtSecret();
    if (mongoose.connection.readyState !== 1) {
      const dbDetail = getLastDbError();
      return res.status(503).json({
        success: false,
        message: dbDetail
          ? `Database is not connected on the server: ${dbDetail}`
          : 'Database is not connected on the server.',
      });
    }
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await User.create({
      name,
      email,
      passwordHash,
      authProvider: 'local',
      role: 'student',
    });

    issueAuthCookie(res, user);

    return res.status(201).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    if (mongoose.connection.readyState !== 1) {
      const dbDetail = getLastDbError();
      return res.status(503).json({
        success: false,
        message: dbDetail
          ? `Database is not connected on the server: ${dbDetail}`
          : 'Database is not connected on the server.',
      });
    }
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.passwordHash) {
      return res.status(401).json({
        success: false,
        message:
          'This account uses Google Sign-In. Please click Continue with Google.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    issueAuthCookie(res, user);

    return res.status(200).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export function logout(req, res) {
  res.clearCookie(TOKEN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

export function startGoogleAuth(req, res) {
  const { clientId, clientSecret, callbackUrl } = getGoogleOAuthConfig();

  if (!clientId || !clientSecret) {
    return redirectWithOAuthError(
      res,
      'Google OAuth is not configured on the server (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).'
    );
  }

  const state = crypto.randomBytes(24).toString('hex');
  res.cookie(
    OAUTH_STATE_COOKIE_NAME,
    state,
    getCookieOptions(OAUTH_STATE_MAX_AGE_MS)
  );

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', callbackUrl);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('prompt', 'select_account');

  return res.redirect(authUrl.toString());
}

export async function googleAuthCallback(req, res) {
  const { code, state, error: oauthError } = req.query;
  const savedState = req.cookies?.[OAUTH_STATE_COOKIE_NAME];

  res.clearCookie(OAUTH_STATE_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });

  if (oauthError) {
    return redirectWithOAuthError(
      res,
      'Google sign-in was cancelled or denied.'
    );
  }

  if (
    typeof code !== 'string' ||
    typeof state !== 'string' ||
    typeof savedState !== 'string' ||
    state.length !== savedState.length ||
    !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(savedState))
  ) {
    return redirectWithOAuthError(
      res,
      'Invalid OAuth state parameter. Please try signing in with Google again.'
    );
  }

  const { clientId, clientSecret, callbackUrl } = getGoogleOAuthConfig();
  if (!clientId || !clientSecret) {
    return redirectWithOAuthError(
      res,
      'Google OAuth is not configured on the server.'
    );
  }

  try {
    getJwtSecret();

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: callbackUrl,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      const errorBody = await tokenResponse.text().catch(() => '');
      console.error(
        '[Google OAuth Token Error]',
        tokenResponse.status,
        errorBody
      );
      return redirectWithOAuthError(
        res,
        'Failed to exchange Google authorization code.'
      );
    }

    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) {
      return redirectWithOAuthError(
        res,
        'Google did not return a valid access token.'
      );
    }

    const userInfoResponse = await fetch(
      'https://openidconnect.googleapis.com/v1/userinfo',
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      }
    );

    if (!userInfoResponse.ok) {
      const errorBody = await userInfoResponse.text().catch(() => '');
      console.error(
        '[Google OAuth UserInfo Error]',
        userInfoResponse.status,
        errorBody
      );
      return redirectWithOAuthError(
        res,
        'Failed to fetch verified profile from Google.'
      );
    }

    const profile = await userInfoResponse.json();
    const googleId = profile.sub;
    const email = profile.email?.trim().toLowerCase();

    if (!googleId || !email || profile.email_verified === false) {
      return redirectWithOAuthError(
        res,
        'A verified Google email address is required to sign in.'
      );
    }

    if (mongoose.connection.readyState !== 1) {
      const dbDetail = getLastDbError();
      return redirectWithOAuthError(
        res,
        dbDetail
          ? `Database is not connected on the server: ${dbDetail}`
          : 'Database is not connected on the server. Verify MongoDB Atlas IP access list and restart the server.'
      );
    }

    let user = await User.findOne({
      $or: [{ googleId }, { email }],
    });

    if (user) {
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      user = await User.create({
        name: profile.name?.trim() || email.split('@')[0],
        email,
        googleId,
        authProvider: 'google',
        role: 'student',
      });
    }

    issueAuthCookie(res, user);

    const destination = user.role === 'admin' ? '/admin' : '/student';
    return res.redirect(`${getClientUrl()}${destination}`);
  } catch (error) {
    console.error('[Google OAuth Callback Error]', error);
    const detail =
      process.env.NODE_ENV !== 'production' && error?.message
        ? `: ${error.message}`
        : '. Please try again.';
    return redirectWithOAuthError(
      res,
      `Google authentication failed due to a server error${detail}`
    );
  }
}
