'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ProjectMediaItem } from '@/lib/db/types';

export function MediaLightbox({
  items,
  projectTitle,
}: {
  items: ProjectMediaItem[];
  projectTitle: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeIndex !== null && !dialog.open) {
      dialog.showModal();
    } else if (activeIndex === null && dialog.open) {
      dialog.close();
    }
  }, [activeIndex]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (activeIndex === null) return;
      if (e.key === 'ArrowRight') {
        setActiveIndex((idx) => (idx === null ? null : (idx + 1) % items.length));
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((idx) => (idx === null ? null : (idx - 1 + items.length) % items.length));
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, items.length]);

  if (items.length === 0) return null;

  const current = activeIndex !== null ? items[activeIndex] : null;

  return (
    <>
      <div className="case-gallery">
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            className="gallery-item"
            onClick={() => setActiveIndex(idx)}
            aria-label={`Inspect artifact ${idx + 1} of ${items.length}: ${item.alt_text}`}
          >
            <div className="gallery-item__frame">
              <img
                src={`/api/media/${item.media_id}`}
                alt={item.alt_text}
                width={1200}
                height={1500}
                loading="lazy"
              />
            </div>
            {item.caption && (
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)' }}>
                {item.caption}
              </span>
            )}
          </button>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        className="lightbox-dialog"
        aria-label={`${projectTitle} artifact viewer`}
        onClose={() => setActiveIndex(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setActiveIndex(null);
        }}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || activeIndex === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
          if (Math.abs(dx) > 45) {
            setActiveIndex((activeIndex + (dx < 0 ? 1 : -1) + items.length) % items.length);
          }
          touchStartX.current = null;
        }}
      >
        {current && activeIndex !== null && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-md)' }}>
              <div>
                <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>{projectTitle}</h3>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)' }}>
                  {current.caption || current.alt_text}
                </p>
              </div>
              <button
                type="button"
                className="btn btn--quiet btn--sm"
                onClick={() => setActiveIndex(null)}
                aria-label="Close lightbox"
              >
                <X size={16} />
                <span>Close</span>
              </button>
            </div>

            <div className="lightbox__stage">
              <button
                type="button"
                className="btn btn--quiet btn--sm"
                aria-label="Previous artifact"
                onClick={() => setActiveIndex((activeIndex - 1 + items.length) % items.length)}
              >
                <ChevronLeft size={18} />
              </button>

              <img
                className="lightbox__img"
                src={`/api/media/${current.media_id}`}
                alt={current.alt_text}
              />

              <button
                type="button"
                className="btn btn--quiet btn--sm"
                aria-label="Next artifact"
                onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
              <span className="num" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)' }}>
                Artifact {activeIndex + 1} of {items.length}
              </span>
              <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
                {items.map((thumb, idx) => (
                  <button
                    key={thumb.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Select artifact ${idx + 1}`}
                    style={{
                      width: 48,
                      height: 60,
                      padding: 0,
                      borderRadius: 4,
                      overflow: 'hidden',
                      border: idx === activeIndex ? '2px solid var(--color-accent)' : '1px solid var(--color-rule)',
                      cursor: 'pointer',
                      background: 'var(--color-paper-2)',
                    }}
                  >
                    <img
                      src={`/api/media/${thumb.media_id}`}
                      alt=""
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
