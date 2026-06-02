import React, { useState, useEffect, useRef } from 'react';
import SearchBar from './components/SearchBar';
import Player from './components/Player';
import Sidebar from './components/Sidebar';
import PlaylistsView from './components/PlaylistsView';
import PlaylistModal from './components/PlaylistModal';
import AddToPlaylistModal from './components/AddToPlaylistModal';
import QueueView from './components/QueueView';
import NowPlayingSidebar from './components/NowPlayingSidebar';
import HistoryView from './components/HistoryView';
import { searchSongs, getAudioStream, getCoverArt, fetchPlaylists, savePlaylist, updatePlaylist, deletePlaylist } from './services/api';
import { jwtDecode } from 'jwt-decode';
import { Plus, Play, ListPlus, GripVertical, MoreVertical } from 'lucide-react';
import { Reorder } from 'framer-motion';
import './App.css';

function App() {
  const [activeView, setActiveView] = useState('home'); // 'home', 'playlists', 'playlistDetail'
  
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [currentSong, setCurrentSong] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [coverArt, setCoverArt] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState('');

  const [upcomingAudioUrl, setUpcomingAudioUrl] = useState(null);
  const [isPrefetching, setIsPrefetching] = useState(false);
  const currentSongRef = useRef(null);
  const activeSongIdRef = useRef(null);
  const fetchIdRef = useRef(0);

  useEffect(() => {
    activeSongIdRef.current = currentSong?.instanceId || currentSong?.id;
  }, [currentSong]);

  const [originalQueue, setOriginalQueue] = useState([]);
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [isShuffle, setIsShuffle] = useState(false);

  const [token, setToken] = useState(() => localStorage.getItem('music_google_token') || null);
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('music_google_token');
    if (saved) {
      try {
        return jwtDecode(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const handleLoginSuccess = (credentialResponse) => {
    const jwt = credentialResponse.credential;
    setToken(jwt);
    localStorage.setItem('music_google_token', jwt);
    try {
      const decoded = jwtDecode(jwt);
      setUser(decoded);
    } catch (e) {
      console.error('Failed to decode JWT');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('music_google_token');
    setPlaylists([]); // Clear playlists on logout
    setActivePlaylist(null);
    setActiveView('home');
  };

  const [playlists, setPlaylists] = useState([]);

  useEffect(() => {
    if (!token) return; // Wait for login

    fetchPlaylists(token).then(data => {
      const parsed = data.map(pl => ({
        ...pl,
        songs: pl.songs.map(s => s.instanceId ? s : { ...s, instanceId: crypto.randomUUID() })
      }));
      setPlaylists(parsed);
    });
  }, [token]);

  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('music_history');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });
  
  const [activePlaylist, setActivePlaylist] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [playlistToEdit, setPlaylistToEdit] = useState(null);
  const [songToAdd, setSongToAdd] = useState(null); // If not null, the AddToPlaylistModal is open
  const [toastMessage, setToastMessage] = useState('');

  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isPlaylistMenuOpen, setIsPlaylistMenuOpen] = useState(false);
  const [playlistToDelete, setPlaylistToDelete] = useState(null);

  useEffect(() => {
    localStorage.setItem('music_history', JSON.stringify(history));
  }, [history]);

  const fetchRecommendations = async () => {
    setIsSearching(true);
    setError('');
    try {
      const artists = [
        "Kygo", "Avicii", "The Weeknd", "Dua Lipa", "Drake", "Taylor Swift", 
        "Ed Sheeran", "Ariana Grande", "Post Malone", "Billie Eilish", 
        "Imagine Dragons", "Coldplay", "Maroon 5", "Calvin Harris", 
        "David Guetta", "Martin Garrix", "Justin Bieber", "Bruno Mars", 
        "Rihanna", "Katy Perry", "Eminem", "Shawn Mendes", "Charlie Puth",
        "Adele", "Sia", "Zedd", "Marshmello", "The Chainsmokers"
      ];
      const shuffled = artists.sort(() => 0.5 - Math.random());
      const selectedArtists = shuffled.slice(0, 12);

      const promises = selectedArtists.map(artist => searchSongs(`${artist} official audio`));
      const resultsArray = await Promise.all(promises);
      
      const recommendedSongs = resultsArray.map(results => results[0]).filter(Boolean);
      setSearchResults(recommendedSongs);
    } catch (err) {
      setError('Failed to fetch recommendations.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();

  }, []);

  const handleSearch = async (query) => {
    setActiveView('home');
    setIsSearching(true);
    setError('');
    try {
      const results = await searchSongs(query);
      setSearchResults(results || []);
    } catch (err) {
      setError('Failed to search using local backend.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const playSong = async (song) => {
    setCurrentSong(song);
    setIsPlaying(false);
    setAudioUrl('');
    setUpcomingAudioUrl(null);
    setIsPrefetching(false);

    setHistory(prev => {
      const filtered = prev.filter(s => s.id !== song.id);
      return [song, ...filtered].slice(0, 100); // Keep last 100 songs
    });

    try {
      const videoId = song.id;
      if (!videoId) throw new Error("Could not extract video ID");

      const query = `${song.title} ${song.uploader}`.replace(/[\W_]+/g," ");
      const art = await getCoverArt(query);
      setCoverArt(art);

      const streamUrl = await getAudioStream(videoId);
      if (streamUrl) {
        setAudioUrl(streamUrl);
        setIsPlaying(true);
      } else {
        setError('No audio stream found for this song.');
      }
    } catch (err) {
      setError('Failed to fetch the song audio.');
    }
  };

  const getShuffledArray = (array) => {
    const newArr = [...array];
    for (let i = newArr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
    }
    return newArr;
  };

  const handleSelectSong = (song) => {
    const songWithId = { ...song, instanceId: crypto.randomUUID() };
    setOriginalQueue([songWithId]);
    setQueue([songWithId]);
    setQueueIndex(0);
    playSong(songWithId);
  };

  const handlePlayPlaylistSong = (playlist, index) => {
    setOriginalQueue(playlist.songs);
    if (isShuffle) {
      const song = playlist.songs[index];
      const remainingSongs = playlist.songs.filter((_, i) => i !== index);
      const shuffled = getShuffledArray(remainingSongs);
      const newQueue = [song, ...shuffled];
      setQueue(newQueue);
      setQueueIndex(0);
      playSong(song);
    } else {
      setQueue(playlist.songs);
      setQueueIndex(index);
      playSong(playlist.songs[index]);
    }
  };

  const toggleShuffle = () => {
    if (!isShuffle) {

      if (queue.length > 0) {
        const current = queue[queueIndex];
        const remainingSongs = originalQueue.filter(s => s.id !== current.id);
        const shuffled = getShuffledArray(remainingSongs);
        setQueue([current, ...shuffled]);
        setQueueIndex(0);
      }
      setIsShuffle(true);
    } else {

      if (queue.length > 0) {
        const current = queue[queueIndex];
        setQueue(originalQueue);
        const newIndex = originalQueue.findIndex(s => s.id === current.id);
        setQueueIndex(newIndex !== -1 ? newIndex : 0);
      }
      setIsShuffle(false);
    }
  };

  const handleNext = () => {
    if (queue.length > 0 && queueIndex < queue.length - 1) {
      const nextIndex = queueIndex + 1;
      setQueueIndex(nextIndex);
      playSong(queue[nextIndex]);
    }
  };

  const handlePrev = () => {
    if (queue.length > 0 && queueIndex > 0) {
      const prevIndex = queueIndex - 1;
      setQueueIndex(prevIndex);
      playSong(queue[prevIndex]);
    }
  };

  const handleRequestNextTrack = async () => {
    if (isPrefetching || upcomingAudioUrl) return; 
    if (queue.length > 0 && queueIndex < queue.length - 1) {
      setIsPrefetching(true);
      const snapshotId = currentSong?.instanceId || currentSong?.id;
      const currentFetchId = ++fetchIdRef.current;
      
      try {
        const nextSong = queue[queueIndex + 1];
        const streamUrl = await getAudioStream(nextSong.id);

        if (activeSongIdRef.current === snapshotId && currentFetchId === fetchIdRef.current) {
          if (streamUrl) {
            setUpcomingAudioUrl(streamUrl);
          }
        }
      } catch (err) {
        console.error("Failed to prefetch next track:", err);
      } finally {
        if (activeSongIdRef.current === snapshotId && currentFetchId === fetchIdRef.current) {
          setIsPrefetching(false);
        }
      }
    }
  };

  const handleCrossfadeStart = () => {
    if (queue.length > 0 && queueIndex < queue.length - 1) {
      const nextIndex = queueIndex + 1;
      const nextSong = queue[nextIndex];
      
      setCurrentSong(nextSong);
      setQueueIndex(nextIndex);

      const query = `${nextSong.title} ${nextSong.uploader}`.replace(/[\W_]+/g," ");
      getCoverArt(query).then(art => setCoverArt(art));

      setAudioUrl(upcomingAudioUrl);
      setUpcomingAudioUrl(null);
    }
  };

  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage('');
    }, 3000);
  };

  const handleAddToQueue = (song) => {
    const songWithId = { ...song, instanceId: crypto.randomUUID() };
    setOriginalQueue([...originalQueue, songWithId]);
    setQueue([...queue, songWithId]);
    showToast('Added to queue');

    if (queue.length === 0) {
      handleSelectSong(songWithId);
    }
  };

  const handleSavePlaylist = async (playlistData) => {
    if (playlistToEdit) {
      try {
        const updated = await updatePlaylist(playlistData);
        setPlaylists(playlists.map(p => p.id === updated.id ? updated : p));
        if (activePlaylist && activePlaylist.id === updated.id) {
          setActivePlaylist(updated);
        }
      } catch (err) {
        showToast('Failed to update playlist');
      }
    } else {
      try {
        const saved = await savePlaylist(playlistData, token);
        setPlaylists([...playlists, saved]);
      } catch (err) {
        showToast('Failed to create playlist');
      }
    }
    setIsCreateModalOpen(false);
    setPlaylistToEdit(null);
  };

  const handleAddSongToPlaylist = async (playlistId) => {
    let targetPlaylist = playlists.find(pl => pl.id === playlistId);
    if (!targetPlaylist) return;

    if (targetPlaylist.songs.find(s => s.id === songToAdd.id)) {
      showToast('Already in the playlist');
      setSongToAdd(null);
      return;
    }

    const newSong = { ...songToAdd, instanceId: crypto.randomUUID() };
    const updatedPlaylistData = { ...targetPlaylist, songs: [...targetPlaylist.songs, newSong] };

    try {
      const updated = await updatePlaylist(updatedPlaylistData);
      setPlaylists(playlists.map(pl => pl.id === updated.id ? updated : pl));
      if (activePlaylist?.id === updated.id) {
        setActivePlaylist(updated);
      }
      showToast(`Added to ${updated.name}`);
    } catch (err) {
      showToast('Failed to add song to playlist');
    }
    setSongToAdd(null);
  };

  const openPlaylistDetail = (playlist) => {
    setActivePlaylist(playlist);
    setActiveView('playlistDetail');
    setIsPlaylistMenuOpen(false);
  };

  const handleDeletePlaylistClick = () => {
    setPlaylistToDelete(activePlaylist);
    setIsPlaylistMenuOpen(false);
  };

  const confirmDeletePlaylist = async () => {
    if (playlistToDelete) {
      try {
        await deletePlaylist(playlistToDelete.id);
        setPlaylists(playlists.filter(pl => pl.id !== playlistToDelete.id));
        if (activePlaylist?.id === playlistToDelete.id) {
          setActiveView('playlists');
          setActivePlaylist(null);
        }
        showToast("Playlist deleted");
      } catch (err) {
        showToast("Failed to delete playlist");
      }
      setPlaylistToDelete(null);
    }
  };

  const handleReorderQueue = (newUpcoming) => {
    const previousSongs = queue.slice(0, queueIndex + 1);
    const newQueue = [...previousSongs, ...newUpcoming];

    const oldNextSong = queue[queueIndex + 1];
    const newNextSong = newQueue[queueIndex + 1];
    if (oldNextSong?.id !== newNextSong?.id) {
      fetchIdRef.current++; // Cancel any in-progress fetches
      setUpcomingAudioUrl(null);
    }

    setQueue(newQueue);

    if (!isShuffle) {
      setOriginalQueue(newQueue);
    }
  };

  const handleReorderPlaylist = async (newSongs) => {
    const updatedPlaylist = { ...activePlaylist, songs: newSongs };
    setActivePlaylist(updatedPlaylist);
    setPlaylists(playlists.map(pl => pl.id === activePlaylist.id ? updatedPlaylist : pl));
    try {
      await updatePlaylist(updatedPlaylist);
    } catch (err) {
      console.error("Failed to save reordered playlist", err);
    }
  };

  return (
    <div className="app-container">
      <div className="app-body">
        <Sidebar 
          activeView={activeView} 
          setActiveView={setActiveView} 
          onHomeClick={fetchRecommendations} 
          user={user}
          onLoginSuccess={handleLoginSuccess}
          onLogout={handleLogout}
        />
        
        <div className="main-content">
          <header className="top-header">
            <SearchBar onSearch={handleSearch} isLoading={isSearching} />
          </header>

          {activeView === 'home' && (
            <main className="content-scroll">
              {error && (
                <div style={{ color: '#ff3366', background: 'rgba(255,0,0,0.1)', padding: '1rem', borderRadius: '4px', marginBottom: '1rem' }}>
                  {error}
                </div>
              )}

              {searchResults.length > 0 ? (
                <>
                  <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-primary)' }}>Discover</h2>
                  <div className="results-grid">
                    {searchResults.map((result) => (
                      <div 
                        key={result.id} 
                        className="result-card"
                        onClick={() => handleSelectSong(result)}
                      >
                        <div className="result-thumb-wrapper">
                          <img 
                            src={result.thumbnail} 
                            alt="thumbnail" 
                            className="result-thumb"
                          />
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', position: 'absolute', bottom: '8px', right: '8px', zIndex: 2 }}>
                            <button 
                              className="add-btn" 
                              title="Add to Playlist"
                              style={{ position: 'relative', bottom: 0, right: 0 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSongToAdd(result);
                              }}
                            >
                              <Plus size={20} />
                            </button>
                            <button 
                              className="add-btn" 
                              title="Add to Queue"
                              style={{ position: 'relative', bottom: 0, right: 0, backgroundColor: 'var(--text-primary)', color: 'var(--bg-dark)' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddToQueue(result);
                              }}
                            >
                              <ListPlus size={18} />
                            </button>
                          </div>
                        </div>
                        <div className="result-info">
                          <h4>{result.title}</h4>
                          <p>{result.uploader}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', marginTop: '10vh', color: 'var(--text-secondary)' }}>
                  <h2>Welcome to Melodix</h2>
                  <p style={{ marginTop: '1rem' }}>
                    Search for an artist, song, or album to start listening.
                  </p>
                </div>
              )}
            </main>
          )}

          {activeView === 'playlists' && (
            <PlaylistsView 
              playlists={playlists}
              onCreateClick={() => setIsCreateModalOpen(true)}
              onPlaylistClick={openPlaylistDetail}
            />
          )}

          {activeView === 'playlistDetail' && activePlaylist && (
            <main className="content-scroll">
              <div className="playlist-detail-header">
                {activePlaylist.coverArt ? (
                  <img src={activePlaylist.coverArt} alt="Cover" className="playlist-detail-cover" />
                ) : (
                  <div className="playlist-detail-cover" style={{ backgroundColor: '#282828', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '4rem' }}>
                    {activePlaylist.name.charAt(0)}
                  </div>
                )}
                <div style={{ flex: 1 }}>
                  <h5 style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '0.5rem' }}>Playlist</h5>
                  <h1 style={{ fontSize: '3rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>{activePlaylist.name}</h1>
                  <p style={{ color: 'var(--text-secondary)' }}>{activePlaylist.songs.length} songs</p>
                </div>
                
                <div style={{ position: 'relative' }}>
                  <button 
                    className="control-btn" 
                    onClick={() => setIsPlaylistMenuOpen(!isPlaylistMenuOpen)}
                    style={{ padding: '0.5rem' }}
                  >
                    <MoreVertical size={28} />
                  </button>
                  {isPlaylistMenuOpen && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      right: 0,
                      backgroundColor: 'var(--bg-panel)',
                      borderRadius: '8px',
                      padding: '0.5rem',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                      zIndex: 10,
                      marginTop: '0.5rem',
                      width: '160px',
                      border: '1px solid var(--border-color)'
                    }}>
                      <button 
                        style={{
                          width: '100%',
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-primary)',
                          textAlign: 'left',
                          padding: '0.8rem',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          borderRadius: '4px'
                        }}
                        onMouseOver={(e) => e.target.style.backgroundColor = 'var(--hover-bg)'}
                        onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
                        onClick={() => {
                          setPlaylistToEdit(activePlaylist);
                          setIsCreateModalOpen(true);
                          setIsPlaylistMenuOpen(false);
                        }}
                      >
                        Edit Playlist
                      </button>
                      <button 
                        style={{
                          width: '100%',
                          background: 'transparent',
                          border: 'none',
                          color: '#ff3366',
                          textAlign: 'left',
                          padding: '0.8rem',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          borderRadius: '4px'
                        }}
                        onMouseOver={(e) => e.target.style.backgroundColor = 'rgba(255, 51, 102, 0.1)'}
                        onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
                        onClick={handleDeletePlaylistClick}
                      >
                        Delete Playlist
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ marginTop: '2rem' }}>
                {activePlaylist.songs.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)' }}>This playlist is empty. Go search for some songs!</p>
                ) : (
                  <Reorder.Group 
                    axis="y" 
                    values={activePlaylist.songs} 
                    onReorder={handleReorderPlaylist}
                    style={{ display: 'flex', flexDirection: 'column', padding: 0, margin: 0, listStyle: 'none' }}
                  >
                    {activePlaylist.songs.map((song, index) => (
                      <Reorder.Item 
                        key={song.instanceId} 
                        value={song}
                        style={{ listStyle: 'none' }}
                        onDragStart={() => setIsDragging(true)}
                        onDragEnd={() => setTimeout(() => setIsDragging(false), 100)}
                      >
                        <div 
                          className="song-list-item" 
                          onClick={() => {
                            if (!isDragging) handlePlayPlaylistSong(activePlaylist, index);
                          }}
                        >
                          <div className="drag-handle" title="Drag to reorder">
                            <GripVertical size={16} />
                          </div>
                          <div style={{ width: '30px', color: 'var(--text-secondary)', textAlign: 'center' }}>{index + 1}</div>
                          <img src={song.thumbnail} alt="thumb" className="song-list-thumb" />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <h4 style={{ color: 'var(--text-primary)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.title}</h4>
                            <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.85rem' }}>{song.uploader}</p>
                          </div>
                          <div className="list-actions">
                            <button 
                              className="list-action-btn btn-playlist" 
                              title="Add to Playlist"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSongToAdd(song);
                              }}
                            >
                              <Plus size={18} />
                            </button>
                            <button 
                              className="list-action-btn btn-queue" 
                              title="Add to Queue"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddToQueue(song);
                              }}
                            >
                              <ListPlus size={16} />
                            </button>
                          </div>
                          <Play size={20} color="var(--text-secondary)" className="play-icon" />
                        </div>
                      </Reorder.Item>
                    ))}
                  </Reorder.Group>
                )}
              </div>
            </main>
          )}

          {activeView === 'queue' && (
            <QueueView 
              queue={queue}
              queueIndex={queueIndex}
              currentSong={currentSong}
              onPlayFromQueue={(index) => {
                setQueueIndex(index);
                playSong(queue[index]);
              }}
              onAddToPlaylist={(song) => setSongToAdd(song)}
              onAddToQueue={(song) => handleAddToQueue(song)}
              onReorderUpcoming={handleReorderQueue}
            />
          )}

          {activeView === 'history' && (
            <HistoryView 
              history={history}
              onPlaySong={(song) => {
                setOriginalQueue([song]);
                setQueue([song]);
                setQueueIndex(0);
                playSong(song);
              }}
              onAddToPlaylist={(song) => setSongToAdd(song)}
              onAddToQueue={handleAddToQueue}
            />
          )}

        </div>
        
        {isRightSidebarOpen && currentSong && (
          <NowPlayingSidebar 
            currentSong={currentSong} 
            coverArt={coverArt}
            onClose={() => setIsRightSidebarOpen(false)}
            queue={queue}
            queueIndex={queueIndex}
            onQueueClick={() => setActiveView('queue')}
            onAddToPlaylist={(song) => setSongToAdd(song)}
          />
        )}
      </div>

      <Player 
        currentSong={currentSong} 
        audioUrl={audioUrl} 
        upcomingAudioUrl={upcomingAudioUrl}
        isPlaying={isPlaying}
        setIsPlaying={setIsPlaying}
        onNext={queueIndex < queue.length - 1 ? handleNext : null}
        onPrev={queueIndex > 0 ? handlePrev : null}
        isShuffle={isShuffle}
        onToggleShuffle={toggleShuffle}
        onQueueClick={() => setActiveView('queue')}
        onThumbnailClick={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
        onRequestNextTrack={handleRequestNextTrack}
        onCrossfadeStart={handleCrossfadeStart}
      />

      {isCreateModalOpen && (
        <PlaylistModal 
          initialData={playlistToEdit}
          onClose={() => {
            setIsCreateModalOpen(false);
            setPlaylistToEdit(null);
          }}
          onSave={handleSavePlaylist}
        />
      )}

      {songToAdd && (
        <AddToPlaylistModal 
          playlists={playlists}
          onClose={() => setSongToAdd(null)}
          onSelect={handleAddSongToPlaylist}
        />
      )}

      {toastMessage && (
        <div className="toast-notification">
          {toastMessage}
        </div>
      )}

      {playlistToDelete && (
        <div className="modal-overlay" onClick={() => setPlaylistToDelete(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3 style={{ color: 'var(--text-primary)', margin: 0 }}>Delete Playlist</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Are you sure you want to delete <strong>{playlistToDelete.name}</strong>? This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button className="btn btn-cancel" onClick={() => setPlaylistToDelete(null)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                style={{ backgroundColor: '#ff3366', color: '#fff' }}
                onClick={confirmDeletePlaylist}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
