import { useState, type KeyboardEvent } from 'react';
import type { CarPhoto } from '../models/CarPhoto';

interface PhotoGalleryProps {
  photos: CarPhoto[];
  altText: string;
  canDelete: boolean;
  isDeleting: boolean;
  onDelete: (photo: CarPhoto) => void;
}

// Duży podgląd ze strzałkami i pasek miniatur pod nim.
// Backend zwraca zdjęcie główne jako pierwsze, więc startujemy od indeksu 0.
export default function PhotoGallery({
  photos,
  altText,
  canDelete,
  isDeleting,
  onDelete,
}: PhotoGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (photos.length === 0) {
    return (
      <div className="gallery-viewer gallery-empty rounded">
        Brak zdjęć
      </div>
    );
  }

  // Po usunięciu zdjęcia lista się skraca – indeks nie może wyjść poza nią.
  const index = Math.min(selectedIndex, photos.length - 1);
  const photo = photos[index];
  const hasMany = photos.length > 1;

  function show(nextIndex: number) {
    // Zawijanie: za ostatnim jest pierwsze, przed pierwszym ostatnie.
    setSelectedIndex((nextIndex + photos.length) % photos.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(index - 1);
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + 1);
    }
  }

  return (
    <div className="gallery">
      <div
        className="gallery-viewer rounded"
        tabIndex={hasMany ? 0 : undefined}
        aria-label="Galeria zdjęć – użyj strzałek, aby przełączać zdjęcia"
        onKeyDown={handleKeyDown}
      >
        <a href={photo.url} target="_blank" rel="noreferrer" title="Otwórz w pełnym rozmiarze">
          <img
            className="gallery-image"
            src={photo.url}
            alt={`${altText} – zdjęcie ${index + 1} z ${photos.length}`}
          />
        </a>

        {photo.isMain && (
          <span className="gallery-tag">★ Główne</span>
        )}

        {canDelete && (
          <button
            type="button"
            className="gallery-delete"
            disabled={isDeleting}
            onClick={() => onDelete(photo)}
          >
            Usuń zdjęcie
          </button>
        )}

        {hasMany && (
          <>
            <button
              type="button"
              className="gallery-arrow gallery-arrow-prev"
              aria-label="Poprzednie zdjęcie"
              onClick={() => show(index - 1)}
            >
              ‹
            </button>

            <button
              type="button"
              className="gallery-arrow gallery-arrow-next"
              aria-label="Następne zdjęcie"
              onClick={() => show(index + 1)}
            >
              ›
            </button>

            <span className="gallery-counter">
              {index + 1} / {photos.length}
            </span>
          </>
        )}
      </div>

      {hasMany && (
        <div className="gallery-thumbs" role="list">
          {photos.map((item, itemIndex) => (
            <button
              key={item.id}
              type="button"
              role="listitem"
              className={itemIndex === index ? 'gallery-thumb active' : 'gallery-thumb'}
              aria-label={`Pokaż zdjęcie ${itemIndex + 1}${item.isMain ? ' (główne)' : ''}`}
              aria-current={itemIndex === index}
              onClick={() => setSelectedIndex(itemIndex)}
            >
              <img src={item.url} alt="" loading="lazy" />

              {item.isMain && (
                <span className="gallery-thumb-star" aria-hidden="true">★</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
