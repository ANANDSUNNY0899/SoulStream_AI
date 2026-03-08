import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import { google } from "googleapis";
import fs from "fs";
import os from "os";
import ffmpeg from "fluent-ffmpeg";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || "soulstream-secret-key-123";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const db = new Database("soulstream.db");

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    preferences TEXT DEFAULT '{}',
    youtube_tokens TEXT,
    credits INTEGER DEFAULT 10
  );

  CREATE TABLE IF NOT EXISTS videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT,
    url TEXT,
    script TEXT,
    cost REAL DEFAULT 0.0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(cookieParser());
  app.use(express.static(path.join(__dirname, "public")));

  // Auth Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.status(403).json({ error: "Forbidden" });
      req.user = user;
      next();
    });
  };

  // --- Auth Routes ---
  app.post("/api/auth/signup", async (req, res) => {
    const { email, password } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const stmt = db.prepare("INSERT INTO users (email, password) VALUES (?, ?)");
      const info = stmt.run(email, hashedPassword);
      
      const token = jwt.sign({ id: info.lastInsertRowid, email }, JWT_SECRET);
      res.cookie("token", token, { httpOnly: true, secure: true, sameSite: "none" });
      res.json({ user: { id: info.lastInsertRowid, email } });
    } catch (err: any) {
      if (err.message.includes("UNIQUE constraint failed")) {
        return res.status(400).json({ error: "Email already exists" });
      }
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user.id, email }, JWT_SECRET);
    res.cookie("token", token, { httpOnly: true, secure: true, sameSite: "none" });
    res.json({ user: { id: user.id, email, credits: user.credits, preferences: JSON.parse(user.preferences) } });
  });

  app.post("/api/auth/logout", (req, res) => {
    res.clearCookie("token");
    res.json({ success: true });
  });

  // --- YouTube OAuth ---
  const getOAuthClient = (req: any) => {
    // Use APP_URL if available (best practice), otherwise fallback to request headers
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const redirectUri = `${baseUrl.replace(/\/$/, '')}/api/auth/youtube/callback`;
    return new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, redirectUri);
  };

  app.get("/api/auth/youtube/url", authenticateToken, (req, res) => {
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      return res.status(400).json({ error: "YouTube integration not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET." });
    }
    const oauth2Client = getOAuthClient(req);
    const url = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/youtube.upload'],
      prompt: 'consent'
    });
    res.json({ url });
  });

  app.get("/api/auth/youtube/callback", async (req, res) => {
    const { code } = req.query;
    const token = req.cookies.token;
    if (!token) return res.status(401).send("Unauthorized");

    try {
      const decoded: any = jwt.verify(token, JWT_SECRET);
      const oauth2Client = getOAuthClient(req);
      const { tokens } = await oauth2Client.getToken(code as string);
      
      db.prepare("UPDATE users SET youtube_tokens = ? WHERE id = ?").run(JSON.stringify(tokens), decoded.id);
      
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'YOUTUBE_AUTH_SUCCESS' }, '*');
                window.close();
              }
            </script>
            <p>YouTube connected successfully. You can close this window.</p>
          </body>
        </html>
      `);
    } catch (err) {
      console.error("YouTube callback error", err);
      res.status(500).send("Authentication failed");
    }
  });

  app.post("/api/youtube/upload", authenticateToken, async (req: any, res) => {
    const { videoUrl, title, description } = req.body;
    const user: any = db.prepare("SELECT youtube_tokens FROM users WHERE id = ?").get(req.user.id);
    
    if (!user || !user.youtube_tokens) {
      return res.status(400).json({ error: "YouTube not connected" });
    }

    try {
      const tokens = JSON.parse(user.youtube_tokens);
      const oauth2Client = getOAuthClient(req);
      oauth2Client.setCredentials(tokens);

      oauth2Client.on('tokens', (newTokens) => {
        if (newTokens.refresh_token) {
          db.prepare("UPDATE users SET youtube_tokens = ? WHERE id = ?").run(JSON.stringify({ ...tokens, ...newTokens }), req.user.id);
        }
      });

      const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

      const videoResponse = await fetch(videoUrl, {
        headers: { 'x-goog-api-key': process.env.API_KEY || process.env.GEMINI_API_KEY || '' }
      });
      
      if (!videoResponse.ok) throw new Error("Failed to download video from source");
      
      const videoBuffer = await videoResponse.arrayBuffer();
      const { Readable } = await import('stream');
      const videoStream = Readable.from(Buffer.from(videoBuffer));

      const uploadRes = await youtube.videos.insert({
        part: ['snippet', 'status'],
        requestBody: {
          snippet: {
            title: title || "SoulStream AI Manifestation",
            description: description || "Generated with SoulStream AI",
            categoryId: '22',
            tags: ['SoulStreamAI', 'AI', 'Manifestation']
          },
          status: {
            privacyStatus: 'public',
            selfDeclaredMadeForKids: false,
          },
        },
        media: {
          body: videoStream,
        },
      });

      res.json({ success: true, videoId: uploadRes.data.id });
    } catch (err: any) {
      console.error("YouTube upload error", err);
      res.status(500).json({ error: err.message || "Upload failed" });
    }
  });

  app.get("/api/auth/me", authenticateToken, (req: any, res) => {
    const user: any = db.prepare("SELECT id, email, preferences, credits FROM users WHERE id = ?").get(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user: { ...user, preferences: JSON.parse(user.preferences) } });
  });

  // --- Video & Preferences Routes ---
  app.get("/api/videos", authenticateToken, (req: any, res) => {
    const videos = db.prepare("SELECT * FROM videos WHERE user_id = ? ORDER BY created_at DESC").all(req.user.id);
    res.json({ videos });
  });

  app.post("/api/videos", authenticateToken, (req: any, res) => {
    const { title, url, script, cost } = req.body;
    
    const user: any = db.prepare("SELECT credits FROM users WHERE id = ?").get(req.user.id);
    if (user.credits <= 0) {
      return res.status(403).json({ error: "Insufficient credits" });
    }

    const stmt = db.prepare("INSERT INTO videos (user_id, title, url, script, cost) VALUES (?, ?, ?, ?, ?)");
    const info = stmt.run(req.user.id, title, url, JSON.stringify(script), cost || 0.0);
    
    db.prepare("UPDATE users SET credits = credits - 1 WHERE id = ?").run(req.user.id);
    
    res.json({ id: info.lastInsertRowid, creditsLeft: user.credits - 1 });
  });

  app.post("/api/credits/add", authenticateToken, (req: any, res) => {
    const { amount } = req.body;
    db.prepare("UPDATE users SET credits = credits + ? WHERE id = ?").run(amount, req.user.id);
    const user: any = db.prepare("SELECT credits FROM users WHERE id = ?").get(req.user.id);
    res.json({ success: true, credits: user.credits });
  });

  app.post("/api/preferences", authenticateToken, (req: any, res) => {
    const { preferences } = req.body;
    db.prepare("UPDATE users SET preferences = ? WHERE id = ?").run(JSON.stringify(preferences), req.user.id);
    res.json({ success: true });
  });

  app.post("/api/video/merge", authenticateToken, async (req: any, res) => {
    const { videoUrl, audioData, apiKey: userApiKey } = req.body;
    if (!videoUrl || !audioData) {
      return res.status(400).json({ error: "Missing videoUrl or audioData" });
    }

    const tempDir = os.tmpdir();
    const videoPath = path.join(tempDir, `video_${Date.now()}.mp4`);
    const audioPath = path.join(tempDir, `audio_${Date.now()}.wav`);
    const outputPath = path.join(tempDir, `output_${Date.now()}.mp4`);

    try {
      // 1. Download video
      let videoBuffer: Buffer;
      const isLocal = videoUrl.startsWith('/uploads/') || 
                     videoUrl.includes('/uploads/') || 
                     !videoUrl.startsWith('http');

      if (isLocal) {
        // Extract the relative path if it's a full URL
        const uploadsIndex = videoUrl.indexOf('/uploads/');
        const relativePath = uploadsIndex !== -1 ? videoUrl.substring(uploadsIndex) : videoUrl;
        const localPath = path.join(__dirname, "public", relativePath);
        
        console.log(`Attempting to load local video: ${localPath}`);
        
        if (fs.existsSync(localPath)) {
          videoBuffer = fs.readFileSync(localPath);
        } else {
          throw new Error(`Local video file not found at ${localPath}`);
        }
      } else {
        // Validate and select the best available API key
        const isValidKey = (k: any) => k && typeof k === 'string' && k.trim().length > 10 && k !== 'undefined' && k !== 'null' && !k.includes(' ');
        
        const apiKey = [
          userApiKey,
          process.env.API_KEY,
          process.env.GEMINI_API_KEY
        ].map(k => (k || '').trim()).find(isValidKey) || '';

        console.log(`Downloading remote video: ${videoUrl.substring(0, 50)}...`);
        console.log(`Key source: ${userApiKey && isValidKey(userApiKey) ? 'USER_PASSED' : (process.env.API_KEY && isValidKey(process.env.API_KEY) ? 'ENV_API_KEY' : (process.env.GEMINI_API_KEY ? 'ENV_GEMINI_KEY' : 'NONE'))}`);
        
        if (!apiKey) {
          console.warn("No valid API key found for video download. Attempting without key...");
        }

        const tryFetch = async (url: string, key?: string, headerName?: string) => {
          const headers: Record<string, string> = {};
          if (key && headerName) {
            headers[headerName] = key;
          }
          return fetch(url, { headers });
        };

        // Strategy 1: Header x-goog-api-key
        let videoResponse = await tryFetch(videoUrl, apiKey, 'x-goog-api-key');
        
        if (!videoResponse.ok) {
          console.log(`Strategy 1 failed: ${videoResponse.status}`);
          
          // Strategy 2: Header X-Goog-Api-Key (Capitalized)
          const retry2 = await tryFetch(videoUrl, apiKey, 'X-Goog-Api-Key');
          if (retry2.ok) {
            videoResponse = retry2;
          } else {
            console.log(`Strategy 2 failed: ${retry2.status}`);
            
            // Strategy 3: Query Parameter
            let retry3: Response | null = null;
            if (apiKey) {
              const separator = videoUrl.includes('?') ? '&' : '?';
              retry3 = await fetch(`${videoUrl}${separator}key=${apiKey}`);
            }
            
            if (retry3 && retry3.ok) {
              videoResponse = retry3;
            } else {
              if (retry3) console.log(`Strategy 3 failed: ${retry3.status}`);
              
              // Strategy 4: No Key (Signed URL)
              const retry4 = await fetch(videoUrl);
              if (retry4.ok) {
                videoResponse = retry4;
              } else {
                const errorText = await videoResponse.text().catch(() => "No error body");
                console.error(`All download strategies failed. Last error: ${videoResponse.status} - ${errorText}`);
                throw new Error(`Failed to download video from source: ${videoResponse.statusText} (${videoResponse.status})`);
              }
            }
          }
        }
        const arrayBuffer = await videoResponse.arrayBuffer();
        videoBuffer = Buffer.from(arrayBuffer);
      }
      fs.writeFileSync(videoPath, videoBuffer);

      // 2. Save audio
      const audioBuffer = Buffer.from(audioData, 'base64');
      fs.writeFileSync(audioPath, audioBuffer);

      // 3. Merge
      await new Promise((resolve, reject) => {
        ffmpeg()
          .input(videoPath)
          .input(audioPath)
          .outputOptions('-c:v copy')
          .outputOptions('-c:a aac')
          .outputOptions('-map 0:v:0')
          .outputOptions('-map 1:a:0')
          .outputOptions('-shortest')
          .on('end', resolve)
          .on('error', (err) => {
            console.error("FFMPEG Error:", err);
            reject(err);
          })
          .save(outputPath);
      });

      // 4. Save to public uploads
      const fileName = `merged_${Date.now()}.mp4`;
      const finalPath = path.join(uploadsDir, fileName);
      fs.renameSync(outputPath, finalPath);

      // 5. Return the public URL
      const publicUrl = `/uploads/${fileName}`;
      res.json({ url: publicUrl });

      // Cleanup temp files
      try {
        if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
        if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath);
      } catch (e) {
        console.error("Cleanup error", e);
      }
    } catch (err: any) {
      console.error("Merge error", err);
      // Cleanup on error
      try {
        if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
        if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath);
        if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
      } catch (e) {}
      res.status(500).json({ error: err.message || "Merge failed" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
