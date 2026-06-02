import React, { useState } from 'react';

export default function PlaylistModal({ onClose, onSave, initialData }) {
  const [name, setName] = useState(initialData ? initialData.name : '');
  const [coverArt, setCoverArt] = useState(initialData ? (initialData.coverArt || '') : '');

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCoverArt(reader.result); // base64 string
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    if (name.trim()) {
      onSave({
        id: initialData ? initialData.id : Date.now().toString(),
        name: name.trim(),
        coverArt: coverArt,
        songs: initialData ? initialData.songs : []
      });
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h3 style={{ color: 'var(--text-primary)' }}>{initialData ? 'Edit Playlist' : 'Create Playlist'}</h3>
        
        <input 
          type="text" 
          placeholder="Playlist Name" 
          className="modal-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />

        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Cover Art (Optional)
          </label>
          <input 
            type="file" 
            accept="image/*" 
            onChange={handleImageUpload}
            style={{ color: 'var(--text-primary)' }}
          />
          {coverArt && (
            <img 
              src={coverArt} 
              alt="Preview" 
              style={{ width: '100px', height: '100px', objectFit: 'cover', marginTop: '1rem', borderRadius: '4px' }} 
            />
          )}
        </div>

        <div className="modal-actions">
          <button className="btn btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!name.trim()}>Save</button>
        </div>
      </div>
    </div>
  );
}
