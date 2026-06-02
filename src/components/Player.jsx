import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Shuffle, ListVideo } from 'lucide-react';

export default function Player({ 
  currentSong, audioUrl, upcomingAudioUrl, 
  isPlaying, setIsPlaying, 
  onNext, onPrev, 
  isShuffle, onToggleShuffle, 
  onQueueClick, onThumbnailClick,
  onRequestNextTrack, onCrossfadeStart 
}) {
  const audioRef1 = useRef(null);
  const audioRef2 = useRef(null);
  
  const [activeEngine, setActiveEngine] = useState(1);
  const fadeIntervalRef = useRef(null);
  const isFadingOutRef = useRef(false);
  
  const prefetchRequested = useRef(false);
  const isCrossfading = useRef(false);
  
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [masterVolume, setMasterVolume] = useState(1);

  const getActiveAudio = () => activeEngine === 1 ? audioRef1.current : audioRef2.current;
  const getIdleAudio = () => activeEngine === 1 ? audioRef2.current : audioRef1.current;

  // New audioUrl passed from App.jsx (either fresh play or handoff)
  useEffect(() => {
    const active = getActiveAudio();
    if (!active || !audioUrl) return;

    // Check if we are already playing this URL (prevents restart during handoff)
    if (active.src.endsWith(audioUrl) || (getIdleAudio() && getIdleAudio().src.endsWith(audioUrl))) {
      return;
    }

    // Fresh play
    prefetchRequested.current = false;
    isCrossfading.current = false;
    
    active.src = audioUrl;
    if (isPlaying) {
      active.play().catch(e => console.error("Playback failed:", e));
    }
  }, [audioUrl]);

  // Handle upcoming audio loading into idle engine
  useEffect(() => {
    const idle = getIdleAudio();
    if (!idle) return;

    if (upcomingAudioUrl) {
      idle.src = upcomingAudioUrl;
      idle.load(); // Pre-buffer
    } else if (!isCrossfading.current) {
      // If the upcoming track was invalidated and we haven't started fading yet,
      // reset so we can request a new prefetch on the next tick
      idle.src = '';
      prefetchRequested.current = false;
    }
  }, [upcomingAudioUrl, activeEngine]);

  useEffect(() => {
    const active = getActiveAudio();
    if (active) {
      if (isPlaying) {
        active.play().catch(e => console.error("Playback failed:", e));
      } else {
        active.pause();
        const idle = getIdleAudio();
        if (idle) idle.pause();
      }
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!fadeIntervalRef.current) {
      const active = getActiveAudio();
      if (active) active.volume = masterVolume;
    }
  }, [masterVolume]);

  const clearFade = () => {
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
  };

  const executeTrueOverlap = () => {
    const active = getActiveAudio();
    const idle = getIdleAudio();
    if (!active || !idle) return;

    isCrossfading.current = true;
    clearFade();

    // Notify App to update UI immediately
    if (onCrossfadeStart) onCrossfadeStart();

    // Swap active engine immediately so progress bar tracks the NEW song
    setActiveEngine(prev => prev === 1 ? 2 : 1);

    // Start idle engine
    idle.volume = 0;
    idle.play().catch(e => console.error("Crossfade idle play failed:", e));

    const fadeDuration = 4000; // 4 second blend
    const steps = 40;
    const stepTime = fadeDuration / steps;
    const volumeStep = masterVolume / steps;

    let currentStep = 0;
    fadeIntervalRef.current = setInterval(() => {
      currentStep++;
      
      // Fade out old
      let oldVol = masterVolume - (volumeStep * currentStep);
      if (oldVol < 0) oldVol = 0;
      active.volume = oldVol;

      // Fade in new
      let newVol = volumeStep * currentStep;
      if (newVol > masterVolume) newVol = masterVolume;
      idle.volume = newVol;

      if (currentStep >= steps) {
        clearFade();
        active.pause();
        active.src = '';
        active.volume = masterVolume; // reset for next time
        idle.volume = masterVolume;
        prefetchRequested.current = false;
        isCrossfading.current = false;
      }
    }, stepTime);
  };

  const triggerManualFadeOut = (callback, durationMs = 800) => {
    const active = getActiveAudio();
    if (!active || isFadingOutRef.current) return;
    
    isFadingOutRef.current = true;
    clearFade();
    
    const startVolume = active.volume;
    const steps = 20;
    const stepTime = durationMs / steps;
    const volumeStep = startVolume / steps;
    
    let currentStep = 0;
    fadeIntervalRef.current = setInterval(() => {
      currentStep++;
      if (active) {
        let newVol = startVolume - (volumeStep * currentStep);
        if (newVol < 0) newVol = 0;
        active.volume = newVol;
        
        if (currentStep >= steps) {
          clearFade();
          isFadingOutRef.current = false;
          active.volume = masterVolume;
          if (callback) callback();
        }
      } else {
        clearFade();
      }
    }, stepTime);
  };

  const triggerFadeIn = (durationMs = 1500) => {
    const active = getActiveAudio();
    if (!active || isCrossfading.current) return;
    
    isFadingOutRef.current = false;
    clearFade();
    
    active.volume = 0;
    const steps = 30;
    const stepTime = durationMs / steps;
    const volumeStep = masterVolume / steps;
    
    let currentStep = 0;
    fadeIntervalRef.current = setInterval(() => {
      currentStep++;
      if (active) {
        let newVol = volumeStep * currentStep;
        if (newVol > masterVolume) newVol = masterVolume;
        active.volume = newVol;
        
        if (currentStep >= steps || newVol >= masterVolume) {
          active.volume = masterVolume;
          clearFade();
        }
      } else {
        clearFade();
      }
    }, stepTime);
  };



  const handleTimeUpdate = (e) => {
    // Only update progress UI if this is the currently active engine
    if (e.target !== getActiveAudio()) return;

    const current = e.target.currentTime;
    const total = e.target.duration;
    setCurrentTime(current);
    setDuration(total);
    setProgress((current / total) * 100);

    // Broadcast time for lyrics sync
    window.dispatchEvent(new CustomEvent('music-time-update', { detail: current }));

    // 1. Request pre-fetch 8 seconds before end
    if (total > 0 && total - current <= 8.0 && !prefetchRequested.current && onRequestNextTrack) {
      prefetchRequested.current = true;
      onRequestNextTrack();
    }

    // 2. Trigger True Overlap 4 seconds before end
    if (total > 0 && total - current <= 4.0 && upcomingAudioUrl && !isCrossfading.current) {
      executeTrueOverlap();
    } else if (total > 0 && total - current <= 1.5 && !upcomingAudioUrl && !isFadingOutRef.current) {
      // Natural soft crossfade out if no upcoming song is available (e.g. end of playlist)
      triggerManualFadeOut(); 
    }
  };

  const formatTime = (time) => {
    if (isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const handleProgressClick = (e) => {
    const track = e.currentTarget;
    const clickX = e.clientX - track.getBoundingClientRect().left;
    const percentage = clickX / track.offsetWidth;
    const active = getActiveAudio();
    if (active) {
      active.currentTime = percentage * active.duration;
    }
  };

  const handleVolumeClick = (e) => {
    const track = e.currentTarget;
    const clickX = e.clientX - track.getBoundingClientRect().left;
    const percentage = Math.max(0, Math.min(1, clickX / track.offsetWidth));
    setMasterVolume(percentage);
  };

  const handleNextClick = () => {
    if (onNext) {
      triggerManualFadeOut(() => onNext(), 800);
    }
  };

  const handlePrevClick = () => {
    if (onPrev) {
      triggerManualFadeOut(() => onPrev(), 800);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if user is typing in an input or textarea
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) {
        return;
      }
      
      const active = getActiveAudio();

      switch (e.code) {
        case 'Space':
        case 'MediaPlayPause':
          e.preventDefault();
          setIsPlaying(prev => !prev);
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (e.shiftKey) {
            if (active) active.currentTime = Math.min(active.duration, active.currentTime + 10);
          } else if (onNext) {
            handleNextClick();
          }
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (e.shiftKey) {
            if (active) active.currentTime = Math.max(0, active.currentTime - 10);
          } else if (onPrev) {
            handlePrevClick();
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          setMasterVolume(prev => Math.min(1, prev + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setMasterVolume(prev => Math.max(0, prev - 0.1));
          break;
        case 'KeyM':
          setMasterVolume(prev => prev > 0 ? 0 : 1);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeEngine, onNext, onPrev, setIsPlaying]);

  if (!currentSong) return null;

  return (
    <div className="bottom-player">
      {/* Engine 1 */}
      <audio 
        ref={audioRef1} 
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => triggerFadeIn()}
        onEnded={() => {
          // Only auto-skip if we didn't crossfade
          if (!isCrossfading.current && onNext && activeEngine === 1) onNext();
          else if (!onNext) setIsPlaying(false);
        }}
      />
      {/* Engine 2 */}
      <audio 
        ref={audioRef2} 
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => triggerFadeIn()}
        onEnded={() => {
          if (!isCrossfading.current && onNext && activeEngine === 2) onNext();
          else if (!onNext) setIsPlaying(false);
        }}
      />

      {/* Left: Song Info */}
      <div className="player-left">
        <div className="player-thumb-wrapper" onClick={onThumbnailClick} title="Toggle Now Playing View">
          <img 
            src={currentSong.thumbnail} 
            alt="Album Art" 
            className="player-thumb"
          />
        </div>
        <div className="player-song-info">
          <h4>{currentSong.title}</h4>
          <p>{currentSong.uploader}</p>
        </div>
      </div>

      {/* Center: Controls & Progress */}
      <div className="player-center">
        <div className="player-controls">
          <button 
            className="control-btn" 
            onClick={onToggleShuffle} 
            style={{ color: isShuffle ? 'var(--primary-color)' : 'var(--text-secondary)' }}
            title="Toggle Shuffle"
          >
            <Shuffle size={18} />
          </button>
          <button className="control-btn" onClick={handlePrevClick} disabled={!onPrev}><SkipBack size={20} fill="currentColor" /></button>
          <button className="control-btn play-btn" onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" style={{marginLeft: '2px'}} />}
          </button>
          <button className="control-btn" onClick={handleNextClick} disabled={!onNext}><SkipForward size={20} fill="currentColor" /></button>
        </div>
        
        <div className="progress-container">
          <span>{formatTime(currentTime)}</span>
          <div className="progress-track" onClick={handleProgressClick}>
            <div className="progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Right: Volume & Queue */}
      <div className="player-right">
        <button 
          className="control-btn" 
          onClick={onQueueClick} 
          style={{ marginRight: '1rem' }}
          title="View Queue"
        >
          <ListVideo size={20} fill="currentColor" />
        </button>
        <Volume2 size={20} color="var(--text-secondary)" />
        <div className="volume-container">
          <div className="volume-track" onClick={handleVolumeClick}>
            <div className="volume-fill" style={{ width: `${masterVolume * 100}%` }}></div>
          </div>
        </div>
      </div>
    </div>
  );
}
