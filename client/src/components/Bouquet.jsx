import { memo, useId } from 'react';
import { bouquetSVG, thumb } from '../lib/flowers.js';

/** Gambar buket dari data rancangan. */
export const Bouquet = memo(function Bouquet({ design, anim = false, className = '' }) {
  const pre = 'b' + useId().replace(/[^a-z0-9]/gi, '');
  return <span className={className} style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: bouquetSVG(design, pre, { anim }) }} />;
});

/** Gambar satu bunga. */
export const Flower = memo(function Flower({ id }) {
  return <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: thumb(id) }} />;
});
