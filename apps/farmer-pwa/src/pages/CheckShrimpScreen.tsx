import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Image as ImageIcon, RefreshCw, Sparkles } from 'lucide-react';
import { ListenPill, ScreenHeader } from '../components/ScreenHeader';
import { CLUSTER_RADIUS_KM, DEFAULT_FARM_ID, DEFAULT_POND_ID } from '../config/constants';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { compressImageDataUrl } from '../services/imageCompress';
import { useAppStore } from '../store/useAppStore';

// Clean self-contained shrimp vector/SVG rendered to data URL when user tests Demo Sample without webcam
function createDemoShrimpDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 640 440">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#3a332e"/>
        <stop offset="100%" stop-color="#1f2c2a"/>
      </linearGradient>
      <linearGradient id="body" x1="0" y1="0" x2="1" y2="0.4">
        <stop offset="0%" stop-color="#c9b49a"/>
        <stop offset="55%" stop-color="#b99c7b"/>
        <stop offset="100%" stop-color="#8b735b"/>
      </linearGradient>
    </defs>
    <rect width="640" height="440" fill="url(#bg)"/>
    <ellipse cx="320" cy="240" rx="220" ry="110" fill="#4f4236" opacity="0.5"/>
    <path d="M130 250 C175 170 280 140 390 165 C455 180 510 215 535 230 C495 250 440 252 385 245 C295 235 215 262 165 305 Z" fill="url(#body)"/>
    <circle cx="475" cy="195" r="7" fill="#181818"/>
    <path d="M525 220 C420 120 260 110 110 165" stroke="#d9c6b0" stroke-width="4" fill="none"/>
    <circle cx="315" cy="182" r="6" fill="#f8fafc" opacity="0.88"/>
    <circle cx="348" cy="192" r="5" fill="#f8fafc" opacity="0.85"/>
    <circle cx="285" cy="196" r="4.5" fill="#f8fafc" opacity="0.8"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const CheckShrimpScreen: React.FC = () => {
  const navigate = useNavigate();
  const { language, latestReading, setLastAssessment } = useAppStore();
  const t = TRANSLATIONS[language];

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraUnavailable, setCameraUnavailable] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  };

  const startCamera = async () => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraUnavailable(true);
      return;
    }
    try {
      setCameraUnavailable(false);
      const stream = await navigator.mediaDevices
        .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
        .catch(() => navigator.mediaDevices.getUserMedia({ video: true, audio: false }));
      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      stopCamera();
      streamRef.current = stream;
      video.srcObject = stream;
      await video.play();
      setCameraReady(true);
    } catch {
      stopCamera();
      setCameraReady(false);
      setCameraUnavailable(true);
    }
  };

  useEffect(() => {
    void startCamera();
    return stopCamera;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runAnalysis = async (imageDataUrl: string) => {
    setAnalyzing(true);
    try {
      const repos = getRepositories();
      const reading =
        latestReading ?? (await repos.ponds.getLatestReading(DEFAULT_FARM_ID, DEFAULT_POND_ID));
      const nearby = await repos.alerts.getNearbySummary(DEFAULT_FARM_ID, CLUSTER_RADIUS_KM);
      const result = await repos.classifier.assess({
        reading,
        signs: ['white_spots'],
        nearbyHighRiskCount: nearby.highRiskCount,
        imageDataUrl,
      });
      setLastAssessment(result);
      navigate('/result');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCapture = async () => {
    const v = videoRef.current;
    if (cameraReady && v && v.videoWidth > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      canvas.getContext('2d')?.drawImage(v, 0, 0, canvas.width, canvas.height);
      const compressed = await compressImageDataUrl(canvas.toDataURL('image/jpeg', 0.85));
      setCapturedUrl(compressed);
      await runAnalysis(compressed);
      return;
    }
    // No live preview (permission denied, insecure origin or desktop): open the device camera app directly.
    cameraInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const compressed = await compressImageDataUrl(file);
    setCapturedUrl(compressed);
    await runAnalysis(compressed);
  };

  const handleRetake = () => {
    setCapturedUrl(null);
    if (!cameraReady) void startCamera();
  };

  return (
    <div className="flex-1 flex flex-col justify-between bg-paper pb-5">
      <div>
        <ScreenHeader
          title={t.checkShrimp.title}
          rightAction="speaker"
          listenText={t.checkShrimp.voiceGuideScript}
        />

        <div className="px-4 space-y-4">
          {/* Camera Viewfinder with Corner Brackets matching Reference */}
          <div className="relative rounded-[24px] overflow-hidden bg-[#132a2e] aspect-[4/3] shadow-card">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraReady && !capturedUrl ? '' : 'hidden'}`}
            />
            {capturedUrl ? (
              <img src={capturedUrl} alt="Captured shrimp" className="w-full h-full object-cover" />
            ) : (
              !cameraReady && (
                <img
                  src={createDemoShrimpDataUrl()}
                  alt="Sample pond shrimp"
                  className="w-full h-full object-cover opacity-90"
                />
              )
            )}

            {/* White Corner Viewfinder Brackets */}
            <div className="absolute inset-4 pointer-events-none">
              <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-white rounded-tl-lg" />
              <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-white rounded-tr-lg" />
              <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-white rounded-bl-lg" />
              <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-white rounded-br-lg" />
            </div>
          </div>

          {cameraUnavailable && !capturedUrl && (
            <div className="px-3 py-1.5 rounded-xl bg-aqua-tint text-teal-deep text-[11.5px] font-semibold text-center">
              {t.checkShrimp.cameraError}
            </div>
          )}

          {/* Shutter + Gallery Buttons */}
          <div className="flex items-center justify-center gap-4 pt-1">
            {capturedUrl && !analyzing && (
              <button
                type="button"
                onClick={handleRetake}
                aria-label={t.checkShrimp.retake}
                className="w-12 h-12 rounded-2xl bg-white border border-teal-deep/15 text-teal-deep flex items-center justify-center active:scale-95 transition"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            )}

            <button
              type="button"
              onClick={handleCapture}
              disabled={analyzing}
              aria-label={t.checkShrimp.takePhoto}
              className="w-16 h-16 rounded-full bg-teal-action hover:bg-teal-mid text-white shadow-pill flex items-center justify-center active:scale-95 transition disabled:opacity-60"
            >
              {analyzing ? (
                <RefreshCw className="w-7 h-7 animate-spin" />
              ) : (
                <Camera className="w-8 h-8" />
              )}
            </button>

            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              disabled={analyzing}
              aria-label={t.checkShrimp.uploadGallery}
              className="w-12 h-12 rounded-2xl bg-aqua-tint text-teal-deep flex items-center justify-center border border-teal-deep/10 active:scale-95 transition"
            >
              <ImageIcon className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => runAnalysis(createDemoShrimpDataUrl())}
              disabled={analyzing}
              className="min-h-[48px] px-3.5 rounded-2xl bg-white border border-teal-deep/15 text-xs font-bold text-teal-deep flex items-center gap-1.5 shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-teal-action" />
              {t.checkShrimp.useSample}
            </button>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <p className="text-center text-[15px] font-medium text-ink px-4 leading-snug">
            {analyzing ? t.checkShrimp.compressing : t.checkShrimp.instruction}
          </p>
        </div>
      </div>

      <div className="px-4 pt-3">
        <ListenPill label={t.checkShrimp.voiceGuide} script={t.checkShrimp.voiceGuideScript} />
      </div>
    </div>
  );
};
