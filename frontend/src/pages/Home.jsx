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
import Button from '../components/ui/Button';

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
              <Link to="/enrolment">
                <Button size="xl">
                  <Car className="w-5 h-5" /> Start Enrolment
                </Button>
              </Link>
              <Link to="/bookings">
                <Button variant="secondary" size="xl">
                  <Calendar className="w-5 h-5" /> View Bookings
                </Button>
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
              <Link to="/enrolment">
                <Button size="xl">
                  <ArrowRight className="w-5 h-5" /> Get Started
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button variant="secondary" size="xl">
                  <PlayCircle className="w-5 h-5" /> Owner Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
}
