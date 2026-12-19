import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Zap,
  Mic,
  MicOff,
  StopCircle,
  AlertTriangle,
  CheckCircle2,
  X,
  Camera,
  Activity,
} from 'lucide-react';
import { drivesenseApi } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';

function calculateLocalFallback(evts) {
  let harshBrake = 0;
  let suddenAccel = 0;
  let sharpTurn = 0;
  let speeding = 0;

  for (const e of evts) {
    if ((e.ay ?? 0) < -5) harshBrake += 1;
    if ((e.ay ?? 0) > 4) suddenAccel += 1;
    if (Math.abs(e.gz ?? 0) > 150) sharpTurn += 1;
    if ((e.speed ?? 0) > 40) speeding += 1;
  }

  const braking = Math.max(0, 100 - harshBrake * 5);
  const clutch = Math.max(0, 100 - suddenAccel * 5);
  const steering = Math.max(0, 100 - sharpTurn * 5);
  const speed = Math.max(0, 100 - speeding * 5);
  const overall = Math.round((braking + clutch + steering + speed) / 4);

  return {
    overall,
    overall_score: overall,
    breakdown: { clutch, braking, steering, speed },
    incidents: { harshBrake, suddenAccel, sharpTurn, speeding },
  };
}

export default function DriveSenseModal({
  bookingId: propBookingId,
  learnerId: propLearnerId,
  learnerName,
  onClose,
  onSaved,
}) {
  const params = useParams();
  const bookingId = propBookingId || params.bookingId;
  const { addToast } = useToast();

  const [recording, setRecording] = useState(false);
  const [review, setReview] = useState(false);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [events, setEvents] = useState([]);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [lastAlert, setLastAlert] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const bufferRef = useRef([]);
  const eventsRef = useRef([]);
  const startTimeRef = useRef(null);
  const lastSpeedRef = useRef(0);
  const lastSpokenRef = useRef(0);
  const cleanupRef = useRef(null);

  const speak = useCallback(
    (text) => {
      const now = Date.now();
      if (now - lastSpokenRef.current < 2500) return;
      lastSpokenRef.current = now;
      setLastAlert(text);

      if (speechEnabled && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.1;
        u.lang = 'en-IN';
        window.speechSynthesis.speak(u);
      }
    },
    [speechEnabled]
  );

  const cleanupResources = useCallback(() => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const submitScore = useCallback(
    async (recordedEvents) => {
      const payloadEvents = recordedEvents ?? eventsRef.current;
      if (!payloadEvents.length) {
        addToast('No sensor data recorded yet — try Simulate Event on desktop.', 'warning');
        return;
      }

      setSubmitting(true);
      try {
        const payload = {
          bookingId,
          events: payloadEvents,
          ...(propLearnerId ? { learnerId: propLearnerId } : {}),
        };
        const data = await drivesenseApi.submitScore(payload);
        setResult(data);
        const scoreVal = data.overall_score ?? data.overall ?? 0;
        addToast(`DriveSense Score saved: ${scoreVal}/100`, 'success');
        onSaved?.(data);
      } catch (err) {
        addToast(err.message || 'Backend unavailable — showing local score', 'warning');
        setResult(calculateLocalFallback(payloadEvents));
      } finally {
        setSubmitting(false);
      }
    },
    [addToast, bookingId, onSaved, propLearnerId]
  );

  const startRecording = async () => {
    cleanupResources();
    setCameraError(null);
    setResult(null);
    setReview(false);
    setLastAlert(null);
    setEvents([]);
    eventsRef.current = [];
    bufferRef.current = [];
    lastSpeedRef.current = 0;
    startTimeRef.current = Date.now();

    // 1) Request iOS motion permissions (must be triggered in user gesture)
    if (typeof DeviceMotionEvent?.requestPermission === 'function') {
      try {
        await DeviceMotionEvent.requestPermission();
      } catch {
        // Continue even if denied
      }
    }
    if (typeof DeviceOrientationEvent?.requestPermission === 'function') {
      try {
        await DeviceOrientationEvent.requestPermission();
      } catch {
        // Continue even if denied
      }
    }

    // 2) Camera preview (dashboard mount)
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraActive(true);
        }
      } catch (err) {
        setCameraError('Camera access denied — continuing with sensors only');
        console.warn('Camera error:', err);
      }
    } else {
      setCameraError('Camera API unavailable — continuing with sensors only');
    }

    // 3) Motion sensors (accelerometer + gyroscope rotation rate)
    const onMotion = (e) => {
      const a = e.accelerationIncludingGravity || {};
      const g = e.rotationRate || {};
      const ay = a.y || 0;
      const gz = g.gamma || 0;
      const speed = lastSpeedRef.current || 0;

      const ev = {
        t: Date.now() - startTimeRef.current,
        ax: a.x || 0,
        ay,
        az: a.z || 0,
        gx: g.alpha || 0,
        gy: g.beta || 0,
        gz,
        speed,
      };
      bufferRef.current.push(ev);

      if (ay < -5) speak('Harsh braking!');
      else if (ay > 4) speak('Sudden acceleration!');
      else if (Math.abs(gz) > 150) speak('Sharp turn!');
      else if (speed > 40) speak('Speeding! Slow down!');
    };

    // 4) GPS speed
    let geoWatchId = null;
    if (navigator.geolocation) {
      geoWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          const speedKmh = Math.max(0, (pos.coords.speed || 0) * 3.6);
          lastSpeedRef.current = speedKmh;
          if (bufferRef.current.length) {
            bufferRef.current[bufferRef.current.length - 1].speed = speedKmh;
          }
          if (speedKmh > 40) speak('Speeding! Slow down!');
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 1000 }
      );
    }

    window.addEventListener('devicemotion', onMotion);

    // 5) Flush buffer every 1s so live counters update smoothly
    intervalRef.current = setInterval(() => {
      if (bufferRef.current.length) {
        eventsRef.current = [...eventsRef.current, ...bufferRef.current];
        bufferRef.current = [];
        setEvents(eventsRef.current);
      }
    }, 1000);

    cleanupRef.current = () => {
      window.removeEventListener('devicemotion', onMotion);
      if (geoWatchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(geoWatchId);
      }
    };

    setRecording(true);
  };

  const simulateEvent = () => {
    const samples = [
      { ax: 0.4, ay: -6.2, az: 9.6, gx: 0, gy: 0, gz: 40, speed: 32 },
      { ax: -0.3, ay: 4.8, az: 9.7, gx: 0, gy: 0, gz: 25, speed: 38 },
      { ax: 1.2, ay: -1.1, az: 9.8, gx: 0, gy: 0, gz: 165, speed: 35 },
      { ax: 0.1, ay: 1.4, az: 9.8, gx: 0, gy: 0, gz: 20, speed: 46 },
      { ax: 0.2, ay: -0.5, az: 9.8, gx: 0, gy: 0, gz: 12, speed: 28 },
    ];
    const sample = samples[Math.floor(Math.random() * samples.length)];
    const ev = { t: Date.now() - (startTimeRef.current || Date.now()), ...sample };
    eventsRef.current = [...eventsRef.current, ev];
    setEvents(eventsRef.current);

    if (ev.ay < -5) speak('Harsh braking!');
    else if (ev.ay > 4) speak('Sudden acceleration!');
    else if (Math.abs(ev.gz) > 150) speak('Sharp turn!');
    else if (ev.speed > 40) speak('Speeding! Slow down!');
  };

  const stopRecording = async () => {
    cleanupResources();
    setRecording(false);

    if (bufferRef.current.length) {
      eventsRef.current = [...eventsRef.current, ...bufferRef.current];
      bufferRef.current = [];
      setEvents(eventsRef.current);
    }

    setReview(true);
    if (eventsRef.current.length) {
      await submitScore(eventsRef.current);
    }
  };

  const handleClose = () => {
    cleanupResources();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setReview(false);
    setResult(null);
    onClose?.();
  };

  // Block accidental Escape while actively recording
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && recording) e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [recording]);

  // Ensure camera & sensor cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupResources();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [cleanupResources]);

  const overallScore = result ? (result.overall_score ?? result.overall ?? 0) : 0;
  const breakdown = result?.breakdown || {
    clutch: result?.clutch_score ?? 0,
    braking: result?.braking_score ?? 0,
    steering: result?.steering_score ?? 0,
    speed: result?.speed_score ?? 0,
  };
  const incidents = {
    harshBraking:
      result?.incidents?.harsh_braking ??
      result?.incidents?.harshBrake ??
      result?.harsh_braking_count ??
      0,
    suddenAccel:
      result?.incidents?.sudden_acceleration ??
      result?.incidents?.suddenAccel ??
      result?.sudden_acceleration_count ??
      0,
    sharpTurn:
      result?.incidents?.sharp_turn ??
      result?.incidents?.sharpTurn ??
      result?.sharp_turn_count ??
      0,
    speeding:
      result?.incidents?.speeding ??
      result?.speeding_incidents ??
      0,
  };

  // ============================= REVIEW / SCORE =============================
  if (review) {
    return (
      <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 animate-fade-in">
        <Card variant="glass-dark" className="p-6 sm:p-8 max-w-md w-full text-white">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-white">Driving Score</h2>
              {learnerName && <p className="text-xs text-slate-400 mt-0.5">{learnerName}</p>}
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {result ? (
            <>
              <div className="text-center mb-6">
                <div
                  className="text-5xl font-extrabold mb-1"
                  style={{
                    color:
                      overallScore >= 75
                        ? '#22c55e'
                        : overallScore >= 50
                        ? '#f59e0b'
                        : '#ef4444',
                  }}
                >
                  {overallScore}/100
                </div>
                <p className="text-slate-400 text-sm">Overall Driving Score</p>
              </div>

              <div className="grid grid-cols-4 gap-2.5 mb-6">
                {[
                  { label: 'Clutch', value: breakdown.clutch, color: 'text-purple-400' },
                  { label: 'Braking', value: breakdown.braking, color: 'text-red-400' },
                  { label: 'Steering', value: breakdown.steering, color: 'text-amber-400' },
                  { label: 'Speed', value: breakdown.speed, color: 'text-blue-400' },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="text-center p-3 bg-slate-800/90 rounded-xl border border-slate-700"
                  >
                    <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-sm text-slate-300 mb-6 bg-slate-900/70 p-4 rounded-xl border border-slate-800">
                <div className="flex justify-between">
                  <span>Harsh braking</span>
                  <span className="font-mono text-red-400">{incidents.harshBraking}</span>
                </div>
                <div className="flex justify-between">
                  <span>Sudden acceleration</span>
                  <span className="font-mono text-purple-400">{incidents.suddenAccel}</span>
                </div>
                <div className="flex justify-between">
                  <span>Sharp turns</span>
                  <span className="font-mono text-amber-400">{incidents.sharpTurn}</span>
                </div>
                <div className="flex justify-between">
                  <span>Speeding incidents</span>
                  <span className="font-mono text-blue-400">{incidents.speeding}</span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-6 mb-4">
              <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
              <p className="text-sm text-slate-300">
                {submitting
                  ? 'Calculating and saving your DriveSense score...'
                  : `${events.length} sensor samples captured.`}
              </p>
              {!submitting && events.length === 0 && (
                <p className="text-xs text-slate-500 mt-1">
                  Tap Simulate Event below or retake on a mobile device.
                </p>
              )}
              {!submitting && (
                <div className="mt-4 flex justify-center gap-2">
                  <Button variant="secondary" size="sm" onClick={simulateEvent}>
                    <Activity className="w-4 h-4" /> Simulate Event
                  </Button>
                  {events.length > 0 && (
                    <Button size="sm" variant="success" onClick={() => submitScore()}>
                      <CheckCircle2 className="w-4 h-4" /> Save Score ({events.length})
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-5 border-t border-slate-700">
            <Button onClick={handleClose} className="flex-1">
              Done
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                setReview(false);
                setResult(null);
                startRecording();
              }}
            >
              <Zap className="w-4 h-4" /> Retake Lesson
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // ============================= RECORDING / READY =============================
  const liveHarshBrakes = events.filter((e) => (e.ay ?? 0) < -5).length;
  const liveSharpTurns = events.filter((e) => Math.abs(e.gz ?? 0) > 150).length;

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-4">
      {/* Header */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center px-2 z-10">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-3 h-3 rounded-full ${
              recording ? 'bg-red-500 animate-pulse' : 'bg-slate-600'
            }`}
          />
          <span className="text-sm font-mono text-white">
            {recording ? 'REC' : 'READY'}
          </span>
          {learnerName && (
            <span className="text-xs text-slate-400 hidden sm:inline">• {learnerName}</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSpeechEnabled((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition-colors"
          >
            {speechEnabled ? (
              <Mic className="w-4 h-4 text-green-400" />
            ) : (
              <MicOff className="w-4 h-4 text-slate-500" />
            )}
            Voice {speechEnabled ? 'ON' : 'OFF'}
          </button>
          {!recording && (
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Camera Preview */}
      <div className="relative w-full max-w-2xl aspect-video bg-slate-950 rounded-2xl border border-slate-700 overflow-hidden shadow-2xl">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover"
        />

        {!cameraActive && !cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950/90">
            <div className="w-16 h-16 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center mb-4">
              <Camera className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">Mount Phone on Dashboard</h3>
            <p className="text-sm text-slate-400 max-w-sm">
              Position camera facing forward. Phone accelerometer, gyroscope, and GPS will monitor driving quality.
            </p>
          </div>
        )}

        {cameraError && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center p-4 text-center">
            <AlertTriangle className="w-12 h-12 text-amber-400 mb-3" />
            <h3 className="text-white font-semibold">Camera Unavailable</h3>
            <p className="text-slate-400 text-sm mt-1 mb-2">{cameraError}</p>
            <p className="text-xs text-slate-500">
              DriveSense will continue using phone sensors only.
            </p>
          </div>
        )}

        {lastAlert && recording && (
          <div className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-xl bg-amber-500/90 text-slate-950 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            {lastAlert}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="mt-6 flex flex-col sm:flex-row gap-3 items-center w-full max-w-2xl justify-center">
        {!recording ? (
          <Button
            onClick={startRecording}
            size="lg"
            className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white font-bold px-8 shadow-lg shadow-red-600/30"
          >
            <Camera className="w-5 h-5" /> Start Camera &amp; Sensors
          </Button>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-3 bg-slate-900 rounded-xl border border-slate-700">
            <span className="text-xs text-red-400 font-mono">
              Recording • {events.length} samples
            </span>
            <Button variant="secondary" size="sm" onClick={simulateEvent}>
              <Activity className="w-4 h-4" /> Simulate Spike
            </Button>
            <Button
              onClick={stopRecording}
              size="sm"
              loading={submitting}
              className="bg-white text-slate-900 hover:bg-slate-200 font-bold"
            >
              <StopCircle className="w-4 h-4" /> Stop Lesson
            </Button>
          </div>
        )}
      </div>

      {/* Live mini-metrics while recording */}
      {recording && events.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 text-xs w-full max-w-xs">
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-700 text-center">
            <div className="text-red-400 font-mono text-lg font-bold">{liveHarshBrakes}</div>
            <div className="text-slate-400">Harsh brakes</div>
          </div>
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-700 text-center">
            <div className="text-amber-400 font-mono text-lg font-bold">{liveSharpTurns}</div>
            <div className="text-slate-400">Sharp turns</div>
          </div>
        </div>
      )}
    </div>
  );
}
