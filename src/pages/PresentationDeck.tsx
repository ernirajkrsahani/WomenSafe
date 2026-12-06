import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Presentation,
  MessageSquare,
  Vibrate,
  Mic,
  VolumeX,
  Headphones,
  BatteryWarning,
  Calculator,
  Lock,
  Flashlight,
  PhoneCall,
  Camera,
  MapPin,
  Route,
  Users,
  HeartPulse,
  Cpu,
  CheckCircle2,
  BookOpen,
  ExternalLink,
  Smartphone,
  Server,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { Badge } from '../components/Badge';

interface PresentationDeckProps {
  onNavigateFeature: (tab: ActiveTab) => void;
  onOpenFakeCall: () => void;
  onOpenStealthCover: () => void;
  onOpenMedicalId: () => void;
}

interface SlideMeta {
  id: number;
  tag: string;
  title: string;
  speakerNotes: string;
}

const SLIDES: SlideMeta[] = [
  {
    id: 1,
    tag: 'TITLE & ACADEMIC IDENTITY',
    title: 'Women Safety Shake-to-Trigger System (SafeHer)',
    speakerNotes:
      'Namaste respected guide Mr. Mansingh Meena aur panel members. Aaj hum apna project "SafeHer — Women Safety Shake-to-Trigger System" present kar rahe hain jo Web PWA aur Native Android dono par real-time emergency response deta hai.',
  },
  {
    id: 2,
    tag: 'PROBLEM & LITERATURE GAP',
    title: 'Core Problem & Existing System Limitations',
    speakerNotes:
      'NCRB ke mutabik 4,45,256+ mahila apradh cases report hue. Emergency mein fight-or-flight stress ki wajah se phone unlock karke SOS dabane mein 5-10 second waste hote hain. My Safetipin, bSafe, Raksha aur phone SOS coercion, offline dead-zones, aur Android Doze Mode mein fail ho jate hain.',
  },
  {
    id: 3,
    tag: 'SYSTEM ARCHITECTURE (DFD)',
    title: 'End-to-End 3-Tier Architecture & Live Data Flow',
    speakerNotes:
      'Yeh diagram dikhata hai ki kaise triggers se signal React + Capacitor Bridge ke through aata hai, local cache + audio/photo evidence capture hota hai, Express server Twilio/Fast2SMS/WhatsApp/Voice chalata hai, aur guardians ko live tracking link milta hai.',
  },
  {
    id: 4,
    tag: 'MODULE 1 • DETECTION',
    title: 'Smart Hands-Free & Stealth SOS Triggers',
    speakerNotes:
      'SafeHer mein multi-modal triggers hain: 1-Tap SOS & Android Home Widget, Background Shake Sensor, Voice Safe-Word "Bachao", AI Scream FFT Detector, Earbuds Triple-Tap, Low-Battery 10% Last Gasp Alert, aur Stealth Calculator Cover (911=).',
  },
  {
    id: 5,
    tag: 'MODULE 2 • ANTI-COERCION',
    title: 'Smart Countdown, Duress PIN & Self-Defense',
    speakerNotes:
      'Agar attacker phone chheen kar Cancel dabwaye to Duress Panic PIN (9999) screen par "Alert Cancelled" dikha kar attacker ko dhokha deta hai aur chupchap Silent SOS bhejta hai. Saath mein Fake Incoming Call, 3200Hz Whistle, Torch Strobe, aur Screen Wake Lock hai.',
  },
  {
    id: 6,
    tag: 'MODULE 3 • DISPATCH & PROOF',
    title: 'Auto-Evidence & 4-Layer Emergency Dispatch',
    speakerNotes:
      'Real SOS confirm hote hi 10s Ambient Audio aur zero-flash Camera Photo capture hoti hai. Server Twilio SMS, Fast2SMS, WhatsApp, aur Automated TwiML Voice Call bhejta hai — aur internet na hone par Android Offline SIM SMS aur Peer Bluetooth Beacon fallback karta hai.',
  },
  {
    id: 7,
    tag: 'MODULE 4 • PREVENTION & RESCUE',
    title: 'Smart Travel, Maps, Medical ID & Guardian Portal',
    speakerNotes:
      'Safar se pehle Safe-Route Score (0-100) aur Cab/Driver details log hoti hain. Chalte safar mein 5-min unusual stop aur route deviation monitor hota hai. Guardians bina app install kiye ?track= aur ?respond= link se live map dekhkar "On My Way" confirm kar sakte hain.',
  },
  {
    id: 8,
    tag: 'ALGORITHM & SEQUENCE',
    title: 'Accelerometer G-Force Physics & Sequence Flow',
    speakerNotes:
      'Net acceleration A = sqrt(X^2 + Y^2 + Z^2) aur G-force = A / 9.81 calculate hota hai. Walking (~2.0G) aur single phone drop (>4.0G) ko time-window filter ignore karta hai, sirf intentional multi-directional shake (>2.8G) par SOS trigger hota hai.',
  },
  {
    id: 9,
    tag: 'TESTING & BENCHMARKS',
    title: 'Latency Comparison, Accuracy & Test Results',
    speakerNotes:
      'Proposed Shake-to-Trigger system 12.5 seconds mein alert bhejta hai vs Manual SOS ke 25 seconds (>50% faster). False-positive accuracy 93.5% se 98.5% hai, aur codebase ke saare 10 Vitest suites pass hain.',
  },
  {
    id: 10,
    tag: 'TECHNOLOGY STACK',
    title: 'Complete Full-Stack & Hardware Technology Matrix',
    speakerNotes:
      'Frontend React 18 + TypeScript + Tailwind + Framer Motion par bana hai. Hardware/AI Web APIs, OpenStreetMap/Overpass/OSRM, Node.js/Express, Twilio/Fast2SMS, Supabase PostgreSQL RLS, aur Capacitor 9 Java Android service integrate kiye gaye hain.',
  },
  {
    id: 11,
    tag: 'CONCLUSION & REFERENCES',
    title: 'Conclusion, Future Scope & Research References',
    speakerNotes:
      'SafeHer 0-click protection, offline resilience, aur two-way guardian coordination ek saath deta hai. Future mein CNN edge scream model, BLE smart ring wearable, aur direct ERSS 112 CAD API integration planned hai.',
  },
];

export const PresentationDeck: React.FC<PresentationDeckProps> = ({
  onNavigateFeature,
  onOpenFakeCall,
  onOpenStealthCover,
  onOpenMedicalId,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const totalSlides = SLIDES.length;
  const currentSlide = SLIDES[slideIndex];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setSlideIndex((i) => Math.min(totalSlides - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setSlideIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [totalSlides]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div
      ref={containerRef}
      className={`max-w-6xl mx-auto space-y-4 pb-16 ${
        isFullscreen ? 'bg-[#faf8f5] p-6 sm:p-10 overflow-y-auto h-screen max-w-none' : ''
      }`}
    >
      <div className="cream-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="cream-icon-container">
            <Presentation className="w-4 h-4 text-[#cb4b39]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#18181b]">VGU Report PPT Deck</span>
              <Badge>
                SLIDE {slideIndex + 1} / {totalSlides}
              </Badge>
            </div>
            <p className="text-[11px] font-mono text-[#71717a]">
              VGU Jaipur • Session 2026–2027 • Use ← / → Arrow Keys
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`cream-btn-secondary text-xs py-1.5 px-3 ${
              showNotes ? 'border-[#cb4b39] text-[#cb4b39]' : ''
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{showNotes ? 'Hide Notes' : 'Speaker Notes'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="cream-btn-secondary text-xs py-1.5 px-3"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
            disabled={slideIndex === 0}
            className="cream-btn-secondary text-xs py-1.5 px-3 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={() => setSlideIndex((i) => Math.min(totalSlides - 1, i + 1))}
            disabled={slideIndex === totalSlides - 1}
            className="cream-btn-primary text-xs py-1.5 px-3.5 disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSlideIndex(idx)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-mono whitespace-nowrap border transition ${
              idx === slideIndex
                ? 'bg-[#cb4b39] text-white border-[#cb4b39] font-bold'
                : 'bg-white text-[#52525b] border-[#f3e8e6] hover:border-[#cb4b39]/40'
            }`}
          >
            {s.id}. {s.tag.split('•')[0].trim()}
          </button>
        ))}
      </div>

      <div className="cream-card p-6 sm:p-10 min-h-[480px] bg-gradient-to-br from-white via-white to-[#faf8f5] relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            <div className="border-b border-[#f3e8e6] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <Badge>{currentSlide.tag}</Badge>
                <h2 className="text-xl sm:text-3xl font-bold text-[#18181b] mt-2">
                  {currentSlide.title}
                </h2>
              </div>
              <span className="font-mono text-xs text-[#71717a]">
                {String(currentSlide.id).padStart(2, '0')} / {totalSlides}
              </span>
            </div>

            {currentSlide.id === 1 && (
              <div className="space-y-6">
                <div className="p-5 rounded-[16px] bg-[#fcedeb]/60 border border-[#f3e8e6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#cb4b39] text-white flex items-center justify-center shadow-md">
                      <ShieldAlert className="w-8 h-8" />
                    </div>
                    <div>
                      <div className="text-xs font-mono font-bold uppercase text-[#cb4b39]">
                        Vivekananda Global University (VGU), Jaipur
                      </div>
                      <h3 className="text-xl font-bold text-[#18181b]">
                        SafeHer — Women Safety Shake-to-Trigger System
                      </h3>
                      <p className="text-xs text-[#52525b] font-mono">
                        A Comprehensive Academic Research Study (Session 2026–2027)
                      </p>
                    </div>
                  </div>
                  <Badge variant="success">WEB PWA + ANDROID APK</Badge>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 p-4 rounded-[14px] border border-[#f3e8e6] bg-white">
                    <h4 className="text-xs font-mono font-bold uppercase text-[#71717a] mb-3">
                      Submitted By
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="border-b border-[#f3e8e6] text-[#71717a] font-mono">
                            <th className="py-2 pr-3">Student Name</th>
                            <th className="py-2 pr-3">Program / Branch</th>
                            <th className="py-2">Enrollment / Roll No.</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f3e8e6]/60">
                          <tr>
                            <td className="py-2 font-bold text-[#18181b]">Niraj Kr Sahani</td>
                            <td className="py-2">B.Tech CSE</td>
                            <td className="py-2 font-mono">23TEC2CS443</td>
                          </tr>
                          <tr>
                            <td className="py-2 font-bold text-[#18181b]">Anamika Sharma</td>
                            <td className="py-2">BPT</td>
                            <td className="py-2 font-mono">23MED2PT027</td>
                          </tr>
                          <tr>
                            <td className="py-2 font-bold text-[#18181b]">Anmol</td>
                            <td className="py-2">B.Tech CSE</td>
                            <td className="py-2 font-mono">23TEC2CS203</td>
                          </tr>
                          <tr>
                            <td className="py-2 font-bold text-[#18181b]">Shivani Kumari</td>
                            <td className="py-2">B.Tech CSE</td>
                            <td className="py-2 font-mono">23TEC2CS754</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="p-5 rounded-[14px] border border-[#f3e8e6] bg-[#faf8f5] flex flex-col justify-between space-y-4">
                    <div>
                      <span className="text-[11px] font-mono uppercase text-[#71717a]">Submitted To</span>
                      <div className="text-base font-bold text-[#18181b] mt-1">Mr. Mansingh Meena</div>
                      <p className="text-xs text-[#52525b] mt-0.5">
                        Department of Electrical Engineering<br />
                        Vivekananda Global University, Jaipur
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentSlide.id === 2 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-[14px] bg-[#fcedeb]/60 border border-[#f3e8e6]">
                    <div className="text-2xl font-mono font-bold text-[#cb4b39]">445,256+</div>
                    <div className="text-xs font-bold text-[#18181b] mt-1">NCRB Crime Instances</div>
                    <p className="text-xs text-[#52525b] mt-1">Rising incidents demand 0-click SOS.</p>
                  </div>
                  <div className="p-4 rounded-[14px] bg-[#faf8f5] border border-[#f3e8e6]">
                    <div className="text-2xl font-mono font-bold text-[#18181b]">5–10 sec</div>
                    <div className="text-xs font-bold text-[#18181b] mt-1">Fight-or-Flight Delay</div>
                    <p className="text-xs text-[#52525b] mt-1">Manual unlock fails under acute stress.</p>
                  </div>
                  <div className="p-4 rounded-[14px] bg-[#faf8f5] border border-[#f3e8e6]">
                    <div className="text-2xl font-mono font-bold text-[#18181b]">Doze &amp; Coercion</div>
                    <div className="text-xs font-bold text-[#18181b] mt-1">Background &amp; Offline Gaps</div>
                    <p className="text-xs text-[#52525b] mt-1">OS kills background apps; offline zones block data.</p>
                  </div>
                </div>

                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-[#f3e8e6] font-mono text-[#71717a]">
                        <th className="py-2 pr-3">Existing App</th>
                        <th className="py-2 pr-3">Limitation</th>
                        <th className="py-2">SafeHer Solution</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f3e8e6]/60">
                      <tr>
                        <td className="py-2 font-bold">My Safetipin</td>
                        <td className="py-2 text-[#52525b]">Safety scores only; no instant SOS.</td>
                        <td className="py-2 text-emerald-700 font-semibold">Safe-Route Scoring + 8-Way SOS</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-bold">bSafe</td>
                        <td className="py-2 text-[#52525b]">Voice fails in loud traffic.</td>
                        <td className="py-2 text-emerald-700 font-semibold">Shake + Earbuds + Scream FFT + Duress PIN</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-bold">Raksha</td>
                        <td className="py-2 text-[#52525b]">Needs physical volume buttons.</td>
                        <td className="py-2 text-emerald-700 font-semibold">0-Click Shake + Calculator Cover</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {currentSlide.id === 3 && (
              <div className="p-4 rounded-[16px] bg-[#faf8f5] border border-[#f3e8e6] overflow-x-auto">
                <svg viewBox="0 0 920 240" className="w-full min-w-[660px] h-auto">
                  <defs>
                    <marker id="rep-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                      <path d="M0,0 L0,6 L8,3 z" fill="#cb4b39" />
                    </marker>
                  </defs>
                  <rect x="16" y="25" width="180" height="190" rx="14" fill="#ffffff" stroke="#cb4b39" strokeWidth="2" />
                  <text x="106" y="55" textAnchor="middle" fontSize="12" fontWeight="700" fill="#cb4b39">1. TRIGGERS</text>
                  <text x="106" y="85" textAnchor="middle" fontSize="11" fill="#18181b">Shake / Widget / Voice</text>
                  <text x="106" y="110" textAnchor="middle" fontSize="11" fill="#18181b">Scream FFT / Earbuds</text>
                  <text x="106" y="135" textAnchor="middle" fontSize="11" fill="#18181b">Battery &lt;10% / Calc 911=</text>
                  <line x1="196" y1="120" x2="246" y2="120" stroke="#cb4b39" strokeWidth="2.5" markerEnd="url(#rep-arrow)" />

                  <rect x="250" y="25" width="200" height="190" rx="14" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
                  <text x="350" y="55" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">2. SAFEHER CORE</text>
                  <text x="350" y="85" textAnchor="middle" fontSize="11" fill="#18181b">React 18 + Capacitor 9</text>
                  <text x="350" y="110" textAnchor="middle" fontSize="11" fill="#cb4b39" fontWeight="700">Duress PIN + WakeLock</text>
                  <text x="350" y="135" textAnchor="middle" fontSize="11" fill="#18181b">GPS Fix + Audio + Photo</text>
                  <line x1="450" y1="120" x2="500" y2="120" stroke="#cb4b39" strokeWidth="2.5" markerEnd="url(#rep-arrow)" />

                  <rect x="504" y="25" width="195" height="190" rx="14" fill="#ffffff" stroke="#cb4b39" strokeWidth="2" />
                  <text x="601" y="55" textAnchor="middle" fontSize="12" fontWeight="700" fill="#cb4b39">3. RELAY &amp; SIM</text>
                  <text x="601" y="85" textAnchor="middle" fontSize="11" fill="#18181b">Express / Twilio / Fast2SMS</text>
                  <text x="601" y="110" textAnchor="middle" fontSize="11" fill="#18181b">WhatsApp + Voice Call</text>
                  <text x="601" y="135" textAnchor="middle" fontSize="11" fill="#18181b">Offline SIM + Peer Beacon</text>
                  <line x1="699" y1="120" x2="749" y2="120" stroke="#cb4b39" strokeWidth="2.5" markerEnd="url(#rep-arrow)" />

                  <rect x="753" y="25" width="152" height="190" rx="14" fill="#0f172a" />
                  <text x="829" y="55" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffffff">4. GUARDIANS</text>
                  <text x="829" y="85" textAnchor="middle" fontSize="11" fill="#e2e8f0">Live Map (?track=)</text>
                  <text x="829" y="110" textAnchor="middle" fontSize="11" fill="#e2e8f0">2-Way (?respond=)</text>
                  <text x="829" y="135" textAnchor="middle" fontSize="11" fill="#fca5a5">Supabase RLS Sync</text>
                </svg>
              </div>
            )}

            {currentSlide.id === 4 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { icon: ShieldAlert, title: 'Manual & Widget SOS', desc: 'Dashboard CTA + Android Home Widget.' },
                    { icon: Vibrate, title: 'Shake Sensor (24/7)', desc: 'DeviceMotion + Java ForegroundService.' },
                    { icon: Mic, title: 'Voice Safe-Word', desc: 'Triggers on spoken "Bachao" / custom word.' },
                    { icon: Cpu, title: 'AI Scream Detector', desc: 'FFT 1000–3600Hz energy spike analysis.' },
                    { icon: Headphones, title: 'Earbuds Triple-Tap', desc: 'MediaSession 3 taps in 3 seconds.' },
                    { icon: BatteryWarning, title: 'Low-Battery Alert', desc: 'Auto GPS SOS below 10% battery.' },
                    { icon: Calculator, title: 'Stealth Calculator', desc: 'Working calculator; 911= fires SOS.' },
                    { icon: Route, title: 'Journey Anomaly', desc: 'Flags 5-min stops & route deviations.' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="p-3.5 rounded-[14px] border border-[#f3e8e6] bg-white space-y-1.5">
                        <Icon className="w-4 h-4 text-[#cb4b39]" />
                        <div className="text-xs font-bold text-[#18181b]">{item.title}</div>
                        <p className="text-[11px] text-[#71717a]">{item.desc}</p>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => onNavigateFeature('sos')} className="cream-btn-primary text-xs py-2 px-4">
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Emergency SOS</span>
                  </button>
                  <button type="button" onClick={onOpenStealthCover} className="cream-btn-secondary text-xs py-2 px-4">
                    <span>Demo Stealth Calculator</span>
                  </button>
                </div>
              </div>
            )}

            {currentSlide.id === 5 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-[14px] border border-[#cb4b39]/30 bg-[#fcedeb]/40 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#cb4b39]">
                    <Lock className="w-4 h-4" />
                    <span>Duress Panic PIN</span>
                  </div>
                  <p className="text-xs text-[#52525b]">PIN 1234 cancels; PIN 9999 shows &quot;Alert Cancelled&quot; while dispatching silent SOS.</p>
                </div>
                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#18181b]">
                    <VolumeX className="w-4 h-4 text-[#cb4b39]" />
                    <span>Silent Mode &amp; WakeLock</span>
                  </div>
                  <p className="text-xs text-[#52525b]">Suppresses siren/vibration when hiding while keeping screen awake.</p>
                </div>
                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#18181b]">
                    <Flashlight className="w-4 h-4 text-[#cb4b39]" />
                    <span>Strobe, Whistle &amp; Fake Call</span>
                  </div>
                  <p className="text-xs text-[#52525b]">Torch strobe, 3200Hz whistle, &amp; realistic Fake Incoming Call escape.</p>
                  <button type="button" onClick={onOpenFakeCall} className="cream-btn-secondary text-xs py-1.5 px-3 mt-1">
                    <PhoneCall className="w-3.5 h-3.5 text-[#cb4b39]" />
                    <span>Demo Fake Call</span>
                  </button>
                </div>
              </div>
            )}

            {currentSlide.id === 6 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-[14px] border border-[#f3e8e6] bg-white space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#18181b]">
                    <Camera className="w-4 h-4 text-[#cb4b39]" />
                    <span>Auto Audio &amp; Photo Evidence</span>
                  </div>
                  <p className="text-xs text-[#52525b]">
                    10s MediaRecorder ambient audio + zero-flash rear camera snapshot stored in Activity Logs &amp; uploaded to <code className="font-mono">/api/evidence</code>.
                  </p>
                  <button type="button" onClick={() => onNavigateFeature('history')} className="cream-btn-secondary text-xs py-1.5 px-3">
                    View Activity Logs
                  </button>
                </div>
                <div className="p-5 rounded-[14px] border border-[#f3e8e6] bg-white space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#18181b]">
                    <Server className="w-4 h-4 text-[#cb4b39]" />
                    <span>4-Layer Dispatch Pipeline</span>
                  </div>
                  <p className="text-xs text-[#52525b]">
                    Twilio SMS / Fast2SMS / WhatsApp + Automated Voice Call + Android Offline SIM <code className="font-mono">SmsManager</code> + Offline Peer Beacon.
                  </p>
                  <button type="button" onClick={() => onNavigateFeature('workflow')} className="cream-btn-secondary text-xs py-1.5 px-3">
                    Open Alert Hub
                  </button>
                </div>
              </div>
            )}

            {currentSlide.id === 7 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#18181b]">
                    <Route className="w-4 h-4 text-[#cb4b39]" />
                    <span>Cab Logger &amp; Deviation</span>
                  </div>
                  <p className="text-xs text-[#52525b]">Vehicle/Driver details + 5-min stop &amp; route deviation monitor.</p>
                </div>
                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#18181b]">
                    <MapPin className="w-4 h-4 text-[#cb4b39]" />
                    <span>Safe-Route &amp; Dark Spots</span>
                  </div>
                  <p className="text-xs text-[#52525b]">Overpass police/hospitals, OSRM 0–100 score, &amp; shared unsafe pins.</p>
                </div>
                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#18181b]">
                    <Users className="w-4 h-4 text-[#cb4b39]" />
                    <span>2-Way Portal &amp; Medical ID</span>
                  </div>
                  <p className="text-xs text-[#52525b]">Live <code className="font-mono">?track=</code> / <code className="font-mono">?respond=</code> + Blood Group ID + Hindi/English UI.</p>
                  <button type="button" onClick={onOpenMedicalId} className="text-[11px] font-mono text-[#cb4b39] hover:underline">
                    Open Medical ID →
                  </button>
                </div>
              </div>
            )}

            {currentSlide.id === 8 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="p-5 rounded-[14px] border border-[#f3e8e6] bg-white space-y-3">
                  <h4 className="text-xs font-mono font-bold uppercase text-[#cb4b39]">
                    Accelerometer G-Force Filtering Algorithm
                  </h4>
                  <div className="p-3 rounded-[10px] bg-[#faf8f5] font-mono text-xs space-y-1">
                    <div>Net Acceleration: A = √(X² + Y² + Z²)</div>
                    <div>G-Force: G = A / 9.81 m/s²</div>
                    <div className="text-[#cb4b39] font-bold">Threshold: &gt; 2.8G (Time-Window Filtered)</div>
                  </div>
                </div>
                <div className="p-5 rounded-[14px] border border-[#f3e8e6] bg-[#faf8f5] space-y-2 text-xs font-mono">
                  <div>1. Vigorous Shake Detected</div>
                  <div>2. SensorManager / DeviceMotion → G &gt; 2.8G</div>
                  <div>3. GPS Fix Acquired (3–5s) + Google Maps URL</div>
                  <div>4. Relay / Offline SIM Dispatches Alerts</div>
                </div>
              </div>
            )}

            {currentSlide.id === 9 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="p-5 rounded-[14px] border border-[#f3e8e6] bg-white space-y-4">
                  <h4 className="text-xs font-mono font-bold uppercase text-[#71717a]">
                    Latency Comparison (Report Benchmark)
                  </h4>
                  <div className="space-y-3 text-xs font-mono">
                    <div>
                      <div className="flex justify-between mb-1 text-[#cb4b39] font-bold">
                        <span>Shake-to-Trigger</span>
                        <span>12.5s (&gt;50% Faster)</span>
                      </div>
                      <div className="w-full h-6 rounded bg-[#fcedeb] overflow-hidden flex text-[10px] text-white">
                        <div className="bg-[#cb4b39] w-[50%] flex items-center justify-center">12.5s Total</div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1 text-[#52525b]">
                        <span>Manual SOS Launch</span>
                        <span>25.0s</span>
                      </div>
                      <div className="w-full h-6 rounded bg-zinc-600 text-[10px] text-white flex items-center justify-center">
                        25.0s Total
                      </div>
                    </div>
                  </div>
                </div>
                <div className="p-5 rounded-[14px] border border-[#f3e8e6] bg-white text-xs space-y-2">
                  <h4 className="text-xs font-mono font-bold uppercase text-[#71717a]">Accuracy Table</h4>
                  <div>Walking: <strong>98.5%</strong> (Ignored)</div>
                  <div>Bumpy Bus: <strong>95.0%</strong> (Ignored)</div>
                  <div>Phone Drop: <strong>96.0%</strong> (Ignored)</div>
                  <div>Intentional Shake: <strong className="text-[#cb4b39]">93.5%</strong> (Triggered)</div>
                </div>
              </div>
            )}

            {currentSlide.id === 10 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white space-y-1.5">
                  <strong className="text-[#cb4b39] font-mono">FRONTEND &amp; MAPS</strong>
                  <p>React 18, TypeScript, Vite 6, Tailwind, Framer Motion, Leaflet, OSM, Overpass, OSRM</p>
                </div>
                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white space-y-1.5">
                  <strong className="text-[#cb4b39] font-mono">BACKEND &amp; CLOUD</strong>
                  <p>Node.js, Express, Twilio SMS/WhatsApp/Voice, Fast2SMS, Supabase PostgreSQL RLS</p>
                </div>
                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white space-y-1.5">
                  <strong className="text-[#cb4b39] font-mono">ANDROID &amp; TESTS</strong>
                  <p>Capacitor 9, Java ForegroundService, SmsManager, Home Widget, Vitest (10 Suites)</p>
                </div>
              </div>
            )}

            {currentSlide.id === 11 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white space-y-2">
                  <strong className="text-[#cb4b39] font-mono uppercase block">Conclusion &amp; Future Scope</strong>
                  <p className="text-[#52525b]">
                    SafeHer cuts emergency response time by &gt;50% with 0-click protection. Future: On-device CNN model, BLE Smart Ring, &amp; direct 112 CAD API.
                  </p>
                </div>
                <div className="p-4 rounded-[14px] border border-[#f3e8e6] bg-white space-y-1.5">
                  <div className="flex items-center gap-1.5 font-mono font-bold text-[#71717a]">
                    <BookOpen className="w-3.5 h-3.5 text-[#cb4b39]" />
                    <span>References</span>
                  </div>
                  <p className="text-[#52525b]">
                    NCRB India Report, Lawanya et al., Rajendran (IEEE), Markavathi et al., Blessing Okpala, Android &amp; Google Location Docs.
                  </p>
                  <button type="button" onClick={() => onNavigateFeature('dashboard')} className="cream-btn-primary text-xs py-1.5 px-3 mt-2">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Back to App</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {showNotes && (
        <div className="p-4 rounded-[14px] bg-[#0f172a] text-white text-xs space-y-1">
          <div className="text-[10px] font-mono uppercase text-[#fca5a5] font-bold">
            Speaker Notes (Slide {currentSlide.id})
          </div>
          <p className="leading-relaxed text-zinc-200">{currentSlide.speakerNotes}</p>
        </div>
      )}
    </div>
  );
};
