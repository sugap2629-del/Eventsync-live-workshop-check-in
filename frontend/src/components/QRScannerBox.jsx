import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, Upload, QrCode } from 'lucide-react';

const QRScannerBox = ({ onScanSuccess, onScanError }) => {
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);
  const elementId = 'eventsync-qr-reader';

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const startScanner = async () => {
    setCameraError('');
    try {
      const html5QrCode = new Html5Qrcode(elementId);
      scannerRef.current = html5QrCode;
      setScanning(true);

      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (decodedText) => {
          await stopScanner();
          onScanSuccess(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
    } catch (err) {
      setScanning(false);
      const msg =
        err?.message ||
        'Camera permission denied or no camera available. Use QR image upload or Check-in ID.';
      setCameraError(msg);
      if (onScanError) onScanError(msg);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError('');

    try {
      await stopScanner();
      const html5QrCode = new Html5Qrcode(elementId);
      const decodedText = await html5QrCode.scanFile(file, true);
      await html5QrCode.clear();
      onScanSuccess(decodedText);
    } catch (err) {
      const msg = 'Could not detect a valid EventSync QR code in the uploaded image.';
      setCameraError(msg);
      if (onScanError) onScanError(msg);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-950/95 min-h-[260px] flex flex-col items-center justify-center">
        <div id={elementId} className="w-full" />
        {!scanning && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-slate-300">
            <div className="rounded-2xl bg-blue-600/20 p-4 text-sky-400 mb-3 border border-blue-500/30">
              <QrCode className="h-10 w-10" />
            </div>
            <p className="text-sm font-semibold text-white">Camera Scanner Ready</p>
            <p className="mt-1 text-xs text-slate-400 max-w-xs">
              Start the webcam scanner to scan a student&apos;s QR pass, or upload a downloaded QR PNG image.
            </p>
          </div>
        )}
      </div>

      {cameraError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
          {cameraError}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {!scanning ? (
          <button type="button" onClick={startScanner} className="btn-primary flex-1">
            <Camera className="h-4 w-4" />
            Start Camera Scanner
          </button>
        ) : (
          <button
            type="button"
            onClick={stopScanner}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 transition"
          >
            <CameraOff className="h-4 w-4" />
            Stop Camera
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="btn-secondary flex-1"
        >
          <Upload className="h-4 w-4" />
          Upload QR Image
        </button>
      </div>
    </div>
  );
};

export default QRScannerBox;
