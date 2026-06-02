import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, Clock, Music2, MessageSquareText, Maximize2, Minimize2 } from 'lucide-react';
import { getLyrics } from '../services/api';

const parseLrc = (lrc) => {
  const lines = lrc.split('\n');
  const parsed = [];
  const timeReg = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;
  lines.forEach(line => {
    const match = line.match(timeReg);
    if (match) {
      const min = parseInt(match[1]);
      const sec = parseInt(match[2]);
      const ms = parseInt(match[3]) / (match[3].length === 2 ? 100 : 1000);
      const time = min * 60 + sec + ms;
      const text = line.replace(timeReg, '').trim();
      parsed.push({ time, text });
    } else if (line.trim() !== '') {
      parsed.push({ time: -1, text: line.trim() });
    }
  });
  return parsed.sort((a, b) => a.time - b.time);
};

export default function NowPlayingSidebar({ currentSong, coverArt, onClose, queue, queueIndex, onQueueClick, onAddToPlaylist }) {
  const [activeTab, setActiveTab] = useState('queue'); // 'queue' | 'lyrics'
  const [lyrics, setLyrics] = useState(null);
  const [isLoadingLyrics, setIsLoadingLyrics] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lyricsContainerRef = useRef(null);

  // Sync time from Player.jsx
  useEffect(() => {
    const handleTimeUpdate = (e) => setCurrentTime(e.detail);
    window.addEventListener('music-time-update', handleTimeUpdate);
    return () => window.removeEventListener('music-time-update', handleTimeUpdate);
  }, []);

  // Fetch lyrics
  useEffect(() => {
    if (!currentSong) return;
    let isMounted = true;
    
    const fetchIt = async () => {
      setIsLoadingLyrics(true);
      setLyrics(null);
      // Clean up title for better search results
      const cleanTitle = currentSong.title.replace(/\([^)]*\)|\[[^\]]*\]/g, '').trim();
      const raw = await getLyrics(cleanTitle, currentSong.uploader);
      
      if (isMounted) {
        if (raw) {
          setLyrics(parseLrc(raw));
        } else {
          setLyrics([]);
        }
        setIsLoadingLyrics(false);
      }
    };
    
    fetchIt();
    
    return () => { isMounted = false; };
  }, [currentSong]);

  // Auto-scroll lyrics
  useEffect(() => {
    if (activeTab !== 'lyrics' || !lyrics || lyrics.length === 0 || !lyricsContainerRef.current) return;
    
    const activeIndex = lyrics.findIndex((line, i) => {
      const nextLine = lyrics[i + 1];
      if (!nextLine) return true;
      return currentTime >= line.time && currentTime < nextLine.time;
    });

    if (activeIndex !== -1) {
      const container = lyricsContainerRef.current;
      const activeEl = container.children[activeIndex];
      if (activeEl) {
        // Smooth scroll to the active line so it stays in the middle
        const offset = activeEl.offsetTop - container.offsetTop - (container.clientHeight / 2) + (activeEl.clientHeight / 2);
        container.scrollTo({ top: offset, behavior: 'smooth' });
      }
    }
  }, [currentTime, activeTab, lyrics]);

  if (!currentSong) return null;

  const nextSong = queue && queue.length > queueIndex + 1 ? queue[queueIndex + 1] : null;

  return (
    <div 
      className="right-sidebar"
      style={isFullscreen ? {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: '90px', // Leave room for the bottom player
        width: '100vw',
        zIndex: 10, // Under the bottom player (z-index 20)
        backgroundColor: 'rgba(0,0,0,0.95)',
        backdropFilter: 'blur(20px)',
        padding: '2rem 10vw'
      } : {}}
    >
      <div className="right-sidebar-header">
        <h3 className="right-sidebar-context">Now Playing</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {activeTab === 'lyrics' && (
            <button 
              className="control-btn" 
              onClick={() => setIsFullscreen(!isFullscreen)} 
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
            </button>
          )}
          <button className="control-btn" onClick={onClose} title="Close">
            <X size={20} />
          </button>
        </div>
      </div>
      
      {!isFullscreen && (
        <>
          <div className="right-sidebar-image-container">
            <img 
              src={coverArt || currentSong.thumbnail} 
              alt={currentSong.title} 
              className="right-sidebar-cover" 
            />
          </div>
          
          <div className="right-sidebar-info-row">
            <div className="right-sidebar-text">
              <h2 className="right-sidebar-title" title={currentSong.title}>{currentSong.title}</h2>
              <p className="right-sidebar-artist" title={currentSong.uploader}>{currentSong.uploader}</p>
            </div>
            <button 
              className="control-btn" 
              onClick={() => onAddToPlaylist(currentSong)} 
              title="Add to Playlist"
            >
              <Plus size={24} color="var(--text-secondary)" />
            </button>
          </div>

          <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '1rem' }}>
            <button 
              style={{ flex: 1, padding: '0.8rem', background: 'none', border: 'none', color: activeTab === 'queue' ? 'var(--text-primary)' : 'var(--text-secondary)', borderBottom: activeTab === 'queue' ? '2px solid #ff3366' : '2px solid transparent', cursor: 'pointer', fontWeight: 'bold' }}
              onClick={() => setActiveTab('queue')}
            >
              Up Next
            </button>
            <button 
              style={{ flex: 1, padding: '0.8rem', background: 'none', border: 'none', color: activeTab === 'lyrics' ? 'var(--text-primary)' : 'var(--text-secondary)', borderBottom: activeTab === 'lyrics' ? '2px solid #ff3366' : '2px solid transparent', cursor: 'pointer', fontWeight: 'bold' }}
              onClick={() => setActiveTab('lyrics')}
            >
              Lyrics
            </button>
          </div>
        </>
      )}

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }} className="content-scroll">
        {activeTab === 'queue' && nextSong && (
          <div className="right-sidebar-next-section">
            <div className="right-sidebar-next-header">
              <h4>Next in queue</h4>
              <span className="open-queue-link" onClick={onQueueClick}>Open queue</span>
            </div>
            <div className="right-sidebar-next-card">
              <img src={nextSong.thumbnail} alt="Next" className="next-card-thumb" />
              <div className="next-card-info">
                <h5 title={nextSong.title}>{nextSong.title}</h5>
                <p title={nextSong.uploader}>{nextSong.uploader}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'lyrics' && (
          <div ref={lyricsContainerRef} style={{ padding: '0 1rem 4rem 1rem', display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%', overflowY: 'auto' }} className="content-scroll no-scrollbar">
            {isLoadingLyrics ? (
              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '2rem' }}>Loading lyrics...</p>
            ) : !lyrics || lyrics.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '2rem' }}>No lyrics found for this song.</p>
            ) : (
              lyrics.map((line, index) => {
                const nextLine = lyrics[index + 1];
                // For plain lyrics (time == -1), we don't highlight based on time
                const isPlain = line.time === -1;
                let isActive = false;
                if (!isPlain) {
                  isActive = currentTime >= line.time && (!nextLine || currentTime < nextLine.time);
                }

                return (
                  <p 
                    key={index} 
                    style={{ 
                      fontSize: isActive ? (isFullscreen ? '3.5rem' : '1.8rem') : (isFullscreen ? '2.5rem' : '1.3rem'),
                      fontWeight: isActive ? '900' : '600',
                      color: isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.65)',
                      textShadow: isActive ? '0 0 10px rgba(255,255,255,0.3)' : 'none',
                      transition: 'all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                      margin: 0,
                      cursor: 'pointer',
                      padding: isFullscreen ? '0.5rem 0' : '0.25rem 0',
                      wordBreak: 'break-word',
                      lineHeight: '1.4',
                      textAlign: isFullscreen ? 'center' : 'left'
                    }}
                    onClick={() => {
                      if (!isPlain && line.time > 0) {
                         const audio = document.querySelector('audio');
                         if (audio) audio.currentTime = line.time;
                      }
                    }}
                  >
                    {line.text || "♪"}
                  </p>
                )
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
