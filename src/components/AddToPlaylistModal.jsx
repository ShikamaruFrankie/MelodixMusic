import React from 'react';

export default function AddToPlaylistModal({ playlists, onClose, onSelect }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h3 style={{ color: 'var(--text-primary)' }}>Add to Playlist</h3>
        
        {playlists.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>You don't have any playlists yet. Create one first!</p>
        ) : (
          <div className="playlist-list">
            {playlists.map(pl => (
              <div key={pl.id} className="playlist-list-item" onClick={() => onSelect(pl.id)}>
                {pl.coverArt ? (
                  <img src={pl.coverArt} alt={pl.name} className="playlist-list-thumb" />
                ) : (
                  <div className="playlist-list-thumb" style={{ backgroundColor: '#282828' }}></div>
                )}
                <span style={{ color: 'var(--text-primary)', fontWeight: 'bold' }}>{pl.name}</span>
              </div>
            ))}
          </div>
        )}

        <div className="modal-actions">
          <button className="btn btn-cancel" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
