import { useState, type KeyboardEvent } from 'react';
import type { CarPhoto } from '../models/CarPhoto';

// Ikona SVG zamiast znaku ‹ ›: tekstowy znak zależy od metryk czcionki
// i nie jest idealnie wyśrodkowany w okrągłym przycisku.
function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </svg>
  );
}

interface PhotoGalleryProps {
  photos: CarPhoto[];
  altText: string;
  canDelete: boolean;
  isDeleting: boolean;
  onDelete: (photo: CarPhoto) => void;
  isSettingMain: boolean;
  onSetMain: (photo: CarPhoto) => void;
}

// Duży podgląd ze strzałkami i pasek miniatur pod nim.
// Backend zwraca zdjęcie główne jako pierwsze, więc startujemy od indeksu 0.
export default function PhotoGallery({
  photos,
  altText,
  canDelete,
  isDeleting,
  onDelete,
  isSettingMain,
  onSetMain,
}: PhotoGalleryProps) {
  // Zapamiętujemy id, nie indeks: po zmianie zdjęcia głównego backend
  // zwraca je jako pierwsze, a podgląd ma zostać na tym samym zdjęciu.
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (photos.length === 0) {
    return (
      <div className="gallery-viewer gallery-empty rounded">
        Brak zdjęć
      </div>
    );
  }

  // Brak wyboru albo usunięte zdjęcie: pokazujemy pierwsze (główne).
  const index = Math.max(
    photos.findIndex((item) => item.id === selectedId),
    0,
  );
  const photo = photos[index];
  const hasMany = photos.length > 1;

  function show(nextIndex: number) {
    // Zawijanie: za ostatnim jest pierwsze, przed pierwszym ostatnie.
    setSelectedId(photos[(nextIndex + photos.length) % photos.length].id);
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

        <div className="gallery-actions">
          {!photo.isMain && (
            <button
              type="button"
              className="gallery-action"
              disabled={isSettingMain}
              onClick={() => onSetMain(photo)}
            >
              {isSettingMain ? 'Zapisywanie...' : '★ Ustaw jako główne'}
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              className="gallery-action gallery-action-danger"
              disabled={isDeleting}
              onClick={() => onDelete(photo)}
            >
              Usuń zdjęcie
            </button>
          )}
        </div>

        {hasMany && (
          <>
            <button
              type="button"
              className="gallery-arrow gallery-arrow-prev"
              aria-label="Poprzednie zdjęcie"
              onClick={() => show(index - 1)}
            >
              <Chevron direction="left" />
            </button>

            <button
              type="button"
              className="gallery-arrow gallery-arrow-next"
              aria-label="Następne zdjęcie"
              onClick={() => show(index + 1)}
            >
              <Chevron direction="right" />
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
              onClick={() => setSelectedId(item.id)}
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
