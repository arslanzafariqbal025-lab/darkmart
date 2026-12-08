import { useMemo, useRef } from 'react';
import { Download } from 'lucide-react';

interface QrCodeMatrixProps {
  value: string;
  label: string;
  imageUrl?: string;
}

/**
 * Displays the admin's uploaded/hosted QR image when configured, or renders a crisp
 * deterministic QR matrix fallback ready to download/save until admin replaces it.
 */
export function QrCodeMatrix({ value, label, imageUrl }: QrCodeMatrixProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const cells = useMemo(() => {
    const size = 21;
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || center;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let seed = 2166136261;
    for (let i = 0; i < value.length; i++) {
      seed ^= value.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= size - 8;
        const inBottomLeft = r >= size - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        seed ^= r * 31 + c * 17;
        seed = Math.imul(seed, 16777619);
        grid[r][c] = (seed >>> 28) % 2 === 0;
      }
    }
    return grid;
  }, [value]);

  const handleDownload = () => {
    if (imageUrl) {
      const a = document.createElement('a');
      a.href = imageUrl;
      a.download = `${label.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_qr.png`;
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    if (!svgRef.current) return;
    const serialized = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${label.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_qr.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="bg-white p-3.5 rounded-xl border border-white/15 shadow-lg">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={`${label} payment QR code`}
            referrerPolicy="no-referrer"
            className="w-44 h-44 object-contain"
          />
        ) : (
          <svg
            ref={svgRef}
            viewBox="0 0 21 21"
            className="w-44 h-44"
            shapeRendering="crispEdges"
            role="img"
            aria-label={`${label} reference QR code`}
          >
            <rect width="21" height="21" fill="#FFFFFF" />
            {cells.map((row, r) =>
              row.map((on, c) =>
                on ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#090A0D" /> : null
              )
            )}
          </svg>
        )}
      </div>
      {!imageUrl && (
        <p className="text-[11px] text-[#8E93A0] mt-2 text-center">
          Reference QR · Admin can upload official QR in Admin Panel
        </p>
      )}
      <button
        type="button"
        onClick={handleDownload}
        className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#EEF2F6] hover:border-[var(--accent)] hover:text-[var(--accent-light)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        Save QR Code
      </button>
    </div>
  );
}
