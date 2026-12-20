import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  Calendar,
  LayoutDashboard,
  Zap,
  Users,
  Shield,
  ArrowRight,
  PlayCircle,
} from 'lucide-react';
import FeatureCard from '../components/common/FeatureCard';
import Footer from '../components/layout/Footer';

function WaterRippleOverlay() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const ripples = [];
    const wake = [];
    let lastX = null;
    let lastY = null;
    let lastSpawn = 0;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const spawnRipple = (x, y, strength = 1) => {
      ripples.push({
        x,
        y,
        r: 4,
        maxR: 65 + strength * 45,
        speed: 1.4 + strength * 0.9,
        alpha: Math.min(0.45, 0.25 + strength * 0.15),
        lineWidth: 1.5 + strength * 0.8,
      });
    };

    const handleMove = (e) => {
      const x = e.clientX;
      const y = e.clientY;
      const now = performance.now();

      if (lastX !== null && lastY !== null) {
        const dist = Math.hypot(x - lastX, y - lastY);
        wake.push({ x, y, r: Math.min(28, 10 + dist * 0.35), alpha: 0.22 });
        if (now - lastSpawn > 38 && dist > 6) {
          spawnRipple(x, y, Math.min(1.4, dist / 28));
          lastSpawn = now;
        }
      } else {
        spawnRipple(x, y, 0.8);
      }

      lastX = x;
      lastY = y;
    };

    const handleClick = (e) => {
      spawnRipple(e.clientX, e.clientY, 1.5);
      setTimeout(() => spawnRipple(e.clientX, e.clientY, 1.1), 110);
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Soft surface drag wake
      for (let i = wake.length - 1; i >= 0; i--) {
        const w = wake[i];
        w.r += 0.65;
        w.alpha *= 0.92;
        if (w.alpha < 0.01) {
          wake.splice(i, 1);
          continue;
        }
        const grad = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r);
        grad.addColorStop(0, `rgba(186, 230, 253, ${w.alpha})`);
        grad.addColorStop(0.55, `rgba(125, 211, 252, ${w.alpha * 0.35})`);
        grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Concentric water ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += rp.speed;
        const progress = rp.r / rp.maxR;
        const fade = Math.max(0, rp.alpha * (1 - progress));
        if (progress >= 1 || fade < 0.008) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.strokeStyle = `rgba(224, 242, 254, ${fade})`;
        ctx.lineWidth = Math.max(0.5, rp.lineWidth * (1 - progress * 0.6));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();

        // Inner refraction ring
        if (rp.r > 14) {
          ctx.strokeStyle = `rgba(165, 180, 252, ${fade * 0.5})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r - 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('click', handleClick, { passive: true });
    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('click', handleClick);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[5] pointer-events-none"
    />
  );
}

const crystalBtnPrimary =
  'group relative inline-flex items-center justify-center gap-2.5 px-8 py-3.5 text-lg font-semibold text-white rounded-2xl overflow-hidden ' +
  'bg-gradient-to-br from-sky-400/35 via-blue-500/30 to-indigo-500/35 backdrop-blur-xl ' +
  'border border-white/45 shadow-[0_8px_32px_rgba(56,189,248,0.28),inset_0_1px_1px_rgba(255,255,255,0.65),inset_0_-1px_1px_rgba(255,255,255,0.15)] ' +
  'transition-all duration-300 hover:-translate-y-0.5 hover:border-white/75 hover:shadow-[0_12px_40px_rgba(56,189,248,0.45),inset_0_1px_2px_rgba(255,255,255,0.9)] active:scale-[0.98]';

const crystalBtnSecondary =
  'group relative inline-flex items-center justify-center gap-2.5 px-8 py-3.5 text-lg font-semibold text-white/95 rounded-2xl overflow-hidden ' +
  'bg-white/10 backdrop-blur-xl border border-white/35 ' +
  'shadow-[0_8px_28px_rgba(15,23,42,0.35),inset_0_1px_1px_rgba(255,255,255,0.5)] ' +
  'transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/20 hover:border-white/60 hover:shadow-[0_12px_36px_rgba(186,230,253,0.28),inset_0_1px_2px_rgba(255,255,255,0.75)] active:scale-[0.98]';

const features = [
  {
    icon: Users,
    title: 'Smart Enrolment',
    description: 'Digital forms, document upload, instant course matching, and GST fee preview.',
    href: '/enrolment',
  },
  {
    icon: Calendar,
    title: 'Intelligent Scheduling',
    description: 'Conflict-free booking calendar across instructors, cars, and scooters.',
    href: '/bookings',
  },
  {
    icon: Zap,
    title: 'DriveSense AI',
    description: 'Real-time sensor feedback, voice alerts, and post-lesson driving scores.',
    href: '/dashboard',
    badge: 'Soon',
  },
  {
    icon: LayoutDashboard,
    title: 'Owner Dashboard',
    description: 'Revenue, first-attempt pass rates, vehicle costs, and pending dues.',
    href: '/dashboard',
  },
  {
    icon: Shield,
    title: 'Licence Tracking',
    description: 'Learner licence records, 30-day rule, RTO dates, and expiry alerts.',
    href: '/learners',
  },
  {
    icon: Car,
    title: 'Vehicle Ops',
    description: 'Service logs, insurance tracking, breakdown handling, and fine attribution.',
    href: '/dashboard',
    badge: 'Soon',
  },
];

const stats = [
  { value: '120+', label: 'Learners / Month', icon: Users },
  { value: '18', label: 'Dual-Control & Scooters', icon: Car },
  { value: '78%', label: 'First-Attempt Pass', icon: Shield },
  { value: '4', label: 'Structured Courses', icon: LayoutDashboard },
];

export default function Home() {
  return (
    <div className="min-h-screen relative text-white overflow-x-clip">
      {/* Animated gradient background */}
      <div className="animated-gradient-bg fixed inset-0 z-0" />

      {/* Interactive water surface ripple overlay (home page only) */}
      <WaterRippleOverlay />

      {/* Floating orbs for liquid glass depth */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary-500/20 blur-3xl animate-pulse" />
        <div
          className="absolute -bottom-40 -left-40 w-[28rem] h-[28rem] rounded-full bg-purple-500/20 blur-3xl animate-pulse"
          style={{ animationDelay: '2s' }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-400/10 blur-3xl animate-pulse"
          style={{ animationDelay: '4s' }}
        />
      </div>

      <main className="relative z-10 min-h-screen flex flex-col pt-16">
        {/* Hero Section */}
        <section className="flex-1 flex items-center justify-center px-4 py-20 md:py-28">
          <div className="max-w-5xl mx-auto text-center animate-fade-in">
            <div className="inline-flex items-center gap-2.5 glass px-4 py-2 rounded-full mb-8 animate-slide-up">
              <span className="w-2 h-2 rounded-full bg-success-400 animate-pulse" />
              <span className="text-white/90 text-xs sm:text-sm font-medium">
                New: DriveSense AI Companion — Live sensor feedback for every lesson
              </span>
            </div>

            <h1
              className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-white mb-6 tracking-tight animate-slide-up"
              style={{ animationDelay: '100ms' }}
            >
              FirstGear<span className="text-gradient"> Drive</span>
            </h1>

            <p
              className="text-lg sm:text-xl md:text-2xl text-white/80 max-w-3xl mx-auto mb-10 leading-relaxed animate-slide-up"
              style={{ animationDelay: '200ms' }}
            >
              The digital backbone for driving schools — from first enquiry to licence in hand.
              Enrolment, scheduling, progress tracking, AI coaching, and business intelligence in
              one platform.
            </p>

            <div
              className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up"
              style={{ animationDelay: '300ms' }}
            >
              <Link to="/enrolment" className={crystalBtnPrimary}>
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <Car className="w-5 h-5 relative z-10" />
                <span className="relative z-10">Start Enrolment</span>
              </Link>
              <Link to="/bookings" className={crystalBtnSecondary}>
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <Calendar className="w-5 h-5 relative z-10" />
                <span className="relative z-10">View Bookings</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Stats Preview */}
        <section className="px-4 py-12">
          <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {stats.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="glass-strong p-6 text-center card-hover animate-slide-up"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className="w-11 h-11 mx-auto mb-3 rounded-xl bg-gradient-to-br from-primary-500/80 to-purple-500/80 flex items-center justify-center shadow-lg shadow-primary-500/20">
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-3xl font-bold text-white tracking-tight">{stat.value}</p>
                  <p className="text-white/70 text-xs sm:text-sm mt-1">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Features Grid */}
        <section className="px-4 py-16 md:py-24">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12 animate-fade-in">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                Everything FirstGear Needs
              </h2>
              <p className="text-white/75 text-lg max-w-2xl mx-auto">
                Six core modules built around real driving school operations in Pune
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, i) => (
                <FeatureCard
                  key={feature.title}
                  {...feature}
                  className="animate-slide-up"
                  style={{ animationDelay: `${200 + i * 70}ms` }}
                />
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="px-4 pb-20">
          <div className="max-w-3xl mx-auto text-center glass-strong p-10 md:p-14 animate-fade-in">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to Digitise FirstGear?
            </h2>
            <p className="text-white/80 text-base sm:text-lg mb-8">
              Replace WhatsApp chats, whiteboards, and paper files with one streamlined platform.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/enrolment" className={crystalBtnPrimary}>
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <ArrowRight className="w-5 h-5 relative z-10" />
                <span className="relative z-10">Get Started</span>
              </Link>
              <Link to="/dashboard" className={crystalBtnSecondary}>
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <PlayCircle className="w-5 h-5 relative z-10" />
                <span className="relative z-10">Owner Dashboard</span>
              </Link>
            </div>
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
}
