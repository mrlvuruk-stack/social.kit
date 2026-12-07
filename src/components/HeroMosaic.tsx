'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Pause, Play } from 'lucide-react';

export interface MosaicTile {
  mediaId: string;
  alt: string;
  slug: string;
  title: string;
}

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function HeroMosaic({ tiles }: { tiles: MosaicTile[] }) {
  const [pausedByUser, setPausedByUser] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  if (tiles.length === 0) return null;

  // Distribute tiles cleanly across 3 vertical columns and duplicate once for continuous vertical drift
  const columns: MosaicTile[][] = [[], [], []];
  tiles.forEach((t, idx) => {
    columns[idx % 3].push(t);
  });
  columns.forEach((col, i) => {
    if (col.length === 0) col.push(tiles[i % tiles.length]);
  });

  const isRunning = !pausedByUser && !hovered && !focused && !reducedMotion;

  return (
    <div
      className={`mosaic-shell ${isRunning ? 'is-running' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={() => setFocused(false)}
    >
      <div className="mosaic" aria-label="Selected SOLVARK case study previews">
        {columns.map((col, cIdx) => {
          const doubled = [...col, ...col];
          return (
            <div className="mosaic__col" key={cIdx}>
              {doubled.map((tile, tIdx) => (
                <Link
                  key={`${cIdx}-${tIdx}-${tile.mediaId}`}
                  href={`/portfolio/${tile.slug}`}
                  className="mosaic__tile"
                  aria-label={`Open ${tile.title} case study`}
                  tabIndex={tIdx >= col.length ? -1 : 0}
                >
                  <img
                    src={`/api/media/${tile.mediaId}`}
                    alt={tile.alt}
                    width={600}
                    height={750}
                    fetchPriority={cIdx < 2 && tIdx === 0 ? 'high' : 'auto'}
                  />
                </Link>
              ))}
            </div>
          );
        })}
      </div>

      {!reducedMotion && (
        <button
          type="button"
          className="btn btn--quiet btn--sm mosaic__toggle"
          onClick={() => setPausedByUser((p) => !p)}
          aria-pressed={pausedByUser}
          aria-label={pausedByUser ? 'Resume preview drift' : 'Pause preview drift'}
        >
          {pausedByUser ? <Play size={14} /> : <Pause size={14} />}
          <span>{pausedByUser ? 'Play' : 'Pause'}</span>
        </button>
      )}
    </div>
  );
}
