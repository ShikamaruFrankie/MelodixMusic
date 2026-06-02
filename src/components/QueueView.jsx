import React, { useState } from 'react';
import { Play, Plus, ListPlus, GripVertical } from 'lucide-react';
import { Reorder } from 'framer-motion';

export default function QueueView({ queue, queueIndex, currentSong, onPlayFromQueue, onAddToPlaylist, onAddToQueue, onReorderUpcoming }) {
  const [isDragging, setIsDragging] = useState(false);
  if (!queue || queue.length === 0) {
    return (
      <div className="content-scroll">
        <h2 style={{ color: 'var(--text-primary)', marginBottom: '2rem' }}>Queue</h2>
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '10vh' }}>
          Your queue is empty. Go add some songs!
        </p>
      </div>
    );
  }

  const nextUp = queue.slice(queueIndex + 1);

  return (
    <div className="content-scroll">
      <h2 style={{ color: 'var(--text-primary)', marginBottom: '2rem' }}>Queue</h2>
      
      {/* Now Playing */}
      {currentSong && (
        <div style={{ marginBottom: '3rem' }}>
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '1rem' }}>
            Now Playing
          </h3>
          <div className="song-list-item" style={{ backgroundColor: 'var(--bg-hover)', border: '1px solid var(--primary-color)' }}>
            <img src={currentSong.thumbnail} alt="thumb" className="song-list-thumb" style={{ width: '60px', height: '60px' }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <h4 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '1.1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentSong.title}
              </h4>
              <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.9rem' }}>
                {currentSong.uploader}
              </p>
            </div>
            <div className="list-actions">
              <button 
                className="list-action-btn btn-playlist" 
                title="Add to Playlist"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToPlaylist(currentSong);
                }}
              >
                <Plus size={18} />
              </button>
            </div>
            <div style={{ color: 'var(--primary-color)' }} className="play-icon">
              <Play size={24} fill="currentColor" />
            </div>
          </div>
        </div>
      )}

      {/* Next Up */}
      {nextUp.length > 0 && (
        <div>
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '1rem' }}>
            Next Up
          </h3>
          <Reorder.Group 
            axis="y" 
            values={nextUp} 
            onReorder={onReorderUpcoming}
            style={{ display: 'flex', flexDirection: 'column', padding: 0, margin: 0, listStyle: 'none' }}
          >
            {nextUp.map((song, index) => {
              const actualIndex = queueIndex + 1 + index;
              return (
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
                      if (!isDragging) onPlayFromQueue(actualIndex);
                    }}
                  >
                    <div className="drag-handle" title="Drag to reorder">
                      <GripVertical size={16} />
                    </div>
                    <div style={{ width: '30px', color: 'var(--text-secondary)', textAlign: 'center' }}>
                      {index + 1}
                    </div>
                    <img src={song.thumbnail} alt="thumb" className="song-list-thumb" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4 style={{ color: 'var(--text-primary)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {song.title}
                      </h4>
                      <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.85rem' }}>
                        {song.uploader}
                      </p>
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
                </Reorder.Item>
              );
            })}
          </Reorder.Group>
        </div>
      )}
    </div>
  );
}
