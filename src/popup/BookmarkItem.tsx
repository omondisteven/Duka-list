import React from 'react';
import { Bookmark } from '../types/types';

interface BookmarkItemProps {
  bookmark: Bookmark;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onShare: (id: string) => void;
}

export const BookmarkItem: React.FC<BookmarkItemProps> = ({
  bookmark,
  isSelected,
  onToggleSelect,
  onDelete,
  onShare
}) => {
  return (
    <div className="bookmark-item" style={{ 
      border: '1px solid #ddd', 
      margin: '8px 0', 
      padding: '8px',
      display: 'flex',
      alignItems: 'center'
    }}>
      <input
        type="checkbox"
        checked={isSelected}
        onChange={() => onToggleSelect(bookmark.id)}
        style={{ marginRight: '8px' }}
      />
      
      {bookmark.imageUrl && (
        <img 
          src={bookmark.imageUrl} 
          alt={bookmark.name}
          style={{ width: '50px', height: '50px', objectFit: 'cover', marginRight: '8px' }}
        />
      )}
      
      <div style={{ flex: 1 }}>
        <h4 style={{ margin: 0 }}>{bookmark.name}</h4>
        <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
          {bookmark.domain} {bookmark.price && `- $${bookmark.price}`}
        </p>
        <div style={{ marginTop: '4px' }}>
          <button 
            onClick={() => window.open(bookmark.url, '_blank')}
            style={{ marginRight: '4px', fontSize: '12px' }}
          >
            Open
          </button>
          <button 
            onClick={() => onShare(bookmark.id)}
            style={{ marginRight: '4px', fontSize: '12px' }}
          >
            Share
          </button>
          <button 
            onClick={() => onDelete(bookmark.id)}
            style={{ fontSize: '12px', color: 'red' }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};