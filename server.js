import express from 'express';
import cors from 'cors';
import youtubedl from 'youtube-dl-exec';
import ytSearch from 'yt-search';
import 'dotenv/config';
import mongoose from 'mongoose';
import { Redis } from '@upstash/redis';
import { OAuth2Client } from 'google-auth-library';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

const googleClient = new OAuth2Client(process.env.VITE_GOOGLE_CLIENT_ID);

const verifyGoogleToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.VITE_GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    req.user = { userId: payload.sub, email: payload.email, name: payload.name };
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

const playlistSchema = new mongoose.Schema({
  id: String,
  userId: String,
  name: String,
  coverArt: String,
  songs: Array,
});
const Playlist = mongoose.model('Playlist', playlistSchema);

app.get('/api/search', async (req, res) => {
  const query = req.query.q;
  if (!query) {
    return res.status(400).json({ error: 'Missing query parameter q' });
  }

  try {
    const cacheKey = `search:${query}`;
    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
      console.log(`Cache hit for: ${query}`);
      return res.json(cachedData);
    }

    console.log(`Searching for: ${query}`);
    const r = await ytSearch(query);
    const videos = r.videos.slice(0, 15);
    
    const results = videos.map(video => ({
      id: video.videoId,
      title: video.title,
      uploader: video.author.name,
      thumbnail: video.thumbnail,
      duration: video.seconds
    }));
    
    await redis.set(cacheKey, results, { ex: 3600 });
    
    return res.json(results);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search YouTube' });
  }
});

app.get('/api/stream', async (req, res) => {
  const videoId = req.query.id;
  if (!videoId) {
    return res.status(400).json({ error: 'Missing id parameter' });
  }

  try {
    const url = `https://www.youtube.com/watch?v=${videoId}`;
    console.log(`Extracting stream for: ${url}`);
    
    const streamUrl = await youtubedl(url, {
      getUrl: true,
      format: 'bestaudio/best',
      noWarnings: true,
      noCheckCertificate: true,
      callHome: false
    });

    if (streamUrl && typeof streamUrl === 'string') {
      return res.json({ url: streamUrl.trim() });
    } else {
      res.status(404).json({ error: 'Stream not found' });
    }
  } catch (error) {
    console.error('Stream extraction error:', error);
    res.status(500).json({ error: 'Failed to extract stream' });
  }
});

app.get('/api/playlists', verifyGoogleToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const playlists = await Playlist.find({ userId });
    res.json(playlists);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch playlists' });
  }
});

app.post('/api/playlists', verifyGoogleToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { playlist } = req.body;
    if (!playlist) return res.status(400).json({ error: 'Missing data' });
    const newPlaylist = new Playlist({ ...playlist, userId });
    await newPlaylist.save();
    res.json(newPlaylist);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create playlist' });
  }
});

app.put('/api/playlists/:id', verifyGoogleToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { playlist } = req.body;
    const updated = await Playlist.findOneAndUpdate({ id, userId }, playlist, { new: true });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update playlist' });
  }
});

app.delete('/api/playlists/:id', verifyGoogleToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    await Playlist.findOneAndDelete({ id, userId });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete playlist' });
  }
});

// Serve static React files in production
app.use(express.static(path.join(__dirname, 'dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
