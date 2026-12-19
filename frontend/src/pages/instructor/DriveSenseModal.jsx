import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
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
  Calculator,
  Gauge,
} from 'lucide-react';
import { drivesenseApi } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';

function summarizeEvents(evts) {
  let harshBrake = 0;
  let suddenAccel = 0;
  let sharpTurn = 0;
  let speeding = 0;
  let maxBrake = 0;
  let maxAccel = 0;
  let maxTurn = 0;
  let maxSpeed = 0;

  for (const e of evts) {
    const ay = Number(e.ay ?? 0);
    const gz = Math.abs(Number(e.gz ?? 0));
    const speed = Number(e.speed ?? 0);

    if (ay < -5) harshBrake += 1;
    if (ay > 4) suddenAccel += 1;
    if (gz > 150) sharpTurn += 1;
    if (speed > 40) speeding += 1;

    if (ay < 0) maxBrake = Math.max(maxBrake, Math.abs(ay));
    if (ay > 0) maxAccel = Math.max(maxAccel, ay);
    maxTurn = Math.max(maxTurn, gz);
    maxSpeed = Math.max(maxSpeed, speed);
  }

  const durationSec =
    evts.length > 1
      ? Math.max(0, (Number(evts[evts.length - 1].t ?? 0) - Number(evts[0].t ?? 0)) / 1000)
      : 0;

  return {
    count: evts.length,
    durationSec,
    harshBrake,
    suddenAccel,
    sharpTurn,
    speeding,
    maxBrake,
    maxAccel,
    maxTurn,
    maxSpeed,
  };
}

function calculateLocalFallback(evts) {
  const s = summarizeEvents(evts);
  const braking = Math.max(0, 100 - s.harshBrake * 5);
  const clutch = Math.max(0, 100 - s.suddenAccel * 5);
  const steering = Math.max(0, 100 - s.sharpTurn * 5);
  const speed = Math.max(0, 100 - s.speeding * 5);
  const overall = Math.round((braking + clutch + steering + speed) / 4);

  return {
    overall,
    overall_score: overall,
    breakdown: { clutch, braking, steering, speed },
    incidents: {
      harshBrake: s.harshBrake,
      suddenAccel: s.suddenAccel,
      sharpTurn: s.sharpTurn,
      speeding: s.speeding,
    },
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

  // Stage: 'ready' -> 'recording' -> 'review' -> 'scored'
  const [stage, setStage] = useState('ready');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [events, setEvents] = useState([]);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [lastAlert, setLastAlert] = useState(null);
  const [liveReading, setLiveReading] = useState({ ay: 0, gz: 0, speed: 0 });

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const bufferRef = useRef([]);
  const eventsRef = useRef([]);
  const startTimeRef = useRef(null);
  const lastSpeedRef = useRef(0);
  const lastSpokenRef = useRef(0);
  const cleanupRef = useRef(null);

  const recording = stage === 'recording';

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

  const calculateAndSaveScore = useCallback(async () => {
    const payloadEvents = eventsRef.current.length ? eventsRef.current : events;
    if (!payloadEvents.length) {
      addToast('No sensor data recorded yet — simulate an event or retake.', 'warning');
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
      setStage('scored');
      const scoreVal = data.overall_score ?? data.overall ?? 0;
      addToast(`DriveSense Score saved: ${scoreVal}/100`, 'success');
      onSaved?.(data);
    } catch (err) {
      addToast(err.message || 'Backend unavailable — showing local score', 'warning');
      setResult(calculateLocalFallback(payloadEvents));
      setStage('scored');
    } finally {
      setSubmitting(false);
    }
  }, [addToast, bookingId, events, onSaved, propLearnerId]);

  const startRecording = async () => {
    cleanupResources();
    setCameraError(null);
    setResult(null);
    setLastAlert(null);
    setEvents([]);
    setLiveReading({ ay: 0, gz: 0, speed: 0 });
    eventsRef.current = [];
    bufferRef.current = [];
    lastSpeedRef.current = 0;
    startTimeRef.current = Date.now();

    // 1) Request iOS motion permissions inside user gesture
    if (typeof DeviceMotionEvent?.requestPermission === 'function') {
      try {
        await DeviceMotionEvent.requestPermission();
      } catch {
        // Continue with available sensors
      }
    }
    if (typeof DeviceOrientationEvent?.requestPermission === 'function') {
      try {
        await DeviceOrientationEvent.requestPermission();
      } catch {
        // Continue with available sensors
      }
    }

    // 2) Live camera footage (with fallback constraints for picky mobile browsers)
    if (navigator.mediaDevices?.getUserMedia) {
      let stream = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } catch (err) {
          setCameraError(
            err?.name === 'NotAllowedError'
              ? 'Camera permission denied — allow camera access in browser settings and retry.'
              : 'Camera unavailable on this device — continuing with sensors only.'
          );
          console.warn('Camera error:', err);
        }
      }

      if (stream) {
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
          } catch {
            // Autoplay fallback handled by muted + playsInline
          }
          setCameraActive(true);
        }
      }
    } else {
      setCameraError(
        !window.isSecureContext
          ? 'Open this app using https:// on your phone so camera & motion sensors are unlocked.'
          : 'Camera API unavailable in this browser — continuing with sensors only.'
      );
    }

    // 3) Real motion sensors (accelerometer + gyroscope rotation rate)
    const onMotion = (e) => {
      const a = e.accelerationIncludingGravity || {};
      const g = e.rotationRate || {};
      const ay = Number(a.y || 0);
      const gz = Number(g.gamma || 0);
      const speed = lastSpeedRef.current || 0;

      const ev = {
        t: Date.now() - startTimeRef.current,
        ax: Number(a.x || 0),
        ay,
        az: Number(a.z || 0),
        gx: Number(g.alpha || 0),
        gy: Number(g.beta || 0),
        gz,
        speed,
      };
      bufferRef.current.push(ev);
      setLiveReading({ ay, gz, speed });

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
          setLiveReading((prev) => ({ ...prev, speed: speedKmh }));
          if (speedKmh > 40) speak('Speeding! Slow down!');
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 1000 }
      );
    }

    window.addEventListener('devicemotion', onMotion);

    // 5) Flush buffer every second so live counters stay current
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

    setStage('recording');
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
    setLiveReading({ ay: ev.ay, gz: ev.gz, speed: ev.speed });

    if (ev.ay < -5) speak('Harsh braking!');
    else if (ev.ay > 4) speak('Sudden acceleration!');
    else if (Math.abs(ev.gz) > 150) speak('Sharp turn!');
    else if (ev.speed > 40) speak('Speeding! Slow down!');
  };

  // Stop is the ONLY exit from recording; moves to the Review Recorded Data step
  const stopRecording = () => {
    cleanupResources();
    if (bufferRef.current.length) {
      eventsRef.current = [...eventsRef.current, ...bufferRef.current];
      bufferRef.current = [];
      setEvents(eventsRef.current);
    }
    setStage('review');
  };

  const handleClose = () => {
    if (stage === 'recording') return;
    cleanupResources();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    onClose?.();
  };

  // Block Escape key during recording so window can only close after clicking Stop
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && stage === 'recording') {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage]);

  // Clean up hardware streams on unmount
  useEffect(() => {
    return () => {
      cleanupResources();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [cleanupResources]);

  const summary = useMemo(() => summarizeEvents(events), [events]);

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

  // ============================= STAGE 3: EVALUATED SCORE =============================
  if (stage === 'scored' && result) {
    return (
      <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 animate-fade-in">
        <Card variant="glass-dark" className="p-6 sm:p-8 max-w-md w-full text-white">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-white">DriveSense Evaluation</h2>
              {learnerName && (
                <p className="text-xs text-slate-400 mt-0.5">{learnerName}</p>
              )}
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
            <p className="text-slate-400 text-sm">
              Saved &amp; visible to Instructor, Learner &amp; Parent
            </p>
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

          <div className="flex gap-3 pt-5 border-t border-slate-700">
            <Button onClick={handleClose} className="flex-1">
              Done
            </Button>
            <Button variant="secondary" className="flex-1" onClick={startRecording}>
              <Zap className="w-4 h-4" /> Retake Lesson
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // ============================= STAGE 2: REVIEW RECORDED DATA =============================
  if (stage === 'review') {
    const recentSamples = events.slice(-6).reverse();
    return (
      <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
        <Card variant="glass-dark" className="p-6 sm:p-7 max-w-2xl w-full text-white my-4">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Gauge className="w-5 h-5 text-primary-400" /> Review Recorded Sensor Data
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {learnerName || bookingId} • {summary.count} samples •{' '}
                {summary.durationSec.toFixed(1)}s recorded
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close review"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {summary.count === 0 ? (
            <div className="text-center py-8 bg-slate-900/70 rounded-xl border border-slate-800 mb-5">
              <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-2" />
              <p className="text-sm text-slate-200 font-medium">No sensor data captured</p>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Add sample events for a laptop demo or retake on a phone with motion sensors.
              </p>
              <Button variant="secondary" size="sm" onClick={simulateEvent}>
                <Activity className="w-4 h-4" /> Simulate Sensor Event
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800">
                  <p className="text-xs text-slate-400">Harsh Brakes</p>
                  <p className="text-xl font-bold text-red-400 mt-0.5">{summary.harshBrake}</p>
                  <p className="text-[11px] text-slate-500">
                    Peak {summary.maxBrake.toFixed(1)} m/s²
                  </p>
                </div>
                <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800">
                  <p className="text-xs text-slate-400">Sudden Accel</p>
                  <p className="text-xl font-bold text-purple-400 mt-0.5">
                    {summary.suddenAccel}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Peak {summary.maxAccel.toFixed(1)} m/s²
                  </p>
                </div>
                <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800">
                  <p className="text-xs text-slate-400">Sharp Turns</p>
                  <p className="text-xl font-bold text-amber-400 mt-0.5">{summary.sharpTurn}</p>
                  <p className="text-[11px] text-slate-500">
                    Peak {summary.maxTurn.toFixed(0)}°/s
                  </p>
                </div>
                <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800">
                  <p className="text-xs text-slate-400">Speeding</p>
                  <p className="text-xl font-bold text-blue-400 mt-0.5">{summary.speeding}</p>
                  <p className="text-[11px] text-slate-500">
                    Peak {summary.maxSpeed.toFixed(0)} km/h
                  </p>
                </div>
              </div>

              <div className="bg-slate-900/70 rounded-xl border border-slate-800 overflow-hidden mb-5">
                <div className="px-4 py-2 border-b border-slate-800 text-xs font-semibold text-slate-400 flex justify-between">
                  <span>Recent Recorded Telemetry</span>
                  <span>Latest {recentSamples.length} of {summary.count}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="text-slate-500 bg-slate-950/60">
                      <tr>
                        <th className="px-3 py-2 text-left">Time</th>
                        <th className="px-3 py-2 text-right">Accel Y (m/s²)</th>
                        <th className="px-3 py-2 text-right">Turn gz (°/s)</th>
                        <th className="px-3 py-2 text-right">Speed (km/h)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 font-mono">
                      {recentSamples.map((e, idx) => (
                        <tr key={`${e.t}-${idx}`}>
                          <td className="px-3 py-2 text-slate-400">
                            {(Number(e.t ?? 0) / 1000).toFixed(1)}s
                          </td>
                          <td
                            className={`px-3 py-2 text-right ${
                              e.ay < -5
                                ? 'text-red-400 font-bold'
                                : e.ay > 4
                                ? 'text-purple-400 font-bold'
                                : 'text-slate-200'
                            }`}
                          >
                            {Number(e.ay ?? 0).toFixed(2)}
                          </td>
                          <td
                            className={`px-3 py-2 text-right ${
                              Math.abs(e.gz ?? 0) > 150
                                ? 'text-amber-400 font-bold'
                                : 'text-slate-200'
                            }`}
                          >
                            {Number(e.gz ?? 0).toFixed(1)}
                          </td>
                          <td
                            className={`px-3 py-2 text-right ${
                              (e.speed ?? 0) > 40
                                ? 'text-blue-400 font-bold'
                                : 'text-slate-200'
                            }`}
                          >
                            {Number(e.speed ?? 0).toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-700">
            <Button
              onClick={calculateAndSaveScore}
              loading={submitting}
              disabled={summary.count === 0}
              className="flex-1 bg-success-600 hover:bg-success-700"
            >
              <Calculator className="w-4 h-4" /> Calculate &amp; Save Score
            </Button>
            <Button variant="secondary" onClick={startRecording} disabled={submitting}>
              Retake
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // ============================= STAGE 1: CAMERA + RECORDING =============================
  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-4">
      {/* Header — no Close button while recording; only Stop exits */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center px-2 z-10">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-3 h-3 rounded-full ${
              recording ? 'bg-red-500 animate-pulse' : 'bg-slate-600'
            }`}
          />
          <span className="text-sm font-mono text-white">
            {recording ? 'REC • STOP TO EXIT' : 'READY'}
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
              Position camera facing forward. Once started, this window locks until you click Stop to review recorded sensor data and calculate the score.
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

        {recording && (
          <div className="absolute top-3 left-3 flex flex-wrap gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-black/70 text-[11px] font-mono text-white border border-white/15">
              AY: {liveReading.ay.toFixed(1)} m/s²
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-black/70 text-[11px] font-mono text-white border border-white/15">
              GZ: {liveReading.gz.toFixed(0)}°/s
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-black/70 text-[11px] font-mono text-white border border-white/15">
              SPD: {liveReading.speed.toFixed(0)} km/h
            </span>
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
              className="bg-white text-slate-900 hover:bg-slate-200 font-bold"
            >
              <StopCircle className="w-4 h-4" /> Stop &amp; Review Data
            </Button>
          </div>
        )}
      </div>

      {/* Live mini-metrics while recording */}
      {recording && events.length > 0 && (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs w-full max-w-lg">
          <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-700 text-center">
            <div className="text-red-400 font-mono text-base font-bold">{summary.harshBrake}</div>
            <div className="text-slate-400">Harsh brakes</div>
          </div>
          <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-700 text-center">
            <div className="text-purple-400 font-mono text-base font-bold">
              {summary.suddenAccel}
            </div>
            <div className="text-slate-400">Sudden accel</div>
          </div>
          <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-700 text-center">
            <div className="text-amber-400 font-mono text-base font-bold">{summary.sharpTurn}</div>
            <div className="text-slate-400">Sharp turns</div>
          </div>
          <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-700 text-center">
            <div className="text-blue-400 font-mono text-base font-bold">{summary.speeding}</div>
            <div className="text-slate-400">Speeding</div>
          </div>
        </div>
      )}
    </div>
  );
}
