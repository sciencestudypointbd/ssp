import React, { useCallback, useEffect, useId, useRef, useState } from 'react';

const FRAME_W = 300;
const FRAME_H = 350;
const DEFAULT_MAX_BYTES = 51200; // 50 KB
const MIN_W = 120;
const MIN_H = 140;
const MAX_RESIZE_ATTEMPTS = 10;
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Could not encode cropped image.'));
        }
      },
      'image/jpeg',
      quality
    );
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read cropped image.'));
    reader.readAsDataURL(blob);
  });
}

function clampOffset(offset, natW, natH, zoom) {
  if (!natW || !natH) return { x: 0, y: 0 };
  const baseScale = Math.max(FRAME_W / natW, FRAME_H / natH);
  const scale = baseScale * zoom;
  const dispW = natW * scale;
  const dispH = natH * scale;
  const maxX = Math.max(0, (dispW - FRAME_W) / 2);
  const maxY = Math.max(0, (dispH - FRAME_H) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

function renderCroppedCanvas(img, natW, natH, offset, zoom, targetW, targetH) {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  // Fill white background so transparent PNG/WebP areas never turn black in JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const baseScale = Math.max(FRAME_W / natW, FRAME_H / natH);
  const scale = baseScale * zoom;
  const dispW = natW * scale;
  const dispH = natH * scale;
  const imgLeft = FRAME_W / 2 + offset.x - dispW / 2;
  const imgTop = FRAME_H / 2 + offset.y - dispH / 2;

  const rawSrcX = -imgLeft / scale;
  const rawSrcY = -imgTop / scale;
  const srcW = Math.min(natW, FRAME_W / scale);
  const srcH = Math.min(natH, FRAME_H / scale);
  const srcX = Math.min(Math.max(0, rawSrcX), Math.max(0, natW - srcW));
  const srcY = Math.min(Math.max(0, rawSrcY), Math.max(0, natH - srcH));

  ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, targetW, targetH);
  return canvas;
}

/**
 * Modular 300x350 manual photo cropper with strict <= 50 KB JPEG compression.
 *
 * Props:
 * - onCropped: ({ file, blob, dataUrl, sizeKB, withinLimit, width, height, bytes }) => void
 * - label?: string
 * - initialPreview?: string
 * - fileNamePrefix?: string
 * - maxBytes?: number (default 51200)
 * - className?: string
 */
export default function PhotoCropper50KB({
  onCropped,
  label = 'Student Photo (300×350, Max 50 KB)',
  initialPreview = '',
  fileNamePrefix = 'ssp_photo',
  maxBytes = DEFAULT_MAX_BYTES,
  className = '',
}) {
  const zoomInputId = useId();
  const inputRef = useRef(null);
  const imgRef = useRef(null);
  const objectUrlRef = useRef('');
  const dragRef = useRef(null);

  const [sourceUrl, setSourceUrl] = useState('');
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [showGuide, setShowGuide] = useState(true);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [lockedQuality, setLockedQuality] = useState(null);
  const [wasResized, setWasResized] = useState(false);

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = '';
      }
    };
  }, []);

  const loadImageFile = useCallback((file) => {
    setError('');
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('শুধুমাত্র PNG, JPEG অথবা WebP ছবি সিলেক্ট করুন।');
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      objectUrlRef.current = nextUrl;
      imgRef.current = probe;
      setSourceUrl(nextUrl);
      setNaturalSize({ w: probe.naturalWidth, h: probe.naturalHeight });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setResult(null);
      setLockedQuality(null);
      setWasResized(false);
    };
    probe.onerror = () => {
      URL.revokeObjectURL(nextUrl);
      setError('ছবিটি লোড করা যায়নি। অন্য একটি ছবি চেষ্টা করুন।');
    };
    probe.src = nextUrl;
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    loadImageFile(file);
    // Reset input value so selecting the same file again still triggers onChange
    e.target.value = '';
  };

  const handleZoomChange = (e) => {
    const nextZoom = Math.min(3, Math.max(1, parseFloat(e.target.value) || 1));
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev, naturalSize.w, naturalSize.h, nextZoom));
  };

  const handleResetView = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e) => {
    if (!sourceUrl || !naturalSize.w) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    setOffset(
      clampOffset(
        { x: drag.originX + dx, y: drag.originY + dy },
        naturalSize.w,
        naturalSize.h,
        zoom
      )
    );
  };

  const handlePointerUp = (e) => {
    const drag = dragRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      try {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore if capture was already released
      }
      dragRef.current = null;
      setIsDragging(false);
    }
  };

  const handleCropAndLock = async () => {
    if (!imgRef.current || !naturalSize.w || !naturalSize.h) {
      setError('প্রথমে একটি ছবি নির্বাচন করুন।');
      return;
    }

    setProcessing(true);
    setError('');

    try {
      const safeOffset = clampOffset(offset, naturalSize.w, naturalSize.h, zoom);
      let targetW = FRAME_W;
      let targetH = FRAME_H;
      let bestBlob = null;
      let bestQuality = 0.85;
      let resized = false;

      // Step 1: Encode at 300x350 stepping JPEG quality from 0.85 down to 0.12 (step 0.07)
      const fullCanvas = renderCroppedCanvas(
        imgRef.current,
        naturalSize.w,
        naturalSize.h,
        safeOffset,
        zoom,
        FRAME_W,
        FRAME_H
      );

      for (let q = 0.85; q >= 0.119; q = Number((q - 0.07).toFixed(2))) {
        const clampedQ = Math.max(0.12, q);
        const blob = await canvasToJpegBlob(fullCanvas, clampedQ);
        bestBlob = blob;
        bestQuality = clampedQ;
        if (blob.size <= maxBytes) break;
        if (clampedQ <= 0.12) break;
      }

      // Step 2: If still > 50 KB, step down dimensions (x0.85, min 120x140, up to 10 attempts) at quality 0.65
      if (bestBlob && bestBlob.size > maxBytes) {
        let w = FRAME_W;
        let h = FRAME_H;

        for (let attempt = 0; attempt < MAX_RESIZE_ATTEMPTS; attempt++) {
          const nextW = Math.max(MIN_W, Math.round(w * 0.85));
          const nextH = Math.max(MIN_H, Math.round(h * 0.85));
          w = nextW;
          h = nextH;
          resized = true;
          targetW = w;
          targetH = h;

          const scaledCanvas = renderCroppedCanvas(
            imgRef.current,
            naturalSize.w,
            naturalSize.h,
            safeOffset,
            zoom,
            w,
            h
          );

          const blob = await canvasToJpegBlob(scaledCanvas, 0.65);
          bestBlob = blob;
          bestQuality = 0.65;
          if (blob.size <= maxBytes) break;

          // Safety fallback if we already hit the 120x140 floor and are still over 50 KB
          if (w === MIN_W && h === MIN_H) {
            for (let q = 0.55; q >= 0.12; q = Number((q - 0.1).toFixed(2))) {
              const fbBlob = await canvasToJpegBlob(scaledCanvas, q);
              bestBlob = fbBlob;
              bestQuality = q;
              if (fbBlob.size <= maxBytes) break;
            }
            break;
          }
        }
      }

      if (!bestBlob) {
        throw new Error('Could not generate cropped image.');
      }

      const dataUrl = await blobToDataUrl(bestBlob);
      const bytes = bestBlob.size;
      const sizeKB = Number((bytes / 1024).toFixed(2));
      const withinLimit = bytes <= maxBytes;
      const cleanPrefix = (fileNamePrefix || 'ssp_photo').replace(/[^a-zA-Z0-9_-]/g, '_');
      const file = new File([bestBlob], `${cleanPrefix}_${targetW}x${targetH}.jpg`, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });

      const payload = {
        file,
        blob: bestBlob,
        dataUrl,
        sizeKB,
        withinLimit,
        width: targetW,
        height: targetH,
        bytes,
      };

      setResult(payload);
      setLockedQuality(bestQuality);
      setWasResized(resized);

      if (typeof onCropped === 'function') {
        onCropped(payload);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ছবি প্রসেস করতে সমস্যা হয়েছে।');
    } finally {
      setProcessing(false);
    }
  };

  const handleClear = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = '';
    }
    imgRef.current = null;
    setSourceUrl('');
    setNaturalSize({ w: 0, h: 0 });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setResult(null);
    setLockedQuality(null);
    setWasResized(false);
    setError('');
  };

  const baseScale =
    naturalSize.w && naturalSize.h
      ? Math.max(FRAME_W / naturalSize.w, FRAME_H / naturalSize.h)
      : 1;
  const displayW = naturalSize.w * baseScale * zoom;
  const displayH = naturalSize.h * baseScale * zoom;
  const imgLeft = FRAME_W / 2 + offset.x - displayW / 2;
  const imgTop = FRAME_H / 2 + offset.y - displayH / 2;
  const maxKB = Math.round(maxBytes / 1024);

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-[#0B192C] sm:text-base">{label}</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            PNG, JPEG বা WebP ছবি আপলোড করে ড্র্যাগ ও জুম করে মুখ সঠিকভাবে ফ্রেমে বসান।
          </p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B192C] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#132947]"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          {sourceUrl ? 'Change Photo' : 'Select Photo'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Main Content */}
      <div className="flex flex-col items-center gap-5 md:flex-row md:items-start">
        {/* Fixed 300x350 Crop Frame */}
        <div className="flex flex-col items-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              width: FRAME_W,
              height: FRAME_H,
              touchAction: 'none',
            }}
            className={`relative select-none overflow-hidden rounded-xl border-2 bg-slate-50 ${
              sourceUrl
                ? isDragging
                  ? 'cursor-grabbing border-[#C59B27]'
                  : 'cursor-grab border-[#0B192C]/40'
                : 'border-dashed border-slate-300'
            }`}
            aria-label="300 by 350 pixel photo crop frame"
          >
            {sourceUrl ? (
              <>
                <img
                  src={sourceUrl}
                  alt="Crop preview"
                  draggable={false}
                  style={{
                    position: 'absolute',
                    left: `${imgLeft}px`,
                    top: `${imgTop}px`,
                    width: `${displayW}px`,
                    height: `${displayH}px`,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    pointerEvents: 'none',
                    userSelect: 'none',
                  }}
                />
                {showGuide && (
                  <div className="pointer-events-none absolute inset-0">
                    {/* Subtle rule-of-thirds grid */}
                    <div className="absolute inset-x-0 top-1/3 border-t border-white/40" />
                    <div className="absolute inset-x-0 top-2/3 border-t border-white/40" />
                    <div className="absolute inset-y-0 left-1/3 border-l border-white/40" />
                    <div className="absolute inset-y-0 left-2/3 border-l border-white/40" />
                    {/* Face positioning oval guide */}
                    <div
                      className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#C59B27]/90 shadow-[0_0_0_1px_rgba(11,25,44,0.2)]"
                      style={{ width: 170, height: 220 }}
                    />
                  </div>
                )}
                <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[#0B192C]/75 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                  Drag to align face • 300×350
                </div>
              </>
            ) : initialPreview ? (
              <div className="relative h-full w-full">
                <img
                  src={initialPreview}
                  alt="Current saved photo"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B192C]/80 to-transparent p-3 text-center text-[11px] font-medium text-white">
                  Current photo • Click “Select Photo” to replace
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 px-6 text-center text-slate-500 transition hover:bg-[#FAF8F3] hover:text-[#0B192C]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C59B27]/30 bg-[#FAF8F3] text-[#C59B27]">
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="3" />
                    <circle cx="12" cy="10" r="3" />
                    <path d="M7 20c1.2-2.6 3-4 5-4s3.8 1.4 5 4" />
                  </svg>
                </div>
                <span className="text-xs font-semibold text-[#0B192C]">
                  Click to upload photo
                </span>
                <span className="text-[11px] text-slate-400">
                  Frame: 300×350 px • Output: Max {maxKB} KB
                </span>
              </button>
            )}
          </div>

          {/* Controls below frame */}
          {sourceUrl && (
            <div className="mt-3 w-full space-y-2.5" style={{ width: FRAME_W }}>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <label htmlFor={zoomInputId}>Zoom</label>
                <span className="font-semibold text-[#0B192C]">{zoom.toFixed(2)}×</span>
              </div>
              <input
                id={zoomInputId}
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={zoom}
                onChange={handleZoomChange}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#0B192C]"
              />
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-600 transition hover:border-[#C59B27]/50 hover:text-[#0B192C]"
                >
                  {showGuide ? 'Hide Guide' : 'Show Guide'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetView}
                    className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-600 transition hover:border-slate-300 hover:text-[#0B192C]"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="cursor-pointer rounded-lg border border-red-200 px-2.5 py-1 font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCropAndLock}
                disabled={processing}
                className="w-full cursor-pointer rounded-xl bg-[#C59B27] px-4 py-2.5 text-xs font-bold text-[#0B192C] shadow-sm transition hover:bg-[#b58d21] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {processing ? 'Compressing (≤ 50 KB)…' : 'Crop & Lock (Max 50 KB)'}
              </button>
            </div>
          )}
        </div>

        {/* Live Output Preview & Size Status */}
        <div className="w-full flex-1 space-y-3">
          <div className="rounded-xl border border-slate-200 bg-[#FAF8F3]/70 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#0B192C]">
                Final Output Preview
              </span>
              {result && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    result.withinLimit
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {result.withinLimit ? 'Ready (≤ 50 KB)' : 'Over 50 KB'}
                </span>
              )}
            </div>

            {result ? (
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                <div className="shrink-0 overflow-hidden rounded-lg border border-[#C59B27]/40 bg-white p-1 shadow-sm">
                  <img
                    src={result.dataUrl}
                    alt="Final cropped output"
                    className="h-[140px] w-[120px] rounded object-cover"
                  />
                </div>
                <div className="w-full space-y-1.5 text-xs text-slate-700">
                  <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 border border-slate-100">
                    <span className="text-slate-500">File Size</span>
                    <span
                      className={`font-bold ${
                        result.withinLimit ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {result.sizeKB.toFixed(2)} KB / {maxKB} KB
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 border border-slate-100">
                    <span className="text-slate-500">Dimensions</span>
                    <span className="font-semibold text-[#0B192C]">
                      {result.width} × {result.height} px
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 border border-slate-100">
                    <span className="text-slate-500">Format</span>
                    <span className="font-semibold text-[#0B192C]">
                      JPEG{lockedQuality ? ` (q=${lockedQuality.toFixed(2)})` : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 border border-slate-100">
                    <span className="text-slate-500">Bytes</span>
                    <span className="font-mono text-[11px] text-slate-600">
                      {result.bytes.toLocaleString()} B
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[120px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white px-4 py-6 text-center">
                <p className="text-xs font-medium text-slate-600">
                  এখনও কোনো ছবি লক করা হয়নি।
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  ছবি সিলেক্ট করে মুখ ফ্রেমে বসান এবং “Crop &amp; Lock (Max 50 KB)” বাটনে ক্লিক করুন।
                </p>
              </div>
            )}

            {result && wasResized && (
              <p className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-800">
                নোট: ৫০ KB সীমার মধ্যে রাখতে ছবির ডাইমেনশন স্বয়ংক্রিয়ভাবে{' '}
                <strong>
                  {result.width}×{result.height} px
                </strong>{' '}
                করা হয়েছে।
              </p>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
            <strong className="text-slate-700">টিপস:</strong> পরিষ্কার ও উজ্জ্বল ব্যাকগ্রাউন্ডের ছবি ব্যবহার
            করুন এবং মাথার ওপরে সামান্য ফাঁকা জায়গা রাখুন। আউটপুট স্বয়ংক্রিয়ভাবে সাদা ব্যাকগ্রাউন্ডসহ
            সর্বোচ্চ {maxKB} KB JPEG হিসেবে প্রস্তুত হবে।
          </div>
        </div>
      </div>
    </div>
  );
}
