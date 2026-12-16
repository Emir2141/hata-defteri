import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, PenLine } from 'lucide-react';
import { uploadYksOcr } from '../../api/client';
import type { OcrUploadResponse } from '../../types';

interface PhotoUploadCardProps {
  onOcrSuccess: (result: OcrUploadResponse, previewUrl: string) => void;
  onSwitchToManual: () => void;
}

export const PhotoUploadCard: React.FC<PhotoUploadCardProps> = ({
  onOcrSuccess,
  onSwitchToManual,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setLocalPreview(objectUrl);
    setUploading(true);
    setError(null);

    try {
      const result = await uploadYksOcr(file);
      onOcrSuccess(result, objectUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Fotoğraf okunamadı. Elle yazarak devam edebilirsiniz.'
      );
    } finally {
      setUploading(false);
      // Aynı dosya tekrar seçilebilsin diye input sıfırlanır
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white sm:text-base">
            <Camera className="h-4 w-4 shrink-0 text-emerald-400" />
            Soru Fotoğrafı Yükle (OCR)
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Telefondan çek veya galeriden seç; metin ve formüller otomatik çıkarılsın.
          </p>
        </div>

        <button
          type="button"
          onClick={onSwitchToManual}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
        >
          <PenLine className="h-3.5 w-3.5" />
          Soruyu Elle Yaz
        </button>
      </div>

      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/70 px-4 py-6 text-center transition hover:border-emerald-500/60 hover:bg-slate-900/90">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          disabled={uploading}
          className="sr-only"
        />

        {uploading ? (
          <>
            <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
            <span className="text-sm font-medium text-emerald-300">
              Soru fotoğrafı okunuyor...
            </span>
          </>
        ) : (
          <>
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <ImagePlus className="h-5 w-5" />
            </div>
            <span className="text-sm font-medium text-slate-200">
              Fotoğraf Çek veya Dosya Seç
            </span>
            <span className="text-xs text-slate-400">PNG, JPG, WEBP desteklenir</span>
          </>
        )}
      </label>

      {localPreview && (
        <div className="mt-3 overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
          <img
            src={localPreview}
            alt="Yüklenen soru önizlemesi"
            className="max-h-52 w-full object-contain"
          />
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}
    </div>
  );
};
