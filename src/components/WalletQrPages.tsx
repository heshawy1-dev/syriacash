import React, { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  Copy,
  Download,
  Flashlight,
  ImageUp,
  Info,
  QrCode,
  RefreshCw,
  ScanLine,
  Share2,
  X,
} from 'lucide-react';
import {
  WalletAccount,
  WalletStoreState,
  buildSyriaCashWalletQr,
  validateScannedWalletQr,
} from '../lib/walletState';
import { decodeQrImageFile } from '../lib/qrDecoder';
import { VerifiedBadge } from './VerifiedBadge';
import { WalletLogo } from './WalletLogo';

/* ================================================================
   1. Personal Wallet QR View (رمز محفظتي QR)
   ================================================================ */
interface WalletQrViewProps {
  user: WalletAccount;
  onBack: () => void;
  onNotify: (message: string) => void;
}

export const WalletQrView: React.FC<WalletQrViewProps> = ({
  user,
  onBack,
  onNotify,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareSheetOpen, setShareSheetOpen] = useState(false);

  const payload = buildSyriaCashWalletQr(user.walletNumber);
  const shareText = `محفظة سوريا كاش — ${user.displayName}\nرقم المحفظة: ${user.walletNumber}\nرمز QR: ${payload}`;

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(payload, {
      width: 480,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#003D28',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
          setQrError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrError('تعذر توليد رمز QR حالياً.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [payload]);

  const handleCopyWallet = async () => {
    try {
      await navigator.clipboard.writeText(user.walletNumber);
    } catch {
      // Fallback notification still shows wallet number
    }
    setCopied(true);
    onNotify('تم نسخ رقم المحفظة');
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `syriacash-${user.walletNumber.toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('تم حفظ صورة رمز QR');
  };

  const handleShareToPlatforms = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        if (qrDataUrl && typeof fetch !== 'undefined') {
          const res = await fetch(qrDataUrl);
          const blob = await res.blob();
          const file = new File(
            [blob],
            `syriacash-${user.walletNumber.toLowerCase()}.png`,
            { type: 'image/png' }
          );
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'محفظة سوريا كاش',
              text: shareText,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({
          title: 'محفظة سوريا كاش',
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or Web Share not permitted in iframe -> open share sheet
      }
    }
    setShareSheetOpen(true);
  };

  const handleCopyShareMessage = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // ignore
    }
    onNotify('تم نسخ رقم المحفظة مع بيانات رمز QR للمشاركة');
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E1EAE4] bg-white px-4 py-2 text-sm font-bold text-[#003D28] transition-colors hover:bg-[#F0F7F4] whitespace-nowrap shrink-0"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span>رجوع</span>
        </button>

        <span className="text-xs font-semibold text-[#546B62]">
          معرّف المحفظة العام فقط
        </span>
      </div>

      <section className="rounded-3xl border border-[#E1EAE4] bg-white p-6 text-center shadow-xs sm:p-8">
        <div className="flex justify-center">
          <WalletLogo size={54} />
        </div>

        <h2 className="mt-3 flex items-center justify-center gap-1.5 font-display text-xl font-extrabold text-[#003D28]">
          <span>{user.displayName}</span>
          {user.verified && <VerifiedBadge size={20} />}
        </h2>
        <p className="mt-1 text-sm text-[#546B62]">
          امسح هذا الرمز للتعرّف على رقم محفظتك أو شاركه إلى المنصات الأخرى
        </p>

        <div className="my-6 flex justify-center">
          <div className="flex h-[248px] w-[248px] items-center justify-center rounded-2xl border border-[#D4E2DC] bg-white p-3.5 shadow-xs">
            {qrError ? (
              <p className="text-xs font-semibold text-[#B91C1C]">{qrError}</p>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`رمز QR لمحفظة ${user.walletNumber}`}
                data-testid="wallet-qr-image"
                data-qr-payload={payload}
                className="h-[220px] w-[220px] rounded-lg"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-[#546B62]">
                <QrCode className="h-8 w-8 animate-pulse text-[#008B45]" aria-hidden="true" />
                <span className="text-xs">جاري تجهيز الرمز...</span>
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto max-w-xs rounded-2xl border border-[#C6E8D4] bg-[#EDF8F2] px-4 py-3">
          <p className="text-[11px] font-semibold text-[#546B62]">رقم المحفظة</p>
          <p
            data-testid="qr-wallet-number"
            dir="ltr"
            className="mt-0.5 font-mono text-lg font-extrabold tracking-wide text-[#008B45] select-all"
          >
            {user.walletNumber}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={handleShareToPlatforms}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#008B45] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#007339]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>مشاركة للمنصات</span>
          </button>

          <button
            type="button"
            onClick={handleCopyWallet}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#008B45]/30 bg-[#EAF7F0] px-4 py-3 text-sm font-bold text-[#003D28] transition-colors hover:bg-[#DCF2E7]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
                <span>تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
                <span>نسخ رقم المحفظة</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadQr}
            disabled={!qrDataUrl}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D4E2DC] bg-white px-4 py-3 text-sm font-bold text-[#003D28] transition-colors hover:bg-[#F7FAF8] disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
            <span>حفظ الصورة</span>
          </button>
        </div>
      </section>

      <div className="flex items-start gap-2.5 rounded-2xl border border-[#CDE8D6] bg-[#EAF5EE] p-4 text-xs leading-relaxed text-[#003D28]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#008B45]" aria-hidden="true" />
        <p>
          الرمز يحتوي على رقم المحفظة فقط، ولا يحتوي على الرصيد أو كلمة المرور أو بيانات الهوية.
        </p>
      </div>

      {/* Platform Share Modal (Shows Wallet Number + QR Code Together) */}
      {shareSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-wallet-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#E1EAE4] bg-white p-6 text-center shadow-xl">
            <div className="flex items-center justify-between">
              <h3
                id="share-wallet-title"
                className="font-display text-base font-extrabold text-[#003D28]"
              >
                مشاركة رقم المحفظة ورمز QR
              </h3>
              <button
                type="button"
                onClick={() => setShareSheetOpen(false)}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#546B62] hover:bg-[#F0F5F3]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt={`رمز QR لمحفظة ${user.walletNumber}`}
                className="mx-auto my-4 h-40 w-40 rounded-xl border border-[#D4E2DC] p-2"
              />
            )}

            <p
              dir="ltr"
              className="rounded-xl bg-[#EDF8F2] py-2 font-mono text-base font-extrabold text-[#008B45]"
            >
              {user.walletNumber}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <a
                href={`mailto:?subject=${encodeURIComponent('محفظة سوريا كاش')}&body=${encodeURIComponent(shareText)}`}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#008B45] px-3 py-2 text-xs font-bold text-white hover:bg-[#007339]"
              >
                البريد الإلكتروني
              </a>
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(payload)}&text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#229ED9] px-3 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                تلغرام
              </a>
              <button
                type="button"
                onClick={handleCopyShareMessage}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D4E2DC] bg-white px-3 py-2 text-xs font-bold text-[#003D28] hover:bg-[#F7FAF8]"
              >
                <Copy className="h-3.5 w-3.5 text-[#008B45]" aria-hidden="true" />
                <span>نسخ للمشاركة</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D4E2DC] bg-white px-3 py-2 text-xs font-bold text-[#003D28] hover:bg-[#F7FAF8]"
              >
                <Download className="h-3.5 w-3.5 text-[#008B45]" aria-hidden="true" />
                <span>حفظ صورة QR</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ================================================================
   2. Wallet QR Scanner View (مسح رمز QR)
   ================================================================ */
interface WalletQrScannerViewProps {
  state: WalletStoreState;
  onBack: () => void;
  onScannedWallet: (walletNumber: string, recipientName: string) => void;
}

type CameraStatus = 'starting' | 'active' | 'unavailable';

export const WalletQrScannerView: React.FC<WalletQrScannerViewProps> = ({
  state,
  onBack,
  onScannedWallet,
}) => {
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('starting');
  const [cameraRetryNonce, setCameraRetryNonce] = useState(0);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const handledRef = useRef(false);
  const lastScanTimeRef = useRef(0);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  const handleDecodedPayload = useCallback(
    (rawValue: string) => {
      if (handledRef.current) return;
      handledRef.current = true;

      const result = validateScannedWalletQr(state, rawValue);
      if (!result.ok) {
        setScanError(result.error);
        return;
      }

      stopCamera();
      onScannedWallet(result.walletNumber, result.recipientName);
    },
    [state, onScannedWallet, stopCamera]
  );

  useEffect(() => {
    let active = true;

    const startCamera = async () => {
      stopCamera();
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        if (active) setCameraStatus('unavailable');
        return;
      }

      if (active) setCameraStatus('starting');

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
            torch?: boolean;
          };
          setTorchSupported(Boolean(caps?.torch));
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }

        if (active) {
          setCameraStatus('active');
        }

        const tick = (now: number) => {
          if (!active) return;
          if (!handledRef.current && now - lastScanTimeRef.current >= 140) {
            lastScanTimeRef.current = now;
            const v = videoRef.current;
            const c = canvasRef.current;
            if (v && c && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
              c.width = v.videoWidth;
              c.height = v.videoHeight;
              const ctx = c.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, c.width, c.height);
                const imgData = ctx.getImageData(0, 0, c.width, c.height);
                const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
                  inversionAttempts: 'dontInvert',
                });
                if (decoded && decoded.data) {
                  handleDecodedPayload(decoded.data);
                }
              }
            }
          }
          rafRef.current = window.requestAnimationFrame(tick);
        };

        rafRef.current = window.requestAnimationFrame(tick);
      } catch {
        if (active) setCameraStatus('unavailable');
      }
    };

    startCamera();

    return () => {
      active = false;
      stopCamera();
    };
  }, [facingMode, cameraRetryNonce, handleDecodedPayload, stopCamera]);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleRetryScan = () => {
    handledRef.current = false;
    setScanError(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const decoded = await decodeQrImageFile(file);
      if (!decoded) {
        handledRef.current = true;
        setScanError('هذا الرمز ليس رمز محفظة سوريا كاش صالحاً.');
        return;
      }
      handledRef.current = false;
      handleDecodedPayload(decoded);
    } catch {
      handledRef.current = true;
      setScanError('تعذر فتح ملف الصورة المختار.');
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handledRef.current = false;
    handleDecodedPayload(manualCode);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E1EAE4] bg-white px-4 py-2 text-sm font-bold text-[#003D28] transition-colors hover:bg-[#F0F7F4] whitespace-nowrap shrink-0"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span>رجوع</span>
        </button>

        <div className="flex items-center gap-2">
          {torchSupported && (
            <button
              type="button"
              onClick={handleToggleTorch}
              aria-label={torchOn ? 'إطفاء المصباح' : 'تشغيل المصباح'}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                torchOn
                  ? 'border-[#008B45] bg-[#008B45] text-white'
                  : 'border-[#E1EAE4] bg-white text-[#003D28] hover:bg-[#F0F7F4]'
              }`}
            >
              <Flashlight className="h-4 w-4" aria-hidden="true" />
              <span>المصباح</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
            }
            aria-label="تبديل الكاميرا"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E1EAE4] bg-white px-3.5 py-2 text-xs font-bold text-[#003D28] transition-colors hover:bg-[#F0F7F4] whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
            <span>تبديل الكاميرا</span>
          </button>
        </div>
      </div>

      {/* Live Camera / Scanner Viewport */}
      <section
        aria-label="ماسح رمز QR"
        className="relative flex min-h-[340px] flex-col items-center justify-center overflow-hidden rounded-3xl bg-[#0B1712] text-white shadow-md sm:min-h-[380px]"
      >
        <video
          ref={videoRef}
          playsInline
          muted
          className={`absolute inset-0 h-full w-full object-cover ${
            cameraStatus === 'active' ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

        {cameraStatus === 'active' && !scanError && (
          <div className="relative z-10 flex h-full w-full flex-col items-center justify-between p-6">
            <div className="h-4" />
            <div
              aria-hidden="true"
              className="relative h-56 w-56 rounded-3xl border-2 border-[#19D879] shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
            >
              <span className="absolute -top-0.5 -right-0.5 h-6 w-6 rounded-tr-2xl border-t-4 border-r-4 border-[#9DF64A]" />
              <span className="absolute -top-0.5 -left-0.5 h-6 w-6 rounded-tl-2xl border-t-4 border-l-4 border-[#9DF64A]" />
              <span className="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-br-2xl border-b-4 border-r-4 border-[#9DF64A]" />
              <span className="absolute -bottom-0.5 -left-0.5 h-6 w-6 rounded-bl-2xl border-b-4 border-l-4 border-[#9DF64A]" />
            </div>

            <div className="mt-6 rounded-2xl bg-black/70 px-4 py-2.5 text-center text-xs font-semibold text-white backdrop-blur-xs">
              وجّه الكاميرا نحو رمز QR الخاص بمحفظة سوريا كاش
            </div>
          </div>
        )}

        {cameraStatus === 'starting' && !scanError && (
          <div className="relative z-10 flex flex-col items-center gap-3 p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-[#9DF64A]">
              <Camera className="h-7 w-7 animate-pulse" aria-hidden="true" />
            </div>
            <p className="text-sm font-bold text-white">جاري تفعيل الكاميرا...</p>
            <p className="max-w-xs text-xs text-emerald-100/75">
              اسمح للمتصفح بالوصول إلى الكاميرا لمسح رمز محفظة المستلم مباشرة.
            </p>
          </div>
        )}

        {cameraStatus === 'unavailable' && !scanError && (
          <div className="relative z-10 flex max-w-md flex-col items-center gap-3.5 p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-[#9DF64A]">
              <ScanLine className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="font-display text-base font-extrabold text-white">
              الكاميرا غير متاحة على هذا الجهاز
            </h2>
            <p className="text-xs leading-relaxed text-emerald-100/80">
              يمكنك إعادة محاولة تشغيل الكاميرا، أو قراءة رمز QR من صورة محفوظة أو إدخال نص الرمز أدناه.
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setCameraRetryNonce((n) => n + 1)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-white/25"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>إعادة تشغيل الكاميرا</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#008B45] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#007339]"
              >
                <ImageUp className="h-4 w-4" aria-hidden="true" />
                <span>قراءة من صورة QR</span>
              </button>
            </div>
          </div>
        )}

        {/* Scan Error Overlay matching Flutter WalletQrScannerPage */}
        {scanError && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="qr-scan-error-text"
            className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          >
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center text-[#13241D] shadow-xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#E53935]">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <p
                id="qr-scan-error-text"
                data-testid="qr-scan-error"
                className="mt-3 text-sm font-extrabold leading-relaxed text-[#13241D]"
              >
                {scanError}
              </p>
              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={handleRetryScan}
                  className="min-h-[44px] flex-1 rounded-xl bg-[#008B45] px-4 py-2 text-sm font-bold text-white hover:bg-[#007339]"
                >
                  إعادة المحاولة
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-[44px] flex-1 rounded-xl border border-[#D4E2DC] bg-white px-4 py-2 text-sm font-bold text-[#334A42] hover:bg-[#F7FAF8]"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Secondary Web Tools: Upload QR Image or Paste QR Payload */}
      <section className="rounded-3xl border border-[#E1EAE4] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-extrabold text-[#003D28]">
              بدائل المسح السريع
            </h3>
            <p className="mt-0.5 text-xs text-[#546B62]">
              ارفع صورة رمز QR أو ألصق محتوى الرمز للتحقق منه محلياً.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D4E2DC] bg-[#F7FAF8] px-4 py-2 text-xs font-bold text-[#003D28] transition-colors hover:bg-[#EAF7F0] whitespace-nowrap shrink-0"
          >
            <ImageUp className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
            <span>رفع صورة QR</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
            aria-label="اختيار صورة رمز QR"
          />
        </div>

        <form onSubmit={handleManualSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <div className="flex-1">
            <label htmlFor="manual-qr-payload" className="sr-only">
              نص رمز QR
            </label>
            <input
              id="manual-qr-payload"
              type="text"
              dir="ltr"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="SYRIACASH:WALLET:1:SC-12345678"
              className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-4 py-2.5 text-right font-mono text-xs text-[#13241D] placeholder:text-[#869B92] focus:border-[#008B45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]/20"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-[#003D28] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#005739] whitespace-nowrap shrink-0"
          >
            التحقق من الرمز
          </button>
        </form>
      </section>
    </div>
  );
};
