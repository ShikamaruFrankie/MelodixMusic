import React from 'react';
import { Play, Plus, ListPlus, Clock } from 'lucide-react';

export default function HistoryView({ history, onPlaySong, onAddToPlaylist, onAddToQueue }) {
  if (!history || history.length === 0) {
    return (
      <main className="content-scroll">
        <div style={{ textAlign: 'center', marginTop: '15vh', color: 'var(--text-secondary)' }}>
          <Clock size={64} style={{ opacity: 0.5, marginBottom: '1rem' }} />
          <h2>No listening history yet</h2>
          <p style={{ marginTop: '0.5rem' }}>
            Songs you play will appear here so you can easily find them again.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="content-scroll">
      <div className="playlist-detail-header" style={{ marginBottom: '2rem' }}>
        <div className="playlist-detail-cover" style={{ backgroundColor: '#282828', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)' }}>
          <Clock size={64} />
        </div>
        <div style={{ flex: 1 }}>
          <h5 style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '0.5rem' }}>Your Activity</h5>
          <h1 style={{ fontSize: '3rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>Recently Played</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Last {history.length} songs</p>
        </div>
      </div>

      <div>
        <div className="song-list-header" style={{ display: 'flex', alignItems: 'center', padding: '0.5rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
          <div style={{ width: '40px', textAlign: 'center' }}>#</div>
          <div style={{ flex: 1 }}>Title</div>
        </div>
        {history.map((song, index) => (
          <div 
            key={`${song.id}-${index}`} 
            className="song-list-item"
            onClick={() => onPlaySong(song)}
          >
            <div style={{ width: '40px', color: 'var(--text-secondary)', textAlign: 'center' }}>
              {index + 1}
            </div>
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
                  onAddToPlaylist(song);
                }}
              >
                <Plus size={18} />
              </button>
              <button 
                className="list-action-btn btn-queue" 
                title="Add to Queue"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToQueue(song);
                }}
              >
                <ListPlus size={16} />
              </button>
            </div>
            <Play size={20} color="var(--text-secondary)" className="play-icon" />
          </div>
        ))}
      </div>
    </main>
  );
}
