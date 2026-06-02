import React from 'react';

export default function PlaylistsView({ playlists, onCreateClick, onPlaylistClick }) {
  return (
    <div className="content-scroll">
      <div className="playlists-header">
        <h2 style={{ color: 'var(--text-primary)' }}>Your Playlists</h2>
        <button className="btn btn-primary" onClick={onCreateClick}>Create New Playlist</button>
      </div>
      
      {playlists.length === 0 ? (
        <div style={{ textAlign: 'center', marginTop: '10vh', color: 'var(--text-secondary)' }}>
          <p>You haven't created any playlists yet.</p>
        </div>
      ) : (
        <div className="results-grid">
          {playlists.map(pl => (
            <div key={pl.id} className="result-card" onClick={() => onPlaylistClick(pl)}>
              <div className="result-thumb-wrapper">
                {pl.coverArt ? (
                  <img src={pl.coverArt} alt={pl.name} className="result-thumb" />
                ) : (
                  <div className="result-thumb" style={{ backgroundColor: '#282828', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                    {pl.name.charAt(0)}
                  </div>
                )}
              </div>
              <div className="result-info">
                <h4>{pl.name}</h4>
                <p>{pl.songs.length} songs</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
