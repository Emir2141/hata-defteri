import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Laptop,
  QrCode,
  Share2,
  Smartphone,
  Wifi,
} from 'lucide-react';
import { getNetworkInfo } from '../../api/client';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import type { NetworkInfoResponse } from '../../types';

export const ShareInstallPanel: React.FC = () => {
  const { canInstall, isInstalled, isIos, promptInstall } = usePwaInstall();
  const [netInfo, setNetInfo] = useState<NetworkInfoResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    getNetworkInfo()
      .then((data) => {
        if (active) setNetInfo(data);
      })
      .catch(() => {
        // Ağ bilgisi alınamazsa mevcut tarayıcı adresi kullanılır
      });
    return () => {
      active = false;
    };
  }, []);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'http://localhost:8000';
    const host = window.location.hostname;
    const port = window.location.port || (netInfo?.port ? String(netInfo.port) : '8000');
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';
    if (isLocalHost && netInfo?.local_ip && netInfo.local_ip !== '127.0.0.1') {
      return `http://${netInfo.local_ip}:${port}`;
    }
    return window.location.origin;
  }, [netInfo]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(shareUrl, {
      width: 220,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url: string) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Kopyalama desteklenmiyorsa sessizce geç
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) {
      await handleCopy();
      return;
    }
    try {
      await navigator.share({
        title: 'Hata Defteri — Sokratik Öğrenme Koçu',
        text: 'YKS ve kodlama hatalarını Sokratik koçla çözmek için Hata Defteri uygulamasına katıl:',
        url: shareUrl,
      });
    } catch {
      // Kullanıcı paylaşımı iptal edebilir
    }
  };

  return (
    <section
      id="paylas-yukle"
      className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/30 p-4 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-white sm:text-lg">
            <QrCode className="h-5 w-5 text-indigo-400" />
            Telefona İndir &amp; Arkadaşla Paylaş
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
            Aynı Wi-Fi ağındaki telefonunla QR kodu okut veya bağlantıyı arkadaşlarına gönder;
            herkes kendi şifresiz profiliyle uygulamayı telefonuna/PC&apos;sine kurabilir.
          </p>
        </div>

        {canInstall && (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500"
          >
            <Download className="h-4 w-4" />
            Bu Cihaza Uygulama Olarak Yükle
          </button>
        )}

        {isInstalled && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
            <Check className="h-3.5 w-3.5" />
            Uygulama Olarak Kurulu
          </span>
        )}
      </div>

      {/* QR Kod ve Bağlantı Kutusu */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-950/80 p-4 md:col-span-4">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Hata Defteri QR Bağlantı Kodu"
              className="h-40 w-40 rounded-xl bg-white p-1.5 shadow-md"
            />
          ) : (
            <div className="flex h-40 w-40 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-xs text-slate-400">
              QR hazırlanıyor...
            </div>
          )}
          <span className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
            <Wifi className="h-3.5 w-3.5 text-indigo-400" />
            Telefon kamerasıyla okut
          </span>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-4 md:col-span-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Paylaşılabilir Bağlantı
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5">
              <code className="min-w-0 flex-1 break-all text-xs font-semibold text-indigo-300 sm:text-sm">
                {shareUrl}
              </code>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {shareUrl.startsWith('https://') ? (
                <>
                  Bu canlı HTTPS bağlantısını arkadaşlarına gönderebilir veya QR kodu okutup
                  telefonuna uygulama olarak yükleyebilirsin.
                </>
              ) : (
                <>
                  Bilgisayarda <code className="text-slate-200">baslat.bat</code> çalıştırdıysan
                  aynı Wi-Fi ağındaki telefonlar yukarıdaki adresten doğrudan bağlanır. İnternetten
                  paylaşmak için projedeki{' '}
                  <code className="text-slate-200">hata-defteri-paylasim.zip</code> paketini
                  gönderebilir veya buluta yükleyebilirsin.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-indigo-500 hover:bg-slate-800 sm:flex-initial"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-indigo-400" />
                  Bağlantıyı Kopyala
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 sm:flex-initial"
            >
              <Share2 className="h-4 w-4" />
              Arkadaşla Paylaş
            </button>
          </div>
        </div>
      </div>

      {/* Cihaza Göre Kurulum Adımları */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div
          className={`rounded-xl border p-3.5 ${
            !isIos
              ? 'border-emerald-500/30 bg-slate-950/80'
              : 'border-slate-800 bg-slate-950/60'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Smartphone className="h-4 w-4 text-emerald-400" />
            Android (Chrome)
          </div>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-xs leading-relaxed text-slate-300">
            <li>Yukarıdaki adresi Chrome ile aç.</li>
            <li>Sağ üstteki <strong>⋮ Menü</strong> simgesine dokun.</li>
            <li>
              <strong>&quot;Uygulamayı yükle&quot;</strong> veya{' '}
              <strong>&quot;Ana ekrana ekle&quot;</strong> seç.
            </li>
          </ol>
        </div>

        <div
          className={`rounded-xl border p-3.5 ${
            isIos
              ? 'border-indigo-500/40 bg-slate-950/80'
              : 'border-slate-800 bg-slate-950/60'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Smartphone className="h-4 w-4 text-indigo-400" />
            iPhone / iPad (Safari)
          </div>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-xs leading-relaxed text-slate-300">
            <li>Bağlantıyı mutlaka <strong>Safari</strong> ile aç.</li>
            <li>
              Alt ortadaki <strong>Paylaş</strong> (yukarı ok) simgesine bas.
            </li>
            <li>
              <strong>&quot;Ana Ekrana Ekle&quot;</strong> seçeneğine dokun.
            </li>
          </ol>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Laptop className="h-4 w-4 text-amber-400" />
            Bilgisayar (PC / Mac)
          </div>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-xs leading-relaxed text-slate-300">
            <li>
              Klasörde <code className="text-slate-100">baslat.bat</code> (Mac/Linux:{' '}
              <code className="text-slate-100">baslat.sh</code>) çalıştır.
            </li>
            <li>Chrome/Edge adres çubuğundaki yükle simgesine tıkla.</li>
            <li>Masaüstü uygulaması olarak tek tıkla aç.</li>
          </ol>
        </div>
      </div>
    </section>
  );
};
