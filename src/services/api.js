import axios from 'axios';

export const searchSongs = async (query) => {
  try {
    const response = await axios.get('/api/search', {
      params: { q: query }
    });
    return response.data || [];
  } catch (error) {
    console.error("Local Backend Search Error:", error);
    throw error;
  }
};

export const getAudioStream = async (videoId) => {
  try {
    const response = await axios.get('/api/stream', {
      params: { id: videoId }
    });
    return response.data?.url || null;
  } catch (error) {
    console.error("Local Backend Stream Error:", error);
    throw error;
  }
};

export const getCoverArt = async (query) => {
  try {
    const response = await axios.get(`https://itunes.apple.com/search`, {
      params: {
        term: query,
        media: 'music',
        entity: 'song',
        limit: 1
      }
    });
    if (response.data.results && response.data.results.length > 0) {
      const artworkUrl = response.data.results[0].artworkUrl100;
      return artworkUrl.replace('100x100bb', '600x600bb');
    }
    return null;
  } catch (error) {
    console.error("iTunes API Error:", error);
    return null;
  }
};

export const getLyrics = async (trackName, artistName) => {
  try {
    const response = await axios.get(`https://lrclib.net/api/search`, {
      params: {
        q: `${trackName} ${artistName}`
      }
    });
    
    const match = response.data.find(item => item.syncedLyrics);
    if (match) {
      return match.syncedLyrics;
    }
    
    const plainMatch = response.data.find(item => item.plainLyrics);
    if (plainMatch) {
      return plainMatch.plainLyrics;
    }
    
    return null;
  } catch (error) {
    console.error("LRCLIB API Error:", error);
    return null;
  }
};

export const fetchPlaylists = async (token) => {
  try {
    const response = await axios.get('/api/playlists', {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data || [];
  } catch (error) {
    console.error("Fetch Playlists Error:", error);
    return [];
  }
};

export const savePlaylist = async (playlist, token) => {
  try {
    const response = await axios.post('/api/playlists', 
      { playlist }, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return response.data;
  } catch (error) {
    console.error("Save Playlist Error:", error);
    throw error;
  }
};

export const updatePlaylist = async (playlist) => {
  try {
    const token = localStorage.getItem('music_google_token');
    const response = await axios.put(`/api/playlists/${playlist.id}`, 
      { playlist },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return response.data;
  } catch (error) {
    console.error("Update Playlist Error:", error);
    throw error;
  }
};

export const deletePlaylist = async (id) => {
  try {
    const token = localStorage.getItem('music_google_token');
    const response = await axios.delete(`/api/playlists/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
  } catch (error) {
    console.error("Delete Playlist Error:", error);
    throw error;
  }
};
