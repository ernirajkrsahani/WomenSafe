import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldAlert,
  Sparkles,
  Vibrate,
  Mic,
  Headphones,
  Lock,
  PhoneCall,
  PhoneOff,
  Flashlight,
  VolumeX,
  Volume2,
  Camera,
  Route,
  Users,
  HeartPulse,
  Globe,
  Smartphone,
  Server,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Radio,
  Play,
  ExternalLink,
  MicOff,
  WifiOff,
  Clock,
  BatteryWarning,
  Navigation2,
  Bluetooth,
  Database,
  FileText,
  Phone,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { Badge } from '../components/Badge';
import { PhoneFrame } from '../components/showcase/PhoneFrame';

interface VisualShowcaseProps {
  onNavigateFeature: (tab: ActiveTab) => void;
  onOpenFakeCall: () => void;
  onOpenStealthCover: () => void;
  onOpenMedicalId: () => void;
}

const JUMP_SECTIONS = [
  { id: 'vs-brand', label: 'Brand vs SafeHer (#01–#02)' },
  { id: 'vs-triggers', label: 'Triggers (#03–#11)' },
  { id: 'vs-defense', label: 'Defense (#12–#15)' },
  { id: 'vs-evidence', label: 'Evidence & Dispatch (#16–#20)' },
  { id: 'vs-travel', label: 'Maps & Cab (#21–#25)' },
  { id: 'vs-rescue', label: 'Guardian, Med ID & Logs (#26–#31)' },
  { id: 'vs-platform', label: 'Hindi, Privacy & APK (#32–#34)' },
];

const FeatureTag: React.FC<{ num: string; label?: string }> = ({ num, label }) => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#cb4b39] text-white font-mono text-[10px] font-bold tracking-wide shadow-sm">
    <span>FEATURE #{num}</span>
    {label && <span className="opacity-85">• {label}</span>}
  </span>
);

export const VisualShowcase: React.FC<VisualShowcaseProps> = ({
  onNavigateFeature,
  onOpenFakeCall,
  onOpenStealthCover,
  onOpenMedicalId,
}) => {
  // #01–#02 Safe Test Mode vs Real SOS
  const [heroTestMode, setHeroTestMode] = useState(true);

  // #03–#04 Shake & WakeLock Simulator
  const [shakeActive, setShakeActive] = useState(false);

  // #05–#06 Voice / Scream FFT Simulator
  const [screamActive, setScreamActive] = useState(false);

  // #07 Interactive Mini Stealth Calculator
  const [miniCalc, setMiniCalc] = useState('0');
  const [miniCalcSos, setMiniCalcSos] = useState(false);

  // #08–#09 Earbuds & Battery Simulators
  const [earbudTaps, setEarbudTaps] = useState(0);
  const [simBattery, setSimBattery] = useState(42);

  // #12 Interactive Dual-Phone Duress PIN Simulator
  const [duressPin, setDuressPin] = useState('');
  const [duressOutcome, setDuressOutcome] = useState<'idle' | 'real_cancel' | 'duress_sos'>('idle');

  // #13 Interactive Fake Call Simulator
  const [fakeCallPhase, setFakeCallPhase] = useState<'ringing' | 'connected'>('ringing');
  const [fakeCallSeconds, setFakeCallSeconds] = useState(14);

  // #14–#15 Night Strobe / Silent Toggle
  const [defenseMode, setDefenseMode] = useState<'strobe' | 'silent'>('strobe');

  // #16–#20 Online vs Offline Dispatch Mode
  const [dispatchOnline, setDispatchOnline] = useState(true);

  // #21–#25 Live Cab Deviation Simulator
  const [cabDeviated, setCabDeviated] = useState(false);

  // #26–#28 2-Way Guardian Acceptance Simulator
  const [guardianAccepted, setGuardianAccepted] = useState(false);

  // #29–#31 Medical ID / Helpline / Audit Log switcher inside Rescue Phone 2
  const [rescueTab, setRescueTab] = useState<'med' | 'helplines' | 'logs'>('med');

  // #32 Bilingual Live Preview
  const [previewLang, setPreviewLang] = useState<'en' | 'hi'>('en');

  useEffect(() => {
    if (fakeCallPhase !== 'connected') return;
    const id = window.setInterval(() => setFakeCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [fakeCallPhase]);

  const handleShakeDemo = () => {
    setShakeActive(true);
    window.setTimeout(() => setShakeActive(false), 3200);
  };

  const handleEarbudTap = () => {
    setEarbudTaps((prev) => (prev >= 3 ? 1 : prev + 1));
  };

  const pressMiniCalc = (k: string) => {
    if (k === 'AC') {
      setMiniCalc('0');
      setMiniCalcSos(false);
      return;
    }
    if (k === '=') {
      if (miniCalc === '911' || miniCalc === '112') {
        setMiniCalcSos(true);
        setMiniCalc('0');
      } else {
        setMiniCalc('24');
      }
      return;
    }
    setMiniCalcSos(false);
    setMiniCalc((prev) => (prev === '0' ? k : prev + k));
  };

  const handleDuressDigit = (d: string) => {
    if (d === 'CLR') {
      setDuressPin('');
      setDuressOutcome('idle');
      return;
    }
    if (d === 'OK') {
      if (duressPin === '1234') setDuressOutcome('real_cancel');
      else if (duressPin === '9999') setDuressOutcome('duress_sos');
      return;
    }
    if (duressPin.length < 4) {
      const next = duressPin + d;
      setDuressPin(next);
      if (next === '1234') setDuressOutcome('real_cancel');
      else if (next === '9999') setDuressOutcome('duress_sos');
    }
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-20">
      {/* Sticky Top Control Bar */}
      <div className="sticky top-2 z-30 cream-card p-3.5 sm:p-4 bg-white/95 backdrop-blur-md shadow-md space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="cream-icon-container">
              <Sparkles className="w-4 h-4 text-[#cb4b39]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-[#18181b]">
                  SafeHer Visual Feature Showcase
                </span>
                <Badge>ALL 34 FEATURES • 18 REAL SMARTPHONE MOCKUPS</Badge>
              </div>
              <p className="text-[11px] font-mono text-[#71717a]">
                Every feature #01 se #34 tak numbered real vertical smartphone frames ke saath
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateFeature('dashboard')}
            className="cream-btn-primary text-xs py-1.5 px-3.5"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {JUMP_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollTo(sec.id)}
              className="px-2.5 py-1 rounded-full text-[11px] font-mono whitespace-nowrap border bg-[#faf8f5] text-[#52525b] border-[#f3e8e6] hover:border-[#cb4b39] hover:text-[#cb4b39]"
            >
              {sec.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: HERO & DUAL REAL SMARTPHONE BRAND COMPARISON (#01–#02) */}
      <section id="vs-brand" className="space-y-6">
        <div className="cream-card p-6 sm:p-8 bg-gradient-to-br from-[#0f172a] to-[#271614] text-white space-y-3">
          <Badge>FEATURES #01–#34 COMPLETE ECOSYSTEM COMPARISON</Badge>
          <h1 className="text-2xl sm:text-4xl font-bold text-white">
            Apple / Samsung / Xiaomi Built-in SOS vs SafeHer
          </h1>
          <p className="text-sm text-zinc-300 max-w-3xl">
            Dono asli smartphones ko side-by-side compare karein — Left phone mein normal stock OS SOS hai, aur Right phone mein SafeHer ke saare **34 unique features (#01 se #34)** interactive live demos ke saath dikhte hain.
          </p>
        </div>

        <div className="cream-card p-6 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Left Realistic Smartphone: Built-in Brand SOS */}
          <div className="space-y-4 flex flex-col items-center">
            <span className="px-2.5 py-0.5 rounded-full bg-zinc-200 text-zinc-800 font-mono text-[10px] font-bold">
              MARKET BASELINE • STOCK OS SOS
            </span>
            <PhoneFrame title="Stock Phone SOS" subtitle="Built-in Brand Emergency" batteryPercent={72}>
              <div className="space-y-3 my-auto">
                <div className="p-3 rounded-2xl bg-zinc-200 text-center space-y-1">
                  <div className="text-[10px] font-mono text-zinc-500">SYSTEM ALERT</div>
                  <div className="text-xs font-bold text-zinc-800">Power Key Pressed 3x</div>
                </div>
                <div className="p-3 rounded-2xl bg-white border border-zinc-200 space-y-2 text-[11px]">
                  <div className="flex items-center gap-1.5 text-zinc-600">
                    <XCircle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>No Duress PIN (#12 missing)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-zinc-600">
                    <XCircle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>No Stealth Calculator (#07 missing)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-zinc-600">
                    <XCircle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>No Fake Call / Cab Monitor (#13, #25)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-zinc-600">
                    <XCircle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>No Audio/Photo Proof (#16–#17)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-zinc-600">
                    <XCircle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>No 2-Way Guardian Portal (#26)</span>
                  </div>
                </div>
                <div className="py-2.5 rounded-xl bg-zinc-300 text-center text-[11px] font-bold text-zinc-700">
                  SOS Stopped If Attacker Cancels
                </div>
              </div>
            </PhoneFrame>
            <div className="text-center max-w-xs">
              <h3 className="text-sm font-bold text-[#18181b]">Apple / Samsung / Xiaomi Stock SOS</h3>
              <p className="text-xs text-[#71717a] mt-1">
                Sirf power button emergency call/SMS bhejta hai — coercion, cab travel, ya silent khatre mein kaam nahi aata.
              </p>
            </div>
          </div>

          {/* Right Realistic Smartphone: SafeHer #01 & #02 */}
          <div className="space-y-4 flex flex-col items-center">
            <FeatureTag num="01 & #02" label="1-Tap SOS + Safe Test Mode" />
            <PhoneFrame
              title="SafeHer Shield"
              subtitle="4-Layer Active Protection"
              batteryPercent={84}
              dark
              featureBadge="#01–02"
            >
              <div className="space-y-2.5 my-auto">
                {/* Feature #02 Safe Test Switch inside phone */}
                <button
                  type="button"
                  onClick={() => setHeroTestMode((v) => !v)}
                  className="w-full p-2 rounded-xl bg-white/10 border border-white/15 flex items-center justify-between text-[10px] font-mono"
                >
                  <span className="text-zinc-200">#02 Safe Test Mode</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      heroTestMode ? 'bg-emerald-500/30 text-emerald-300' : 'bg-[#cb4b39] text-white'
                    }`}
                  >
                    {heroTestMode ? 'ON (SAFE PRACTICE)' : 'LIVE EMERGENCY'}
                  </span>
                </button>

                <div className="p-3 rounded-2xl bg-gradient-to-br from-[#cb4b39] to-[#991b1b] text-white text-center space-y-1 shadow-lg">
                  <ShieldAlert className="w-7 h-7 mx-auto" />
                  <div className="text-xs font-bold">#01 HOLD OR TAP PANIC SOS</div>
                  <div className="text-[10px] font-mono opacity-90">5s Haptic Countdown + Instant Siren</div>
                </div>

                <div className="p-2.5 rounded-2xl bg-white/10 border border-white/15 space-y-1.5 text-[10px]">
                  <div className="flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Shake, Voice, Scream, Calc, Earbuds (#03–#09)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Duress PIN 9999 + Fake Call + Silent (#12–#15)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Audio, Photo, Online + SIM SMS (#16–#20)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Safe Map + Cab + 2-Way Portal (#21–#34)</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateFeature('sos')}
                  className="w-full py-2 rounded-xl bg-emerald-600/30 border border-emerald-500/40 text-center text-[10px] font-mono text-emerald-200 font-bold"
                >
                  Open Real SOS Command Center →
                </button>
              </div>
            </PhoneFrame>
            <div className="text-center max-w-xs">
              <h3 className="text-sm font-bold text-[#cb4b39]">#01 Panic SOS &amp; #02 Safe Test Mode</h3>
              <p className="text-xs text-[#52525b] mt-1">
                5s haptic countdown (#01) ke saath full pipeline chalti hai, aur #02 Safe Test Mode se guardians ko disturb kiye bina practice test kar sakte hain.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: LIVE INTERACTIVE TRIGGER PHONES (#03–#11) */}
      <section id="vs-triggers" className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <Badge>FEATURES #03 – #11 • HANDS-FREE TRIGGERS, WAKELOCK, WIDGET &amp; TIMER</Badge>
            <h2 className="text-2xl font-bold text-[#18181b] mt-1">
              Har Trigger Smartphone Ke Andar Button Dabakar Real-Time Working Dekhein
            </h2>
          </div>
          <button type="button" onClick={() => onNavigateFeature('sos')} className="cream-btn-secondary text-xs py-1.5 px-3">
            <ExternalLink className="w-3.5 h-3.5 text-[#cb4b39]" />
            <span>Open Real SOS Hub</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {/* PHONE: Features #03 & #04 */}
          <div className="cream-card p-5 space-y-4 flex flex-col items-center">
            <FeatureTag num="03 & #04" label="Shake Sensor + WakeLock" />
            <motion.div
              animate={shakeActive ? { x: [-8, 8, -8, 8, -5, 5, 0], rotate: [-3, 3, -3, 3, 0] } : {}}
              transition={{ duration: 0.6, repeat: shakeActive ? 2 : 0 }}
            >
              <PhoneFrame
                title="Shake & WakeLock"
                subtitle="24×7 Foreground Service"
                dark={shakeActive}
                featureBadge="#03–04"
              >
                <div className="space-y-3 my-auto">
                  <div className="p-2.5 rounded-xl bg-[#0f172a] text-white text-[10px] font-mono flex items-center justify-between">
                    <span>🛡 #04 WakeLock ON</span>
                    <span className="text-emerald-400 font-bold">SCREEN AWAKE</span>
                  </div>
                  {shakeActive && (
                    <div className="p-2.5 rounded-xl bg-[#cb4b39] text-white text-[10px] font-mono font-bold text-center animate-pulse">
                      🚨 #03 3.4G SHAKE → SOS LAUNCHED!
                    </div>
                  )}
                  <div className="p-3 rounded-2xl bg-white border border-[#f3e8e6] text-[#18181b] space-y-1.5">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span>Accelerometer</span>
                      <span className={shakeActive ? 'text-[#cb4b39] font-bold' : ''}>
                        {shakeActive ? '3.4 G (TRIGGER)' : '0.9 G (Idle)'}
                      </span>
                    </div>
                    <svg viewBox="0 0 200 48" className="w-full h-12">
                      <polyline
                        fill="none"
                        stroke={shakeActive ? '#cb4b39' : '#71717a'}
                        strokeWidth="2.5"
                        points={
                          shakeActive
                            ? '0,24 20,20 40,6 60,42 80,4 100,44 120,6 140,40 160,12 180,26 200,24'
                            : '0,24 40,25 80,23 120,24 160,25 200,24'
                        }
                      />
                    </svg>
                  </div>
                  <button
                    type="button"
                    onClick={handleShakeDemo}
                    className="w-full py-2.5 rounded-xl bg-[#cb4b39] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow"
                  >
                    <Vibrate className="w-3.5 h-3.5" />
                    <span>{shakeActive ? 'Shaking Phone...' : 'Tap to Simulate Shake'}</span>
                  </button>
                </div>
              </PhoneFrame>
            </motion.div>
            <div className="text-left w-full space-y-1">
              <h3 className="text-sm font-bold text-[#18181b]">
                #03 Shake-to-Trigger &amp; #04 WakeLock + 24×7 Foreground Service
              </h3>
              <p className="text-xs text-[#52525b]">
                Phone hilate hi accelerometer SOS fire karta hai (#03) aur WakeLock + ForegroundService phone sleep/lock hone par bhi sensor zinda rakhta hai (#04).
              </p>
            </div>
          </div>

          {/* PHONE: Features #05 & #06 */}
          <div className="cream-card p-5 space-y-4 flex flex-col items-center">
            <FeatureTag num="05 & #06" label="Voice + AI Scream" />
            <PhoneFrame
              title="Audio Threat AI"
              subtitle="Speech + FFT Analyser"
              dark
              featureBadge="#05–06"
            >
              <div className="space-y-3 my-auto">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-[#fca5a5]">Band 1000–3600 Hz</span>
                  <span className={screamActive ? 'text-[#cb4b39] font-bold' : 'text-emerald-400'}>
                    {screamActive ? 'DISTRESS MATCHED!' : 'LISTENING'}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-1 h-24 px-2 py-2 bg-black/50 rounded-2xl border border-white/10">
                  {[20, 30, 25, 40, 88, 96, 92, 82, 45, 25, 18, 22].map((bar, idx) => (
                    <motion.div
                      key={idx}
                      animate={{
                        height: screamActive ? `${bar}%` : `${Math.max(12, bar * 0.25)}%`,
                      }}
                      transition={{ duration: 0.25 }}
                      className={`flex-1 rounded-t ${
                        screamActive && bar > 70 ? 'bg-[#cb4b39]' : 'bg-emerald-400/75'
                      }`}
                    />
                  ))}
                </div>

                <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 text-[11px] font-mono text-center">
                  {screamActive ? 'Matched #05: "Bachao!" & #06 Scream 🚨' : 'Say "Bachao" or Scream...'}
                </div>

                <button
                  type="button"
                  onClick={() => setScreamActive((v) => !v)}
                  className="w-full py-2.5 rounded-xl bg-[#cb4b39] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>{screamActive ? 'Reset Mic Monitor' : 'Simulate "Bachao" / Scream'}</span>
                </button>
              </div>
            </PhoneFrame>
            <div className="text-left w-full space-y-1">
              <h3 className="text-sm font-bold text-[#18181b]">
                #05 Voice Safe-Word &amp; #06 AI Scream Detector
              </h3>
              <p className="text-xs text-[#52525b]">
                &quot;Bachao&quot; safe-word bolne (#05) ya tez cheekh ki high-frequency spike detect hone (#06) par hands-free SOS chalta hai.
              </p>
            </div>
          </div>

          {/* PHONE: Feature #07 */}
          <div className="cream-card p-5 space-y-4 flex flex-col items-center">
            <FeatureTag num="07" label="Stealth Calculator Cover" />
            <PhoneFrame title="Calculator" subtitle="Disguised Secret App" featureBadge="#07">
              <div className="space-y-2.5 my-auto">
                {miniCalcSos && (
                  <div className="p-2 rounded-xl bg-[#fcedeb] border border-[#cb4b39]/40 text-[10px] font-mono font-bold text-[#cb4b39] text-center">
                    SILENT SOS SENT (SCREEN STAYED HIDDEN!)
                  </div>
                )}
                <div className="p-3 rounded-2xl bg-white border border-zinc-200 text-right space-y-0.5">
                  <div className="text-[10px] font-mono text-zinc-400">Secret Code: 911= or 112=</div>
                  <div className="font-mono text-3xl font-bold text-[#18181b]">{miniCalc}</div>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-xs font-mono">
                  {['7', '8', '9', 'AC', '4', '5', '6', '+', '1', '2', '3', '-', '0', '.', '112', '='].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => pressMiniCalc(k)}
                      className={`py-2.5 rounded-xl font-bold ${
                        k === '='
                          ? 'bg-[#cb4b39] text-white'
                          : k === 'AC'
                          ? 'bg-[#fcedeb] text-[#cb4b39]'
                          : 'bg-white border border-zinc-200 text-[#18181b]'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <div className="text-[10px] font-mono text-center text-[#71717a]">
                  Phone ke andar <strong>9 1 1 =</strong> type karke test karein!
                </div>
              </div>
            </PhoneFrame>
            <div className="text-left w-full space-y-1">
              <h3 className="text-sm font-bold text-[#18181b]">#07 Stealth Disguised Calculator Cover</h3>
              <p className="text-xs text-[#52525b]">
                Screen par normal Calculator chalta hai; <code className="font-mono">911=</code> ya <code className="font-mono">112=</code> dabate hi chupchap SOS dispatch hota hai.
              </p>
              <button type="button" onClick={onOpenStealthCover} className="text-[11px] font-mono text-[#cb4b39] hover:underline">
                Launch Fullscreen Calculator →
              </button>
            </div>
          </div>

          {/* PHONE: Feature #08 */}
          <div className="cream-card p-5 space-y-4 flex flex-col items-center">
            <FeatureTag num="08" label="Bluetooth / Earbuds 3x Tap" />
            <PhoneFrame title="Headset Trigger" subtitle="Pocket-Safe SOS" featureBadge="#08">
              <div className="space-y-3.5 my-auto text-center">
                <div className="w-16 h-16 rounded-full bg-[#0f172a] text-white flex items-center justify-center mx-auto shadow-lg">
                  <Headphones className="w-8 h-8" />
                </div>
                <div className="text-xs font-bold text-[#18181b]">TWS Earbuds Connected</div>
                <div className="flex justify-center gap-1.5 text-[10px] font-mono font-bold">
                  {[1, 2, 3].map((n) => (
                    <span
                      key={n}
                      className={`px-2.5 py-1.5 rounded-full ${
                        earbudTaps >= n
                          ? 'bg-[#cb4b39] text-white shadow'
                          : 'bg-white border border-zinc-200 text-zinc-400'
                      }`}
                    >
                      TAP {n}
                    </span>
                  ))}
                </div>
                {earbudTaps === 3 && (
                  <div className="p-2 rounded-xl bg-[#fcedeb] text-[11px] font-mono font-bold text-[#cb4b39]">
                    🚨 3x MEDIA KEY → SOS TRIGGERED!
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleEarbudTap}
                  className="w-full py-2.5 rounded-xl bg-[#0f172a] text-white text-xs font-bold"
                >
                  Tap Earbud Button ({earbudTaps}/3)
                </button>
              </div>
            </PhoneFrame>
            <div className="text-left w-full space-y-1">
              <h3 className="text-sm font-bold text-[#18181b]">#08 Bluetooth / Earbuds Triple-Tap Trigger</h3>
              <p className="text-xs text-[#52525b]">
                Phone bag ya pocket mein hone par earphones ka play/pause button 3s mein 3 baar dabane par silent SOS launch hota hai.
              </p>
            </div>
          </div>

          {/* PHONE: Feature #09 */}
          <div className="cream-card p-5 space-y-4 flex flex-col items-center">
            <FeatureTag num="09" label="Low-Battery Last Gasp" />
            <PhoneFrame
              title="Battery Guard"
              subtitle="Auto Last-GPS Beacon"
              batteryPercent={simBattery}
              featureBadge="#09"
            >
              <div className="space-y-3.5 my-auto text-center">
                <BatteryWarning
                  className={`w-10 h-10 mx-auto ${simBattery <= 10 ? 'text-[#cb4b39] animate-pulse' : 'text-emerald-600'}`}
                />
                <div className="w-32 h-14 mx-auto rounded-2xl border-2 border-[#18181b] p-1.5 bg-white flex items-center">
                  <div
                    className={`h-full rounded-xl transition-all ${
                      simBattery <= 10 ? 'bg-[#cb4b39]' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.max(10, simBattery)}%` }}
                  />
                </div>
                <div className="font-mono text-base font-bold">
                  {simBattery}% {simBattery <= 10 && <span className="text-[#cb4b39]">CRITICAL</span>}
                </div>
                {simBattery <= 10 && (
                  <div className="p-2.5 rounded-xl bg-[#fcedeb] border border-[#cb4b39]/30 text-[10px] font-mono text-[#cb4b39] font-bold">
                    🚨 Final GPS Coordinates Sent Before Phone Shutdown!
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setSimBattery((b) => (b <= 9 ? 42 : 9))}
                  className="w-full py-2.5 rounded-xl bg-[#0f172a] text-white text-xs font-bold"
                >
                  {simBattery <= 10 ? 'Recharge Demo to 42%' : 'Simulate Drain to 9%'}
                </button>
              </div>
            </PhoneFrame>
            <div className="text-left w-full space-y-1">
              <h3 className="text-sm font-bold text-[#18181b]">#09 Low-Battery &quot;Last Gasp&quot; Critical Alert</h3>
              <p className="text-xs text-[#52525b]">
                Battery critical level par pahunchte hi phone switch off hone se pehle automatic aakhri GPS location guardians ko bhej deta hai.
              </p>
            </div>
          </div>

          {/* PHONE: Features #10 & #11 */}
          <div className="cream-card p-5 space-y-4 flex flex-col items-center">
            <FeatureTag num="10 & #11" label="Android Widget + Safety Timer" />
            <PhoneFrame title="Android Home" variant="android" featureBadge="#10–11">
              <div className="space-y-3.5 my-auto">
                <div className="text-center">
                  <div className="text-3xl font-light tracking-tight text-white">20:22</div>
                  <div className="text-[10px] font-mono text-zinc-400">ANDROID LOCK / HOME SCREEN</div>
                </div>

                {/* Widget Mockup #10 */}
                <button
                  type="button"
                  onClick={() => onNavigateFeature('sos')}
                  className="w-full p-3 rounded-2xl bg-gradient-to-r from-[#cb4b39] to-[#991b1b] text-white shadow-lg flex items-center justify-between"
                >
                  <div className="text-left">
                    <div className="text-xs font-bold">#10 SAFEHER WIDGET</div>
                    <div className="text-[9px] font-mono opacity-85">1-Tap Instant Panic</div>
                  </div>
                  <ShieldAlert className="w-6 h-6 animate-pulse" />
                </button>

                {/* App Grid Icons */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {['Calls', 'Maps', 'Calc', 'SafeHer'].map((app, i) => (
                    <div key={app} className="flex flex-col items-center gap-1">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center text-[10px] font-bold ${
                          i === 3 ? 'bg-[#cb4b39] text-white' : 'bg-white/10 text-zinc-300'
                        }`}
                      >
                        {app[0]}
                      </div>
                      <span className="text-[9px] text-zinc-400">{app}</span>
                    </div>
                  ))}
                </div>

                {/* Safety Timer Card #11 */}
                <div className="p-2.5 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-between text-[11px] font-mono">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#fca5a5]" /> #11 Timer
                  </span>
                  <span className="text-[#fca5a5] font-bold">00:00 → AUTO SOS</span>
                </div>
              </div>
            </PhoneFrame>
            <div className="text-left w-full space-y-1">
              <h3 className="text-sm font-bold text-[#18181b]">
                #10 Android Home Widget &amp; #11 Safety Check-In Timer
              </h3>
              <p className="text-xs text-[#52525b]">
                Home Screen Widget (#10) se bina app khole 1-tap SOS milta hai, aur Check-In Timer (#11) miss hone par auto-escalation SOS chalta hai.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: ANTI-COERCION & NIGHT DEFENSE (#12–#15) */}
      <section id="vs-defense" className="space-y-5">
        <div>
          <Badge>FEATURES #12 – #15 • DUAL-PHONE ANTI-COERCION &amp; NIGHT DEFENSE</Badge>
          <h2 className="text-2xl font-bold text-[#18181b] mt-1">
            Duress Panic PIN (#12), Fake Call (#13), Siren/Strobe (#14) &amp; Silent Mode (#15)
          </h2>
        </div>

        <div className="cream-card p-6 space-y-8">
          {/* Feature #12 Dual Phone Duress PIN Sync */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FeatureTag num="12" label="Dual-Phone Duress Panic PIN (1234 vs 9999)" />
              <span className="text-xs font-mono text-[#71717a]">
                Victim Phone par 9999 dabakar Guardian Phone par live silent SOS dekhein
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              <div className="flex flex-col items-center space-y-3">
                <PhoneFrame title="Victim Phone" subtitle="Under Attacker Coercion" featureBadge="#12">
                  <div className="space-y-2.5 my-auto">
                    <div className="p-2 rounded-xl bg-[#fcedeb] text-[#cb4b39] text-[10px] font-mono font-bold text-center">
                      SOS COUNTDOWN ACTIVE: CANCEL PIN
                    </div>
                    {duressOutcome === 'idle' ? (
                      <>
                        <div className="bg-white py-2.5 px-3 rounded-xl border border-zinc-200 text-center font-mono text-xl tracking-widest font-bold">
                          {duressPin.padEnd(4, '•')}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 text-xs font-mono">
                          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => handleDuressDigit(d)}
                              className={`py-2 rounded-xl font-bold ${
                                d === 'OK'
                                  ? 'bg-[#0f172a] text-white'
                                  : d === 'CLR'
                                  ? 'bg-zinc-200 text-zinc-700'
                                  : 'bg-white border border-zinc-200'
                              }`}
                            >
                              {d}
                            </button>
                          ))}
                        </div>
                        <div className="text-[10px] font-mono text-center text-[#71717a]">
                          Safe PIN: <strong>1234</strong> • Panic PIN: <strong className="text-[#cb4b39]">9999</strong>
                        </div>
                      </>
                    ) : (
                      <div className="p-4 rounded-2xl bg-white border border-emerald-200 text-center space-y-2.5">
                        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                        <div className="text-sm font-bold text-[#18181b]">Alert Cancelled ✓</div>
                        <p className="text-[11px] text-[#71717a]">
                          {duressOutcome === 'duress_sos'
                            ? 'Attacker ko lagta hai SOS band ho gaya — par bagal wale Guardian Phone ko dekhein →'
                            : 'Real PIN 1234 verified. Alert safely stopped.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleDuressDigit('CLR')}
                          className="text-[11px] font-mono text-[#cb4b39] underline font-bold"
                        >
                          Reset PIN Simulator
                        </button>
                      </div>
                    )}
                  </div>
                </PhoneFrame>
              </div>

              <div className="flex flex-col items-center space-y-3">
                <PhoneFrame
                  title="Mummy's Phone"
                  subtitle="Guardian Live Receiver"
                  dark={duressOutcome === 'duress_sos'}
                  featureBadge="#12 SYNC"
                >
                  <div className="space-y-3 my-auto">
                    {duressOutcome === 'duress_sos' ? (
                      <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="p-4 rounded-2xl bg-[#cb4b39] text-white space-y-2.5 shadow-xl"
                      >
                        <div className="text-xs font-mono font-bold">🚨 DURESS SILENT SOS RECEIVED!</div>
                        <p className="text-[11px] leading-relaxed">
                          Priyanka ne pressure mein Panic PIN (9999) dala! Live GPS + Audio evidence chupchap record ho rahi hai.
                        </p>
                        <div className="p-2.5 rounded-xl bg-black/30 font-mono text-[10px]">
                          Live Track: ?track=live-9999<br />
                          Respond: ?respond=duress
                        </div>
                      </motion.div>
                    ) : (
                      <div className="p-5 rounded-2xl bg-white border border-[#f3e8e6] text-center space-y-2">
                        <Lock className="w-8 h-8 text-[#71717a] mx-auto" />
                        <div className="text-xs font-bold text-[#18181b]">Guardian Standby Screen</div>
                        <p className="text-[11px] text-[#71717a]">
                          Left wale Victim Phone par <strong>9999</strong> enter karein — turant yahan Silent Duress SOS alert aayega!
                        </p>
                      </div>
                    )}
                  </div>
                </PhoneFrame>
              </div>
            </div>
          </div>

          {/* Features #13, #14 & #15 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-[#f3e8e6]">
            {/* #13 Fake Call Phone */}
            <div className="flex flex-col items-center space-y-3">
              <FeatureTag num="13" label="Realistic Fake Incoming Call" />
              <PhoneFrame title="Incoming Call" variant="call" featureBadge="#13">
                <div className="my-auto text-center space-y-6">
                  <div className="space-y-2">
                    <div className="w-20 h-20 rounded-full bg-white/15 border border-white/25 mx-auto flex items-center justify-center text-2xl font-bold">
                      P
                    </div>
                    <div className="text-[11px] font-mono text-emerald-400 uppercase tracking-wider">
                      {fakeCallPhase === 'ringing'
                        ? 'Incoming Voice Call...'
                        : `00:${String(fakeCallSeconds).padStart(2, '0')} • HD Audio`}
                    </div>
                    <div className="text-2xl font-bold text-white">Papa Calling</div>
                  </div>
                  {fakeCallPhase === 'connected' && (
                    <div className="flex justify-center gap-4 text-zinc-300">
                      <span className="p-3 rounded-full bg-white/10"><MicOff className="w-4 h-4" /></span>
                      <span className="p-3 rounded-full bg-white/10"><Volume2 className="w-4 h-4" /></span>
                    </div>
                  )}
                  <div className="flex justify-center gap-8 pt-4">
                    <button
                      type="button"
                      onClick={() => setFakeCallPhase('ringing')}
                      className="w-12 h-12 rounded-full bg-[#cb4b39] flex items-center justify-center text-white shadow-lg"
                      title="Reset / End"
                    >
                      <PhoneOff className="w-5 h-5" />
                    </button>
                    {fakeCallPhase === 'ringing' && (
                      <button
                        type="button"
                        onClick={() => setFakeCallPhase('connected')}
                        className="w-12 h-12 rounded-full bg-emerald-600 flex items-center justify-center text-white shadow-lg animate-bounce"
                        title="Accept Fake Call"
                      >
                        <PhoneCall className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
              </PhoneFrame>
              <div className="text-center max-w-xs space-y-1">
                <h3 className="text-sm font-bold text-[#18181b]">#13 Interactive Fake Incoming Call</h3>
                <p className="text-xs text-[#52525b]">Green button dabakar asli active call dikhakar awkward/unsafe situation se safe exit lein.</p>
                <button type="button" onClick={onOpenFakeCall} className="text-[11px] font-mono text-[#cb4b39] hover:underline">
                  Launch Real Fake Call →
                </button>
              </div>
            </div>

            {/* #14 Strobe/Siren + #15 Silent Mode */}
            <div className="flex flex-col items-center space-y-3">
              <FeatureTag num="14 & #15" label="Siren/Strobe vs Silent SOS" />
              <PhoneFrame
                title="Defense Toggle"
                subtitle="Crowd Alert vs Discreet"
                dark={defenseMode === 'strobe'}
                featureBadge="#14–15"
              >
                <div className="my-auto space-y-4 text-center">
                  <div className="flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDefenseMode('strobe')}
                      className={`px-3 py-1.5 rounded-full text-[10px] font-mono font-bold ${
                        defenseMode === 'strobe' ? 'bg-[#cb4b39] text-white' : 'bg-zinc-200 text-zinc-700'
                      }`}
                    >
                      #14 Siren + Strobe
                    </button>
                    <button
                      type="button"
                      onClick={() => setDefenseMode('silent')}
                      className={`px-3 py-1.5 rounded-full text-[10px] font-mono font-bold ${
                        defenseMode === 'silent' ? 'bg-[#0f172a] text-white' : 'bg-white/20 text-zinc-300'
                      }`}
                    >
                      #15 Silent SOS
                    </button>
                  </div>

                  {defenseMode === 'strobe' ? (
                    <motion.div
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.45, repeat: Infinity }}
                      className="p-5 rounded-2xl bg-amber-400/20 border border-amber-300/60 space-y-2"
                    >
                      <Flashlight className="w-10 h-10 text-amber-300 mx-auto" />
                      <div className="text-xs font-bold text-amber-200">#14 ACOUSTIC SIREN + TORCH STROBE</div>
                      <div className="text-[10px] font-mono text-zinc-300">
                        Built-in audio beacon synthesizer aur strobe light aas-paas ke logon ko alert karta hai.
                      </div>
                    </motion.div>
                  ) : (
                    <div className="p-5 rounded-2xl bg-white border border-[#f3e8e6] space-y-2">
                      <VolumeX className="w-10 h-10 text-[#cb4b39] mx-auto" />
                      <div className="text-xs font-bold text-[#18181b]">#15 SILENT DISCREET SOS</div>
                      <div className="text-[10px] font-mono text-[#71717a]">
                        Zero siren, discreet vibration + Screen WakeLock taaki attacker ko kuch pata na chale.
                      </div>
                    </div>
                  )}
                </div>
              </PhoneFrame>
              <div className="text-center max-w-xs space-y-1">
                <h3 className="text-sm font-bold text-[#18181b]">#14 Acoustic Siren/Strobe &amp; #15 Silent SOS Mode</h3>
                <p className="text-xs text-[#52525b]">Situation ke hisaab se loud attention (#14) ya bilkul chupchap Silent SOS (#15) switch karein.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: EVIDENCE & LIVE 4-LAYER ONLINE/OFFLINE DISPATCH (#16–#20) */}
      <section id="vs-evidence" className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <Badge>FEATURES #16 – #20 • FORENSIC EVIDENCE &amp; 4-LAYER DISPATCH</Badge>
            <h2 className="text-2xl font-bold text-[#18181b] mt-1">
              Online vs Offline SIM Mode Toggle Karke Message Delivery Dekhein
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDispatchOnline((v) => !v)}
            className="cream-btn-primary text-xs py-1.5 px-3.5"
          >
            {dispatchOnline ? 'Switch to Offline (0% Internet)' : 'Switch to Online (4G/5G) Mode'}
          </button>
        </div>

        <div className="cream-card p-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="flex flex-col items-center space-y-3">
            <FeatureTag num="16–20" label={dispatchOnline ? 'Online Relay Active' : 'Offline SIM Fallback'} />
            <PhoneFrame
              title="Guardian Messages"
              subtitle={dispatchOnline ? 'WhatsApp + SMS + Call' : 'Offline GSM SmsManager'}
              online={dispatchOnline}
              featureBadge="#16–20"
            >
              <div className="space-y-2.5 my-auto">
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-[11px] space-y-1.5 shadow-sm">
                  <div className="font-bold text-emerald-900 flex items-center justify-between">
                    <span>{dispatchOnline ? '#18 4-Layer Online' : '#19 Offline SIM SMS'}</span>
                    {!dispatchOnline && <WifiOff className="w-3.5 h-3.5 text-[#cb4b39]" />}
                  </div>
                  <p className="font-mono text-[10px] text-[#18181b] leading-relaxed">
                    🚨 EMERGENCY: Need help!<br />
                    Blood: O+ • Battery: 84%<br />
                    Map: maps.google.com/?q=28.61,77.20<br />
                    {dispatchOnline
                      ? 'Track: ?track=trk-1 • Respond: ?respond=alt-1'
                      : 'Delivered via Cellular SIM + #20 Peer Token'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                  <div className="p-2.5 rounded-xl bg-white border border-[#f3e8e6] flex items-center gap-1.5">
                    <Play className="w-3.5 h-3.5 text-[#cb4b39]" /> #16 Audio
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-[#f3e8e6] flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#cb4b39]" /> #17 Photo
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-[#0f172a] text-white text-[10px] font-mono flex items-center justify-center gap-1.5">
                  <Bluetooth className="w-3.5 h-3.5 text-sky-400" />
                  <span>#20 Peer Crowd SOS Token Ready</span>
                </div>
              </div>
            </PhoneFrame>
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-[#18181b]">
              Har Ek Layer Number Wise (#16 se #20):
            </h3>
            <ul className="space-y-2 text-xs text-[#52525b]">
              <li><strong className="text-[#18181b]">#16 Ambient Audio Evidence Recording:</strong> SOS ke saath hi aas-paas ki voice/noise proof record hota hai (<code className="font-mono">audioRecorder.ts</code>).</li>
              <li><strong className="text-[#18181b]">#17 Stealth Camera Photo Capture:</strong> Chupchap camera frame capture karke alert evidence mein attach karta hai (<code className="font-mono">cameraEvidence.ts</code>).</li>
              <li><strong className="text-[#18181b]">#18 4-Layer Online Relay:</strong> Express backend rate-limiting ke saath Twilio SMS, Fast2SMS, WhatsApp, aur Automated Voice Call bhejta hai.</li>
              <li><strong className="text-[#18181b]">#19 Offline Android SIM SmsManager:</strong> Zero internet par bhi phone ke SIM network se SMS dispatch hota hai.</li>
              <li><strong className="text-[#18181b]">#20 Peer / Crowd Offline SOS Token Relay:</strong> Nearby devices ke liye structured offline packet aur signed token banta hai (<code className="font-mono">peerRelay.ts</code>).</li>
            </ul>
            <button type="button" onClick={() => onNavigateFeature('workflow')} className="cream-btn-secondary text-xs py-2 px-4">
              <Radio className="w-3.5 h-3.5 text-[#cb4b39]" />
              <span>Open Alert Dispatch Hub</span>
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 5: PREVENTIVE TRAVEL, GPS & SAFE-ROUTE MAP PHONE (#21–#25) */}
      <section id="vs-travel" className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <Badge>FEATURES #21 – #25 • GPS TELEMETRY, SAFE-ROUTE RADAR &amp; CAB MONITOR</Badge>
            <h2 className="text-2xl font-bold text-[#18181b] mt-1">
              Mobile Map Screen Par Live Cab Route Deviation Simulate Karein
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCabDeviated((v) => !v)}
            className="cream-btn-primary text-xs py-1.5 px-3.5"
          >
            {cabDeviated ? 'Reset Cab to Safe Route' : 'Simulate Cab Off-Route / 5m Stop'}
          </button>
        </div>

        <div className="cream-card p-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="flex flex-col items-center space-y-3">
            <FeatureTag num="21–25" label="GPS + Safe Map + Cab Monitor" />
            <PhoneFrame
              title="SafeHer Radar"
              subtitle="OSRM + Overpass Live Map"
              variant="map"
              featureBadge="#21–25"
            >
              <div className="space-y-2.5 my-auto">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-[#0f172a] text-white font-bold">
                    #25 CAB DL01AB1234
                  </span>
                  <span className={`font-bold ${cabDeviated ? 'text-[#cb4b39]' : 'text-emerald-700'}`}>
                    {cabDeviated ? '⚠ OFF-ROUTE' : '✓ SAFE #22'}
                  </span>
                </div>

                <svg viewBox="0 0 220 180" className="w-full h-44 bg-white rounded-2xl border border-[#d6e2cd] shadow-inner">
                  <line x1="0" y1="60" x2="220" y2="60" stroke="#f1f5f9" strokeWidth="4" />
                  <line x1="0" y1="120" x2="220" y2="120" stroke="#f1f5f9" strokeWidth="4" />
                  <line x1="90" y1="0" x2="90" y2="180" stroke="#f1f5f9" strokeWidth="4" />
                  {/* Safe green route (#22) */}
                  <path d="M 20 145 Q 95 40 200 50" stroke="#059669" strokeWidth="4.5" fill="none" />
                  {/* Risky dark detour */}
                  <path d="M 95 75 Q 140 155 190 140" stroke="#cb4b39" strokeWidth="2.5" strokeDasharray="5 4" fill="none" />
                  {/* Police & Hospital pins (#23) */}
                  <circle cx="85" cy="60" r="10" fill="#1d4ed8" stroke="#fff" strokeWidth="2" />
                  <text x="85" y="64" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">P</text>
                  <circle cx="165" cy="48" r="10" fill="#059669" stroke="#fff" strokeWidth="2" />
                  <text x="165" y="52" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">H</text>
                  {/* Dark spot (#24) */}
                  <rect x="148" y="130" width="18" height="18" rx="4" fill="#7c3aed" stroke="#fff" strokeWidth="2" />
                  <text x="157" y="143" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">!</text>
                  {/* Animated Cab Dot (#21 GPS + #25 Cab) */}
                  <motion.circle
                    animate={{
                      cx: cabDeviated ? 157 : 122,
                      cy: cabDeviated ? 139 : 54,
                    }}
                    transition={{ duration: 0.7 }}
                    r="8"
                    fill={cabDeviated ? '#cb4b39' : '#0f172a'}
                    stroke="#fff"
                    strokeWidth="2.5"
                  />
                </svg>

                {cabDeviated ? (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-[10px] font-mono text-amber-900 font-bold">
                    🚨 Entered Dark Spot (#24)! #25 Cab Anomaly + #21 Live GPS Check-In Triggered.
                  </div>
                ) : (
                  <div className="p-2 rounded-xl bg-white border border-[#d6e2cd] text-[10px] font-mono text-emerald-800 flex items-center gap-1.5">
                    <Navigation2 className="w-3.5 h-3.5 shrink-0" /> #21 Live GPS + #23 Police (P) &amp; Hospital (H)
                  </div>
                )}
              </div>
            </PhoneFrame>
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-[#18181b]">
              Travel &amp; Map Features (#21 se #25):
            </h3>
            <ul className="space-y-2 text-xs text-[#52525b]">
              <li><strong className="text-[#18181b]">#21 Live GPS Telemetry Watch &amp; Quick Share:</strong> Continuous GPS coordinates + 1-tap primary guardian quick call aur Google Maps share.</li>
              <li><strong className="text-[#18181b]">#22 OSRM Safe-Route Radar Engine:</strong> Destination search karke routes ki safety comparison <code className="font-mono">LeafletMap</code> par milti hai.</li>
              <li><strong className="text-[#18181b]">#23 Nearest Police Stations (P) &amp; Hospitals (H):</strong> Real-time distance (`nearbyPlaces.ts`) aur turant navigation links.</li>
              <li><strong className="text-[#18181b]">#24 Community Danger-Zone (&quot;Dark Spots&quot;) Heatmap:</strong> Unsafe zones map par report aur view kiye ja sakte hain.</li>
              <li><strong className="text-[#18181b]">#25 Cab / Auto Logger &amp; Route Anomaly Monitor:</strong> Cab plate save hoti hai aur stationary stop ya deviation par warning milti hai.</li>
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" onClick={() => onNavigateFeature('timer')} className="cream-btn-secondary text-xs py-2 px-3">
                <Clock className="w-3.5 h-3.5 text-[#cb4b39]" />
                <span>Open Journey Timer</span>
              </button>
              <button type="button" onClick={() => onNavigateFeature('location')} className="cream-btn-secondary text-xs py-2 px-3">
                <Route className="w-3.5 h-3.5 text-[#cb4b39]" />
                <span>Open Live Map</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: GUARDIAN PORTAL, MEDICAL ID, HELPLINES & AUDIT LOGS (#26–#31) */}
      <section id="vs-rescue" className="space-y-4">
        <div>
          <Badge>FEATURES #26 – #31 • 2-WAY GUARDIANS, MEDICAL ID, 112/1091 &amp; AUDIT LOGS</Badge>
          <h2 className="text-2xl font-bold text-[#18181b] mt-1">
            Interactive 2-Way Guardian Portal, Medical ID, Helplines &amp; Forensic Audit Phones
          </h2>
        </div>

        <div className="cream-card p-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Phone 15: #26–#28 Guardian Portal, Duties & CRUD */}
          <div className="flex flex-col items-center space-y-4">
            <FeatureTag num="26–28" label="2-Way Portal + Escalation + Contacts" />
            <PhoneFrame
              title="Guardian Portal"
              subtitle="?track= & ?respond="
              dark
              featureBadge="#26–28"
            >
              <div className="space-y-3 my-auto">
                <div className="p-3 rounded-2xl bg-white/10 border border-white/15 text-[11px] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#fca5a5]">Priyanka Kumari</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#cb4b39] text-white text-[9px] font-mono font-bold">
                      LIVE PORTAL
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-zinc-300">
                    {guardianAccepted
                      ? '✓ #27 Mummy Duty (Call/Track) Confirmed'
                      : '⏳ #27 Waiting Tier 1 → Backup Papa in 60s'}
                  </div>
                </div>

                <div className="p-2.5 rounded-2xl bg-black/40 border border-white/10 text-[10px] font-mono text-zinc-300 space-y-1">
                  <div>#28 Contacts CRUD + Demo Number Warning ✓</div>
                  <div>#28 1-Click JSON Contacts Backup ✓</div>
                </div>

                <button
                  type="button"
                  onClick={() => setGuardianAccepted((v) => !v)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold shadow-lg ${
                    guardianAccepted ? 'bg-emerald-600 text-white' : 'bg-[#cb4b39] text-white'
                  }`}
                >
                  {guardianAccepted ? 'Confirmed: On My Way ✓' : 'Tap "On My Way" (#26)'}
                </button>
              </div>
            </PhoneFrame>
            <div className="text-left w-full space-y-1.5 text-xs text-[#52525b]">
              <div><strong className="text-[#18181b]">#26 2-Way Live Guardian Portal:</strong> <code className="font-mono">?track=</code> &amp; <code className="font-mono">?respond=</code> browser link se bina app install rescue sync.</div>
              <div><strong className="text-[#18181b]">#27 Multi-Tier Guardian Coordination:</strong> Primary flag + default duty roles + multi-tier escalation.</div>
              <div><strong className="text-[#18181b]">#28 Contacts CRUD, Demo Warning &amp; Backup:</strong> Placeholder numbers par alert warning + JSON export/import.</div>
            </div>
          </div>

          {/* Phone 16: #29 Medical ID, #30 Helplines 112/1091, #31 Forensic Audit Logs */}
          <div className="flex flex-col items-center space-y-4">
            <FeatureTag num="29–31" label="Medical ID + 112/1091 + Audit Logs" />
            <PhoneFrame
              title="Rescue Tools"
              subtitle="Med ID • Helplines • Timeline"
              featureBadge="#29–31"
            >
              <div className="space-y-3 my-auto">
                <div className="grid grid-cols-3 gap-1 text-[9px] font-mono font-bold">
                  <button
                    type="button"
                    onClick={() => setRescueTab('med')}
                    className={`py-1.5 rounded-lg ${
                      rescueTab === 'med' ? 'bg-[#cb4b39] text-white' : 'bg-white border border-[#f3e8e6]'
                    }`}
                  >
                    #29 Med ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setRescueTab('helplines')}
                    className={`py-1.5 rounded-lg ${
                      rescueTab === 'helplines' ? 'bg-[#cb4b39] text-white' : 'bg-white border border-[#f3e8e6]'
                    }`}
                  >
                    #30 112/1091
                  </button>
                  <button
                    type="button"
                    onClick={() => setRescueTab('logs')}
                    className={`py-1.5 rounded-lg ${
                      rescueTab === 'logs' ? 'bg-[#cb4b39] text-white' : 'bg-white border border-[#f3e8e6]'
                    }`}
                  >
                    #31 Logs
                  </button>
                </div>

                {rescueTab === 'med' && (
                  <div className="p-3.5 rounded-2xl bg-white border border-[#f3e8e6] space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between font-bold text-[#18181b]">
                      <span className="flex items-center gap-1"><HeartPulse className="w-3.5 h-3.5 text-[#cb4b39]" /> #29 Medical ID</span>
                      <span className="px-2 py-0.5 rounded bg-[#fcedeb] text-[#cb4b39] font-mono">O+</span>
                    </div>
                    <p className="text-[10px] text-[#52525b]">Allergies, Emergency Notes &amp; Blood Group SOS payload ke saath share hota hai.</p>
                    <button type="button" onClick={onOpenMedicalId} className="text-[10px] font-mono text-[#cb4b39] underline">
                      Open Real Medical ID →
                    </button>
                  </div>
                )}

                {rescueTab === 'helplines' && (
                  <div className="p-3 rounded-2xl bg-white border border-[#f3e8e6] space-y-2 text-[11px]">
                    <div className="flex items-center justify-between p-2 rounded-xl bg-[#faf8f5]">
                      <span><strong>112</strong> National Police/ER</span>
                      <Phone className="w-3.5 h-3.5 text-[#cb4b39]" />
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-xl bg-[#faf8f5]">
                      <span><strong>1091</strong> Women Helpline</span>
                      <Phone className="w-3.5 h-3.5 text-[#cb4b39]" />
                    </div>
                  </div>
                )}

                {rescueTab === 'logs' && (
                  <div className="p-3 rounded-2xl bg-white border border-[#f3e8e6] space-y-1.5 text-[10px] font-mono">
                    <div className="font-bold text-[#18181b]">#31 Forensic Incident Timeline</div>
                    <div className="p-1.5 rounded bg-[#faf8f5]">● Filter: All / Real / Test / Resolved</div>
                    <div className="p-1.5 rounded bg-[#faf8f5]">● Audio + Photo + Export JSON Log</div>
                    <button type="button" onClick={() => onNavigateFeature('history')} className="text-[#cb4b39] underline">
                      Open Activity Logs →
                    </button>
                  </div>
                )}
              </div>
            </PhoneFrame>
            <div className="text-left w-full space-y-1.5 text-xs text-[#52525b]">
              <div><strong className="text-[#18181b]">#29 Emergency Medical ID Card:</strong> Blood Group, medical conditions aur emergency allergies responders ke liye.</div>
              <div><strong className="text-[#18181b]">#30 Indian 24×7 Helplines (`112`, `1091`):</strong> Police, Fire &amp; Women Helpline par direct 1-tap dial directory.</div>
              <div><strong className="text-[#18181b]">#31 Forensic Incident Timeline &amp; Audit Logs:</strong> Filterable real/test history, evidence bundle aur JSON export.</div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: BILINGUAL, PRIVACY, CLOUD & DUAL DECKS (#32–#34) */}
      <section id="vs-platform" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge>FEATURES #32 – #34 • BILINGUAL UI, LOCAL PRIVACY &amp; CLOUD + ANDROID STACK</Badge>
            <h2 className="text-2xl font-bold text-[#18181b] mt-1">
              Live English ↔ हिन्दी Phone Preview, Local-First Vault &amp; Capacitor 9 Android APK
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setPreviewLang((l) => (l === 'en' ? 'hi' : 'en'))}
            className="cream-btn-primary text-xs py-1.5 px-3.5"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Switch Language: {previewLang === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>
        </div>

        <div className="cream-card p-6 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Phone 17: #32 Bilingual UI + Onboarding + Dual Showcase */}
          <div className="flex flex-col items-center space-y-3">
            <FeatureTag num="32" label="Bilingual + Onboarding + Dual Decks" />
            <PhoneFrame
              title={previewLang === 'hi' ? 'सेफ़हर सुरक्षा' : 'SafeHer Safety'}
              subtitle={previewLang === 'hi' ? 'हिन्दी मोड सक्रिय' : 'English Mode Active'}
              featureBadge="#32"
            >
              <div className="space-y-3 my-auto text-center">
                <div className="p-3 rounded-2xl bg-white border border-[#f3e8e6] space-y-1">
                  <div className="text-[10px] font-mono text-[#cb4b39] font-bold">
                    {previewLang === 'hi' ? 'आपकी सुरक्षा. बस एक शेक दूर.' : 'Your Safety. One Shake Away.'}
                  </div>
                  <div className="text-sm font-bold text-[#18181b]">
                    {previewLang === 'hi' ? 'प्रियांका कुमारी • सुरक्षित' : 'Priyanka Kumari • Protected'}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewLang((l) => (l === 'en' ? 'hi' : 'en'))}
                  className="w-full py-3.5 rounded-2xl bg-[#cb4b39] text-white font-bold text-sm shadow-lg"
                >
                  {previewLang === 'hi' ? '🚨 अभी SOS भेजें' : '🚨 TRIGGER SOS NOW'}
                </button>

                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                  <button type="button" onClick={() => onNavigateFeature('presentation')} className="p-2 rounded-xl bg-white border border-[#f3e8e6] flex items-center justify-center gap-1">
                    <FileText className="w-3 h-3 text-[#cb4b39]" /> Report PPT
                  </button>
                  <div className="p-2 rounded-xl bg-white border border-[#f3e8e6]">
                    Onboarding Guide ✓
                  </div>
                </div>
              </div>
            </PhoneFrame>
            <div className="text-center max-w-xs">
              <h3 className="text-sm font-bold text-[#18181b]">#32 Bilingual UI (EN ↔ हिन्दी), Onboarding &amp; Dual Showcases</h3>
              <p className="text-xs text-[#52525b] mt-1">1-click Hindi/English switch, guided Onboarding wizard, aur alag Report PPT + Visual Showcase views.</p>
            </div>
          </div>

          {/* Phone 18: #33 Privacy Vault & #34 Cloud Sync + Security + Android Stack */}
          <div className="flex flex-col items-center space-y-3">
            <FeatureTag num="33 & #34" label="Local Vault + Cloud + Android Stack" />
            <PhoneFrame
              title="Vault & Native APK"
              subtitle="Local-First + Cloud + Android"
              dark
              featureBadge="#33–34"
            >
              <div className="space-y-2.5 my-auto">
                <div className="p-3 rounded-2xl bg-white/10 border border-white/15 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <ShieldCheck className="w-4 h-4" /> #33 Local-First + 1-Click Purge
                  </div>
                  <p className="text-[10px] text-zinc-300">
                    Zero ad-tracking, localStorage sandbox vault aur 1-click JSON export ya complete device data delete.
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-white/10 border border-white/15 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                    <Database className="w-4 h-4" /> #34 Supabase RLS + Relay Security
                  </div>
                  <p className="text-[10px] text-zinc-300">
                    Optional Supabase Auth/RLS sync + backend token authGuard aur rateLimiter protection.
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-white/10 border border-white/15 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#fca5a5]">
                    <Server className="w-4 h-4" /> Capacitor 9 Native Android APK
                  </div>
                  <p className="text-[10px] text-zinc-300">
                    Custom Adaptive Shield Icon, ForegroundService, SmsManager &amp; 10/10 Vitest suites passed.
                  </p>
                </div>
              </div>
            </PhoneFrame>
            <div className="text-center max-w-xs">
              <h3 className="text-sm font-bold text-[#18181b]">#33 Local Privacy Vault &amp; #34 Cloud Sync + Android Stack</h3>
              <p className="text-xs text-[#52525b] mt-1">Bina login local device protection (#33) + encrypted cloud backup, rate-limited API aur Native Android build (#34).</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
