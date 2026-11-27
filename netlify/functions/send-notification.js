const crypto = require("crypto");

// Configuration loaded securely from Environment Variables with fallback for legacy setups
const FIREBASE_PRIVATE_KEY = process.env.FIREBASE_PRIVATE_KEY
  ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
  : `-----BEGIN PRIVATE KEY-----\nMIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQCiwuMu3SvOzhCr\nOTt963xCQEfsdPAI0q+O4Xwyer+qJwcZKA+C4d4AcJYIE/DoGgpTQBpPcK2Ao+E0\nU/DiGAV5yYVVglgioZ/HxJ2hFXQEN+sG+NQfF/ym2awaT2+IVp1NWsxfOV47e9qh\n7mQGyjtHQ1Bx0BM7MXI75MRwXyiB8punafu+iG5DFrCVOWx3VI4fH7Jb/8+hvFlt\nbvMo5/jMdfxe5Rv9wWS2lHaU0xSvcXQpvqoDcfxxdbx+/rZ5E0l9z1a4MLZWhCpc\n4ApTIw1oUWr7wEeztqrpTnf6CvUF8PfAoV6Z5VkUUfRU8meR/SWrA1x5w5QLR34A\n7AnobiAvAgMBAAECggEAAJz/tJ83YPdvkTXV7Asb1vJV5TEp4DoY+RGNio/808on\nf6m1NC4L7szR3H/PsPkIQ/FDP/9CaNHAuTK5BqK8+7zd8yqT9AU2uEUv/9GMSxgT\nBjPdfeI7oKB7diRORhIeyrgyynadk3YKnyrNfQ6dCFQNPtgua1MVA3t6EdTF5liE\niojGbj2kHbIeJuznL39DeBVkChhxLt1ccuuFDhI7VtJgP4YFJjIJdWw5o9rrn4gi\naGKooHPJRl1SICnfVi3+ef4BulRsEKDih4F5g3VPF1puMggv343SAIe3M5WqLQvH\nTM2SHtXjKSZl/FE8E678sZX8wgAyy2MBY9tNjRpYOQKBgQDNclbPua6zC2q4Zh06\nJkfi+UQwqw2cDkBrfq+Mune6zG2ANiN92avZdlqXuLcDfNts0P9HTBy5/xSGiK87\n0VGWkbHbDx+dHGQrLGZ6ST+oczg8Aya7W7OImp7Z0L7koLHVxX7MuRZLmrMQcUDg\nX7bTqCPJUrcFb9ZP967ma1VE0wKBgQDKz619OFELc46qroDzIMHMjM4WfFGJGhts\nqJw9ls3YjOKA95ljDvDYQ0rjN5+l/xSROpV078ClbPsnVU0Ku1vDfhywrYG8Ft4i\nlrtBnSh/2/Sf5JleMYYT4Q8N/30VPpCkM7LnTQi1cRKMl34utsfXFouSXDqB4p+8\nuzul8CtNtQKBgGDHM822km0VO7iRocL6tXJeKZkjes3AiOgaTWfljvEXy51R43Yt\nS56s+g/um4exEUw5R4e2evHDD1AwoxtyhxR+nWGrxiCkdys/RybjynD3lc3vTheE\nIxZ+f8XrZ4Ebkao51nlp1u7WePON5hnL/LvHwNPdewm8nSAedO1mMkyxAoGAOsdp\n7qrNwlXheVJOCSjrQg9lA1tQfj3UyO8tKSR10Fc0plAcYntIDkWihKvwVznQii7C\ndjuuR8OIHuQ4Ce43MDdytTn0KcEu7DNnXiLgQ/5JrbWhRY1w4H4P0OzFIc0aOpzJ\nMwQ+i+eTiq+1YHCVBp+AIBEe29oElbxmEzfCNSkCgYAs6XZQzuT/gCUboQynu0r6\nY9/63+4j4WKzgDG+gdk5TwACq0nBVqNZaVqMjs9CCC2rWUhp4cMMizIYIHFh7piF\nq82xtpu3R6vCinudmulfrH1fLtMeADtCCIM6F6xX8f9GPRC01b5fB8l0kgzciskl\nOtFuWpVfVib4irZrxGcobg==\n-----END PRIVATE KEY-----\n`;

const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID || "yuvraj-properties",
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL || "firebase-adminsdk-fbsvc@yuvraj-properties.iam.gserviceaccount.com",
  privateKey: FIREBASE_PRIVATE_KEY
};

// Secret admin key (Configurable via Netlify environment variables)
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || "maxbuild4@gmail.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, x-admin-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

function base64Url(data) {
  return Buffer.from(data).toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getGoogleAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iss: serviceAccount.clientEmail,
    scope: "https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now
  };

  const encodedHeader = base64Url(JSON.stringify(header));
  const encodedPayload = base64Url(JSON.stringify(payload));
  const signInput = `${encodedHeader}.${encodedPayload}`;

  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signInput);
  const signature = signer.sign(serviceAccount.privateKey, "base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  const jwt = `${signInput}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
  });

  const tokenData = await tokenRes.json();
  return tokenData.access_token;
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers: corsHeaders, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  // Security password lock
  const clientAuth = event.headers["x-admin-key"] || event.headers["authorization"];
  if (clientAuth !== ADMIN_SECRET_KEY) {
    return {
      statusCode: 401,
      headers: corsHeaders,
      body: JSON.stringify({ error: "Unauthorized access: Secret key mismatch" })
    };
  }

  try {
    const { title, body, url } = JSON.parse(event.body || "{}");
    if (!title || !body) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: "Title and body required" }) };
    }

    const accessToken = await getGoogleAccessToken();
    const targetUrl = url && url.trim() !== "" ? url : "https://yuvrajproperties.netlify.app/";

    // 1. Fetch tokens from Firestore
    const fsRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${serviceAccount.projectId}/databases/(default)/documents/fcm_tokens`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const fsData = await fsRes.json();
    const documents = fsData.documents || [];
    const tokens = documents.map(d => d.name.split("/").pop());

    if (tokens.length === 0) {
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({ success: false, message: "No subscribers found in fcm_tokens" })
      };
    }

    // 2. Broadcast via FCM HTTP v1
    let sentCount = 0;
    let failedCount = 0;

    await Promise.all(tokens.map(async (tok) => {
      try {
        const fcmRes = await fetch(
          `https://fcm.googleapis.com/v1/projects/${serviceAccount.projectId}/messages:send`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              message: {
                token: tok,
                data: {
                  title: String(title),
                  body: String(body),
                  url: String(targetUrl)
                },
                android: { priority: "high" },
                webpush: { headers: { Urgency: "high" } }
              }
            })
          }
        );
        if (fcmRes.ok) sentCount++;
        else failedCount++;
      } catch (err) {
        failedCount++;
      }
    }));

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ success: true, sentCount, failedCount })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: error.message })
    };
  }
};
