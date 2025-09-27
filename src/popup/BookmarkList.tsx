import React, { useRef, useEffect } from 'react';
import { Bookmark } from '../types/types';
import { BookmarkItem } from './BookmarkItem';

interface BookmarkListProps {
  bookmarks: Bookmark[];
  selectedBookmarks: string[];
  onSelectionChange: (ids: string[]) => void;
  onDelete: (id: string) => void;
  onShare: (id: string) => void;
}

export const BookmarkList: React.FC<BookmarkListProps> = ({
  bookmarks,
  selectedBookmarks,
  onSelectionChange,
  onDelete,
  onShare
}) => {
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = 
        selectedBookmarks.length > 0 && selectedBookmarks.length < bookmarks.length;
    }
  }, [selectedBookmarks, bookmarks.length]);

  const toggleSelectAll = () => {
    if (selectedBookmarks.length === bookmarks.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(bookmarks.map(b => b.id));
    }
  };

  const toggleBookmarkSelection = (id: string) => {
    const newSelection = selectedBookmarks.includes(id)
      ? selectedBookmarks.filter(selectedId => selectedId !== id)
      : [...selectedBookmarks, id];
    onSelectionChange(newSelection);
  };

  if (bookmarks.length === 0) {
    return <p>No bookmarks yet. Start by adding some products!</p>;
  }

  return (
    <div className="bookmark-list">
      <div className="list-header">
        <input
          ref={selectAllCheckboxRef}
          type="checkbox"
          checked={bookmarks.length > 0 && selectedBookmarks.length === bookmarks.length}
          onChange={toggleSelectAll}
        />
        <span>Select All</span>
      </div>
      
      {bookmarks.map(bookmark => (
        <BookmarkItem
          key={bookmark.id}
          bookmark={bookmark}
          isSelected={selectedBookmarks.includes(bookmark.id)}
          onToggleSelect={toggleBookmarkSelection}
          onDelete={onDelete}
          onShare={onShare}
        />
      ))}
    </div>
  );
};