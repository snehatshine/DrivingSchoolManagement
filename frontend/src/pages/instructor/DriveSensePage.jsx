import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  StopCircle,
  Zap,
  ArrowLeft,
  Activity,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { drivesenseApi } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

export default function DriveSensePage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [recording, setRecording] = useState(false);
  const [events, setEvents] = useState([]);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [gpsEnabled, setGpsEnabled] = useState(true);
  const [lastAlert, setLastAlert] = useState(null);
  const [, setTick] = useState(0);

  const bufferRef = useRef([]);
  const eventsRef = useRef([]);
  const intervalRef = useRef(null);
  const cleanupRef = useRef(null);
  const lastSpokenRef = useRef(0);
  const chartDataRef = useRef({ accel: [], brake: [], turn: [], speed: [], time: [] });

  const accelCanvas = useRef(null);
  const brakeCanvas = useRef(null);
  const turnCanvas = useRef(null);
  const speedCanvas = useRef(null);

  const speak = (text) => {
    const now = Date.now();
    if (now - lastSpokenRef.current < 2500) return;
    lastSpokenRef.current = now;
    setLastAlert(text);

    if (speechEnabled && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.15;
      utter.volume = 1;
      utter.lang = 'en-IN';
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    }
  };

  const checkThresholds = (ay, gz, speed) => {
    if (ay < -5) speak('Harsh braking detected!');
    else if (ay > 4) speak('Sudden acceleration!');
    else if (Math.abs(gz) > 150) speak('Sharp turn detected!');
    else if (speed > 40) speak('Speeding! Slow down!');
  };

  const pushToCharts = (data) => {
    const chart = chartDataRef.current;
    chart.time.push(data.t / 1000);
    chart.accel.push(Math.max(0, data.ay));
    chart.brake.push(Math.max(0, -data.ay));
    chart.turn.push(Math.abs(data.gz || 0));
    if (data.speed !== undefined) {
      chart.speed.push(data.speed);
    }
    if (chart.time.length > 60) {
      chart.time.shift();
      chart.accel.shift();
      chart.brake.shift();
      chart.turn.shift();
    }
    if (chart.speed.length > 60) chart.speed.shift();
  };

  const initSensors = () => {
    setRecording(true);
    setEvents([]);
    setResult(null);
    setLastAlert(null);
    bufferRef.current = [];
    eventsRef.current = [];
    chartDataRef.current = { accel: [], brake: [], turn: [], speed: [], time: [] };

    const startTime = Date.now();

    const handleMotion = (e) => {
      const eventData = {
        t: Date.now() - startTime,
        ax: e.accelerationIncludingGravity?.x || 0,
        ay: e.accelerationIncludingGravity?.y || 0,
        az: e.accelerationIncludingGravity?.z || 0,
        gx: e.rotationRate?.alpha || 0,
        gy: e.rotationRate?.beta || 0,
        gz: e.rotationRate?.gamma || 0,
        speed: 0,
      };
      bufferRef.current.push(eventData);
      checkThresholds(eventData.ay, eventData.gz, eventData.speed);
      pushToCharts(eventData);
    };

    const handleOrientation = (e) => {
      if (bufferRef.current.length) {
        bufferRef.current[bufferRef.current.length - 1].gz = e.gamma || 0;
      }
    };

    let watchId = null;
    const handleGeo = (pos) => {
      const speedKmh = (pos.coords.speed || 0) * 3.6;
      if (bufferRef.current.length) {
        bufferRef.current[bufferRef.current.length - 1].speed = speedKmh;
      }
      chartDataRef.current.speed.push(speedKmh);
      if (chartDataRef.current.speed.length > 60) chartDataRef.current.speed.shift();
    };

    window.addEventListener('devicemotion', handleMotion);
    window.addEventListener('deviceorientation', handleOrientation);
    if (gpsEnabled && navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        handleGeo,
        () => {},
        { enableHighAccuracy: true, maximumAge: 1000 }
      );
    }

    intervalRef.current = setInterval(() => {
      if (bufferRef.current.length) {
        eventsRef.current = [...eventsRef.current, ...bufferRef.current];
        bufferRef.current = [];
        setEvents(eventsRef.current);
      }
      setTick((t) => t + 1);
    }, 1000);

    cleanupRef.current = () => {
      window.removeEventListener('devicemotion', handleMotion);
      window.removeEventListener('deviceorientation', handleOrientation);
      if (watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  };

  const startRecording = () => {
    if (!window.DeviceMotionEvent || !window.DeviceOrientationEvent) {
      addToast('Device sensors not available — try Simulate Drive on desktop.', 'warning');
      initSensors();
      return;
    }

    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission()
        .then((granted) => {
          if (granted === 'granted') {
            if (typeof DeviceOrientationEvent.requestPermission === 'function') {
              DeviceOrientationEvent.requestPermission().catch(() => {});
            }
            initSensors();
          } else {
            addToast('Motion permission denied', 'error');
          }
        })
        .catch(() => addToast('Failed to request motion permission', 'error'));
    } else {
      initSensors();
    }
  };

  const stopRecording = () => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    setRecording(false);
    if (bufferRef.current.length) {
      eventsRef.current = [...eventsRef.current, ...bufferRef.current];
      bufferRef.current = [];
      setEvents(eventsRef.current);
    }
  };

  const simulateEvent = () => {
    const samples = [
      { ax: 0.4, ay: -6.2, az: 9.6, gz: 40, speed: 32 },
      { ax: -0.3, ay: 4.8, az: 9.7, gz: 25, speed: 38 },
      { ax: 1.2, ay: -1.1, az: 9.8, gz: 165, speed: 35 },
      { ax: 0.1, ay: 1.4, az: 9.8, gz: 20, speed: 46 },
      { ax: 0.2, ay: -0.5, az: 9.8, gz: 12, speed: 28 },
    ];
    const sample = samples[Math.floor(Math.random() * samples.length)];
    const eventData = { t: Date.now(), ...sample };
    eventsRef.current = [...eventsRef.current, eventData];
    setEvents(eventsRef.current);
    checkThresholds(eventData.ay, eventData.gz, eventData.speed);
    pushToCharts(eventData);
    setTick((t) => t + 1);
  };

  const submitScore = async () => {
    const allEvents = eventsRef.current.length ? eventsRef.current : events;
    if (!allEvents.length) {
      addToast('No sensor data recorded yet', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const data = await drivesenseApi.submitScore({
        bookingId,
        events: allEvents,
      });
      setResult(data);
      addToast(`DriveSense Score saved: ${data.overall ?? data.overall_score}/100`, 'success');
    } catch (err) {
      addToast(err.message || 'Failed to save DriveSense score', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const drawChart = (canvasRef, data, color) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!data.length) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const max = Math.max(...data, 1);
    const denom = Math.max(data.length - 1, 1);
    data.forEach((v, i) => {
      const x = (i / denom) * w;
      const y = h - 8 - (v / max) * (h - 16);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  };

  useEffect(() => {
    if (!recording && !events.length) return;
    const paint = () => {
      drawChart(accelCanvas, chartDataRef.current.accel, '#a855f7');
      drawChart(brakeCanvas, chartDataRef.current.brake, '#ef4444');
      drawChart(turnCanvas, chartDataRef.current.turn, '#f59e0b');
      drawChart(speedCanvas, chartDataRef.current.speed, '#3b82f6');
    };
    paint();
    if (!recording) return;
    const id = setInterval(paint, 200);
    return () => clearInterval(id);
  }, [recording, events.length]);

  const overallScore = result ? (result.overall ?? result.overall_score ?? 0) : 0;
  const scoreColor =
    overallScore >= 75
      ? 'text-green-400'
      : overallScore >= 50
      ? 'text-amber-400'
      : 'text-red-400';

  return (
    <div className="min-h-screen bg-slate-950 text-white px-4 py-6 sm:py-8">
      <div className="max-w-4xl mx-auto">
        <button
          type="button"
          onClick={() => navigate('/instructor/today')}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Today&apos;s Lessons
        </button>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <Zap className="w-7 h-7 text-amber-400" /> DriveSense Live
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Booking ID: {bookingId} • {events.length} sensor samples captured
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider ${
              recording ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {recording ? '● REC' : result ? 'SCORED' : 'IDLE'}
          </span>
        </div>

        {!result ? (
          <Card variant="glass-dark" className="p-5 sm:p-6">
            {!recording && events.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center">
                  <Zap className="w-10 h-10 text-red-400" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Mount Phone on Dashboard</h2>
                <p className="text-slate-400 max-w-md mx-auto mb-6 text-sm sm:text-base">
                  Place the phone horizontally facing forward. Sensors detect harsh braking,
                  sudden acceleration, sharp turns, and speeding.
                </p>
                <div className="flex flex-wrap justify-center gap-6 mb-8 text-sm">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={speechEnabled}
                      onChange={(e) => setSpeechEnabled(e.target.checked)}
                      className="w-4 h-4 accent-red-500"
                    />
                    Voice Alerts
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={gpsEnabled}
                      onChange={(e) => setGpsEnabled(e.target.checked)}
                      className="w-4 h-4 accent-red-500"
                    />
                    GPS Speed
                  </label>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
                  <Button
                    onClick={startRecording}
                    size="lg"
                    className="flex-1 bg-red-600 hover:bg-red-700"
                  >
                    <Zap className="w-5 h-5" /> Start DriveSense
                  </Button>
                  <Button variant="secondary" size="lg" onClick={simulateEvent}>
                    <Activity className="w-5 h-5" /> Simulate Event
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {lastAlert && (
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-200 text-sm font-medium">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{lastAlert}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
                    <div className="flex items-center gap-2 text-xs text-slate-300 mb-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> Acceleration (m/s²)
                    </div>
                    <canvas ref={accelCanvas} width={320} height={96} className="w-full h-24" />
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
                    <div className="flex items-center gap-2 text-xs text-slate-300 mb-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Braking (m/s²)
                    </div>
                    <canvas ref={brakeCanvas} width={320} height={96} className="w-full h-24" />
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
                    <div className="flex items-center gap-2 text-xs text-slate-300 mb-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Turning (deg/s)
                    </div>
                    <canvas ref={turnCanvas} width={320} height={96} className="w-full h-24" />
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
                    <div className="flex items-center gap-2 text-xs text-slate-300 mb-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Speed (km/h)
                    </div>
                    <canvas ref={speedCanvas} width={320} height={96} className="w-full h-24" />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 bg-slate-900/90 border border-slate-800 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setSpeechEnabled((v) => !v)}
                    className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-200 hover:text-white"
                  >
                    {speechEnabled ? (
                      <Mic className="w-5 h-5 text-green-400" />
                    ) : (
                      <MicOff className="w-5 h-5 text-slate-500" />
                    )}
                    Voice Alerts: {speechEnabled ? 'ON' : 'OFF'}
                  </button>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={simulateEvent}>
                      <Activity className="w-4 h-4" /> + Simulate Spike
                    </Button>
                    {recording ? (
                      <Button
                        size="sm"
                        onClick={stopRecording}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        <StopCircle className="w-4 h-4" /> Stop Recording
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="success"
                        loading={submitting}
                        onClick={submitScore}
                      >
                        <CheckCircle2 className="w-4 h-4" /> Save Score ({events.length})
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </Card>
        ) : (
          <Card variant="glass-dark" className="p-6 sm:p-8 animate-fade-in">
            <div className="text-center mb-6">
              <div className={`text-6xl font-extrabold mb-1 ${scoreColor}`}>
                {overallScore}/100
              </div>
              <p className="text-slate-400 text-sm">DriveSense Overall Score</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {[
                { label: 'Clutch', value: result.breakdown?.clutch ?? result.clutch_score, cls: 'text-purple-400' },
                { label: 'Braking', value: result.breakdown?.braking ?? result.braking_score, cls: 'text-red-400' },
                { label: 'Steering', value: result.breakdown?.steering ?? result.steering_score, cls: 'text-amber-400' },
                { label: 'Speed', value: result.breakdown?.speed ?? result.speed_score, cls: 'text-blue-400' },
              ].map((s) => (
                <div key={s.label} className="text-center p-4 bg-slate-900 border border-slate-800 rounded-xl">
                  <div className={`text-2xl font-bold ${s.cls}`}>{s.value}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-300 mb-6">
              <div className="p-3 bg-slate-900/70 rounded-lg">
                Harsh brakes:{' '}
                <span className="font-bold text-white">
                  {result.incidents?.harshBrake ?? result.harsh_braking_count ?? 0}
                </span>
              </div>
              <div className="p-3 bg-slate-900/70 rounded-lg">
                Sudden accel:{' '}
                <span className="font-bold text-white">
                  {result.incidents?.suddenAccel ?? result.sudden_acceleration_count ?? 0}
                </span>
              </div>
              <div className="p-3 bg-slate-900/70 rounded-lg">
                Sharp turns:{' '}
                <span className="font-bold text-white">
                  {result.incidents?.sharpTurn ?? result.sharp_turn_count ?? 0}
                </span>
              </div>
              <div className="p-3 bg-slate-900/70 rounded-lg">
                Speeding:{' '}
                <span className="font-bold text-white">
                  {result.incidents?.speeding ?? result.speeding_incidents ?? 0}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={() => navigate('/instructor/today')} className="flex-1">
                Done
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  setResult(null);
                  setEvents([]);
                  eventsRef.current = [];
                }}
              >
                Retake
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
