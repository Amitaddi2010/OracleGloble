import React, { useState } from 'react';
import type { ClassicalPlanet } from '../data/planets';
import { birthTimeLabel } from '../engine/birthTime';
import type { BirthInput, RankedThemeResult } from '../engine/types';

interface PosterExportProps {
  birthInput: BirthInput;
  rankedThemes: RankedThemeResult[];
  planet: ClassicalPlanet;
  shareUrlBuilder: () => string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Exports a crisp 1080×1350 editorial PNG atlas card purely on-device via Canvas,
 * plus an opt-in shareable URL hash copier.
 */
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const PosterExport: React.FC<PosterExportProps> = ({
  birthInput,
  rankedThemes,
  planet,
  shareUrlBuilder,
}) => {
  const [status, setStatus] = useState<string | null>(null);

  const handleDownloadPoster = async () => {
    try {
      setStatus('Rendering poster…');
      const W = 1080;
      const H = 1350;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      // Iridescent header wash
      const grad = ctx.createLinearGradient(0, 0, W, 560);
      grad.addColorStop(0, '#3a4d3f');
      grad.addColorStop(0.5, '#8a5a18');
      grad.addColorStop(1, '#581b15');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, 560);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, 0, W, 560);

      // Pure white paper lower field
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 560, W, H - 560);

      // Logo mark + wordmark
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(92, 92, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.translate(92, 92);
      ctx.rotate((-24 * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(92, 92, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '400 26px Inter, Arial, sans-serif';
      ctx.fillText('oracle globe', 132, 101);

      // Pill badge
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(760, 70, 252, 42, 21);
      ctx.stroke();
      ctx.font = '400 13px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FOR REFLECTION', 886, 96);
      ctx.textAlign = 'left';

      // Display Title & Date
      const dateStr = `${birthInput.day} ${MONTHS[birthInput.month - 1]} ${birthInput.year}${birthInput.time ? ` · ${birthTimeLabel(birthInput)}` : ''}`;
      ctx.font = '300 92px Inter, Arial, sans-serif';
      ctx.fillText('Oracle Globe', 68, 300);
      ctx.font = '300 28px Inter, Arial, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillText(dateStr, 72, 360);
      ctx.fillText(`Planet of the day: ${planet.name} (${planet.sanskrit})`, 72, 405);

      // Draw planet image inside upper right
      try {
        const pImg = await loadImage(planet.image);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(pImg, 690, 185, 320, 320);
        ctx.restore();
      } catch {
        // Proceed without image if load fails
      }

      // Rankings on pure white lower field
      ctx.fillStyle = '#000000';
      ctx.font = '300 44px Inter, Arial, sans-serif';
      ctx.fillText('My main themes', 68, 660);
      ctx.fillStyle = '#6d6d6d';
      ctx.font = '400 18px Inter, Arial, sans-serif';
      ctx.fillText('How strongly six traditions agree on each theme. For reflection, not prediction.', 68, 698);

      let y = 768;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(68, y - 34);
      ctx.lineTo(W - 68, y - 34);
      ctx.stroke();

      for (const rt of rankedThemes) {
        ctx.fillStyle = '#6d6d6d';
        ctx.font = '400 18px Inter, Arial, sans-serif';
        ctx.fillText(`0${rt.rank}`, 68, y + 8);

        ctx.fillStyle = '#000000';
        ctx.font = '300 38px Inter, Arial, sans-serif';
        ctx.fillText(rt.theme.label, 130, y + 12);

        // Bar
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(460, y - 4, 410, 4);
        ctx.fillStyle = '#000000';
        ctx.fillRect(460, y - 4, (410 * rt.score) / 100, 4);

        ctx.textAlign = 'right';
        ctx.font = '300 42px Inter, Arial, sans-serif';
        ctx.fillText(String(rt.score), W - 68, y + 14);
        ctx.textAlign = 'left';

        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(68, y + 36);
        ctx.lineTo(W - 68, y + 36);
        ctx.stroke();
        y += 88;
      }

      // Footer credit
      ctx.fillStyle = '#6d6d6d';
      ctx.font = '400 17px Inter, Arial, sans-serif';
      ctx.fillText('Created by Prachi Singh Shekhawat · Designed and developed by Amit Raj Saraswat', 68, H - 72);
      ctx.fillText('Generated in your browser', 68, H - 42);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `oracle-globe-${birthInput.year}-${String(birthInput.month).padStart(2, '0')}-${String(birthInput.day).padStart(2, '0')}.png`;
      a.click();
      setStatus('Saved to your downloads.');
    } catch {
      setStatus('The picture could not be made in this browser.');
    }
  };

  const handleCopyShareLink = async () => {
    const shareUrl = shareUrlBuilder();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus('Link copied. It includes the birth details shown here.');
    } catch {
      window.history.replaceState(null, '', shareUrl);
      setStatus('The link is now in the address bar. It includes the birth details shown here.');
    }
  };

  return (
    <div className="poster-bar">
      <button type="button" className="ghost-pill ghost-pill-light" onClick={handleDownloadPoster}>
        Save as a picture
      </button>
      <button type="button" className="ghost-pill ghost-pill-light" onClick={handleCopyShareLink}>
        Copy a link
      </button>
      {status && (
        <span className="poster-status" role="status" aria-live="polite">
          {status}
        </span>
      )}
    </div>
  );
};
