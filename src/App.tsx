import React, { useEffect, useMemo, useRef, useState } from 'react';

type DomainId = 'd1' | 'd2' | 'd3' | 'd4' | null;

const cssVars = (vars: Record<string, string>): React.CSSProperties =>
  vars as React.CSSProperties;

function SmartImage({
  base,
  directSrc,
  alt = '',
  imgStyle,
}: {
  base?: string;
  directSrc?: string;
  alt?: string;
  imgStyle?: React.CSSProperties;
}) {
  const exts = ['png', 'jpg', 'jpeg', 'webp'];
  const [extIndex, setExtIndex] = useState(0);
  const [hidden, setHidden] = useState(false);

  if (hidden) return null;

  const src = directSrc ?? `${base}.${exts[extIndex]}`;

  return (
    <img
      src={src}
      alt={alt}
      style={imgStyle}
      onError={() => {
        if (!directSrc && extIndex + 1 < exts.length) {
          setExtIndex(extIndex + 1);
        } else {
          setHidden(true);
        }
      }}
      onLoad={(e) => {
        const img = e.currentTarget;
        if (/\.png$/.test(img.src) && img.parentElement) {
          img.parentElement.classList.add('png');
        }
      }}
    />
  );
}

const WHITE_NOTES = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25];
const BLACK_NOTES: Record<number, number> = {
  0: 277.18,
  1: 311.13,
  3: 369.99,
  4: 415.3,
  5: 466.16,
};

export default function App() {
  const [openDomain, setOpenDomain] = useState<DomainId>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playStatus, setPlayStatus] = useState('▶ Play');
  const [activePdf, setActivePdf] = useState<{
    title: string;
    url: string;
    downloadName: string;
    pages: string[];
  } | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const songRef = useRef<HTMLAudioElement | null>(null);
  const panelRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const fairyLights = useMemo(() => {
    const swags = 6;
    const bulbsPerSwag = 4;
    const totalBulbs = swags * bulbsPerSwag;
    const width = 1440;
    const swagWidth = width / swags;

    let pathD = 'M 0,4';
    for (let s = 0; s < swags; s++) {
      const x0 = s * swagWidth;
      const x1 = (s + 1) * swagWidth;
      const xm = (x0 + x1) / 2;
      pathD += ` Q ${xm},44 ${x1},4`;
    }

    const bulbs = Array.from({ length: totalBulbs }, (_, i) => {
      const swagIdx = Math.floor(i / bulbsPerSwag);
      const localIdx = i % bulbsPerSwag;
      const t = (localIdx + 0.5) / bulbsPerSwag;
      const y = (1 - t) * (1 - t) * 4 + 2 * (1 - t) * t * 44 + t * t * 4;
      const dydt = 2 * (1 - t) * (44 - 4) + 2 * t * (4 - 44);
      const angleDeg = Math.atan2(dydt, swagWidth) * (180 / Math.PI) * 0.45;
      const xPercent = ((swagIdx + t) / swags) * 100;

      return {
        id: i,
        warmAmber: i % 3 === 1,
        left: `calc(${xPercent}% - 5.5px)`,
        top: `${y - 1}px`,
        transform: `rotate(${angleDeg.toFixed(1)}deg)`,
        delay: `${-(i * 0.37) % 4.5}s`,
      };
    });

    return { pathD, bulbs };
  }, []);

  const stopSong = () => {
    if (songRef.current) {
      songRef.current.pause();
    }
    setIsPlaying(false);
    setPlayStatus('▶ Play');
  };

  const closeAll = () => {
    setActivePdf(null);
    setOpenDomain(null);
    document.body.style.overflow = '';
    stopSong();
  };

  const openPanel = (id: Exclude<DomainId, null>) => {
    stopSong();
    setOpenDomain(id);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      const el = panelRefs.current[id];
      if (el) el.scrollTop = 0;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePdf((curr) => {
          if (curr) return null;
          closeAll();
          return null;
        });
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, []);

  const playNote = (freq: number, keyId: string) => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.25, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 1.2);

    setActiveKey(keyId);
    window.setTimeout(() => {
      setActiveKey((curr) => (curr === keyId ? null : curr));
    }, 250);
  };

  const togglePlay = () => {
    const song = songRef.current;
    if (!song) return;
    if (song.paused) {
      song
        .play()
        .then(() => {
          setIsPlaying(true);
          setPlayStatus('❚❚ Pause');
        })
        .catch(() => {
          setPlayStatus('Song file not found');
        });
    } else {
      stopSong();
    }
  };

  return (
    <>
      {/* SHARED REALISTIC SVG DEFS */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <linearGradient id="leafGrad1" x1="25%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#d88228" />
            <stop offset="42%" stopColor="#a83e16" />
            <stop offset="78%" stopColor="#69200c" />
            <stop offset="100%" stopColor="#3c1106" />
          </linearGradient>
          <linearGradient id="leafGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#c9933b" />
            <stop offset="50%" stopColor="#8b4214" />
            <stop offset="100%" stopColor="#481c08" />
          </linearGradient>
          <linearGradient id="satinGrad" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#9e1932" />
            <stop offset="28%" stopColor="#5c0a1a" />
            <stop offset="52%" stopColor="#ba2542" />
            <stop offset="76%" stopColor="#470613" />
            <stop offset="100%" stopColor="#7d1227" />
          </linearGradient>
          <radialGradient id="koaWood" cx="45%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#d47838" />
            <stop offset="55%" stopColor="#9c451b" />
            <stop offset="88%" stopColor="#5e230b" />
            <stop offset="100%" stopColor="#361104" />
          </radialGradient>
          <radialGradient id="sunburstWood" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#f0a943" />
            <stop offset="48%" stopColor="#c4561c" />
            <stop offset="82%" stopColor="#52170a" />
            <stop offset="100%" stopColor="#1c0603" />
          </radialGradient>
          <radialGradient id="violinWood" cx="46%" cy="48%" r="58%">
            <stop offset="0%" stopColor="#e38832" />
            <stop offset="55%" stopColor="#a64314" />
            <stop offset="90%" stopColor="#571d07" />
            <stop offset="100%" stopColor="#2e0c02" />
          </radialGradient>
          <linearGradient id="bassBody" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#8e182c" />
            <stop offset="45%" stopColor="#4a0915" />
            <stop offset="75%" stopColor="#6b1020" />
            <stop offset="100%" stopColor="#210308" />
          </linearGradient>
          <linearGradient id="brassMetal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f2d279" />
            <stop offset="35%" stopColor="#b5832c" />
            <stop offset="70%" stopColor="#6e4912" />
            <stop offset="100%" stopColor="#d4a446" />
          </linearGradient>
          <linearGradient id="chromeMetal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f4f6f8" />
            <stop offset="40%" stopColor="#9ca3ab" />
            <stop offset="70%" stopColor="#545a61" />
            <stop offset="100%" stopColor="#d8dde2" />
          </linearGradient>
        </defs>
      </svg>

      {/* REALISTIC DRAPING FAIRY LIGHTS */}
      <div className="lights-wrap" aria-hidden="true">
        <svg className="lights-wire" viewBox="0 0 1440 54" preserveAspectRatio="none">
          <path d={fairyLights.pathD} fill="none" stroke="#090402" strokeWidth="3.2" />
          <path
            d={fairyLights.pathD}
            fill="none"
            stroke="#3d2314"
            strokeWidth="1.4"
            strokeDasharray="4 2"
          />
        </svg>
        <div className="lights">
          {fairyLights.bulbs.map((b) => (
            <div
              key={b.id}
              className={`bulb-unit${b.warmAmber ? ' warm-amber' : ''}`}
              style={{ left: b.left, top: b.top, transform: b.transform }}
            >
              <div className="bulb-socket" />
              <div className="bulb-glass" style={{ animationDelay: b.delay }} />
            </div>
          ))}
        </div>
      </div>

      <div className="frame">
        <span className="sc t" />
        <span className="sc b" />
        <span className="sc l" />
        <span className="sc r" />

        {/* REALISTIC CRIMSON SATIN BOW CUTOUT (top-left corner) */}
        <svg className="ribbon-cut" viewBox="0 0 140 120" aria-hidden="true">
          <path
            d="M66 56 C44 74 28 96 14 112 L30 108 L36 118 C48 98 60 76 70 60 Z"
            fill="url(#satinGrad)"
            stroke="#24040a"
            strokeWidth="1.2"
          />
          <path
            d="M74 56 C92 76 106 98 122 114 L106 109 L100 118 C88 98 78 76 70 60 Z"
            fill="url(#satinGrad)"
            stroke="#24040a"
            strokeWidth="1.2"
          />
          <path
            d="M68 50 C42 20 8 24 14 50 C18 68 48 64 68 54 Z"
            fill="url(#satinGrad)"
            stroke="#24040a"
            strokeWidth="1.4"
          />
          <path
            d="M72 50 C98 20 132 24 126 50 C122 68 92 64 72 54 Z"
            fill="url(#satinGrad)"
            stroke="#24040a"
            strokeWidth="1.4"
          />
          <path d="M64 51 C44 34 24 38 26 49 C28 57 48 56 64 52 Z" fill="#2e040c" opacity=".65" />
          <path d="M76 51 C96 34 116 38 114 49 C112 57 92 56 76 52 Z" fill="#2e040c" opacity=".65" />
          <path
            d="M24 34 Q44 26 60 44"
            fill="none"
            stroke="rgba(255,210,220,.45)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M116 34 Q96 26 80 44"
            fill="none"
            stroke="rgba(255,210,220,.45)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect
            x="61"
            y="42"
            width="18"
            height="17"
            rx="5"
            fill="url(#satinGrad)"
            stroke="#24040a"
            strokeWidth="1.4"
          />
          <path d="M65 44 V57 M74 44 V57" stroke="#24040a" strokeWidth="1" opacity=".6" />
        </svg>

        {/* REALISTIC DRIED PRESSED LEAF CUTOUT (top-right corner) */}
        <svg className="leaf-corner" viewBox="0 0 120 130" aria-hidden="true">
          <path
            d="M58 92 Q54 112 46 125"
            fill="none"
            stroke="#3b1808"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M58 94 C36 92 18 82 14 66 C22 65 24 61 18 55 C28 52 30 47 24 40 C36 37 40 30 38 20 C48 22 54 16 58 6 C63 16 69 22 79 20 C77 30 81 37 93 40 C87 47 89 52 99 55 C93 61 95 65 103 66 C99 82 81 92 58 94 Z"
            fill="url(#leafGrad1)"
            stroke="#2b0d04"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M58 94 Q59 50 58 10"
            fill="none"
            stroke="#361205"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <g fill="none" stroke="#3e1607" strokeWidth="1.1" strokeLinecap="round" opacity=".8">
            <path d="M58 78 Q38 74 20 66" />
            <path d="M58 76 Q78 73 96 66" />
            <path d="M58 60 Q40 54 24 43" />
            <path d="M58 58 Q77 53 93 43" />
            <path d="M58 40 Q46 33 40 23" />
            <path d="M58 38 Q71 32 77 23" />
          </g>
          <path
            d="M46 26 Q54 45 45 75"
            fill="none"
            stroke="rgba(255,215,150,.22)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>

        <div className="inner">
          <header className="banner">
            <svg
              className="cut-obj"
              style={{ left: '2.5%', top: '12%', pointerEvents: 'none', ...cssVars({ '--w': '58px', '--r': '-22deg' }) }}
              viewBox="0 0 100 120"
              aria-hidden="true"
            >
              <path
                d="M50 96 Q48 110 42 118"
                fill="none"
                stroke="#3b1808"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <path
                d="M50 96 C24 88 14 58 28 32 C36 18 46 10 50 6 C54 10 64 18 72 32 C86 58 76 88 50 96 Z"
                fill="url(#leafGrad2)"
                stroke="#2a0d04"
                strokeWidth="1.4"
              />
              <path
                d="M50 95 V12 M50 76 L30 62 M50 60 L70 46 M50 44 L34 32 M50 30 L64 20"
                fill="none"
                stroke="#381406"
                strokeWidth="1.1"
              />
            </svg>

            <svg
              className="cut-obj"
              style={{ right: '2.5%', top: '8%', pointerEvents: 'none', ...cssVars({ '--w': '68px', '--r': '16deg' }) }}
              viewBox="0 0 140 120"
              aria-hidden="true"
            >
              <path
                d="M66 56 C44 74 28 96 14 112 L30 108 L36 118 C48 98 60 76 70 60 Z"
                fill="url(#satinGrad)"
                stroke="#24040a"
                strokeWidth="1.2"
              />
              <path
                d="M74 56 C92 76 106 98 122 114 L106 109 L100 118 C88 98 78 76 70 60 Z"
                fill="url(#satinGrad)"
                stroke="#24040a"
                strokeWidth="1.2"
              />
              <path
                d="M68 50 C42 20 8 24 14 50 C18 68 48 64 68 54 Z"
                fill="url(#satinGrad)"
                stroke="#24040a"
                strokeWidth="1.4"
              />
              <path
                d="M72 50 C98 20 132 24 126 50 C122 68 92 64 72 54 Z"
                fill="url(#satinGrad)"
                stroke="#24040a"
                strokeWidth="1.4"
              />
              <rect
                x="61"
                y="42"
                width="18"
                height="17"
                rx="5"
                fill="url(#satinGrad)"
                stroke="#24040a"
                strokeWidth="1.4"
              />
            </svg>

            <h1>Leah&apos;s Corner</h1>
          </header>

          <nav className="nav">
            <button onClick={() => openPanel('d1')}>Education &amp; Experiences</button>
            <button onClick={() => openPanel('d2')}>Get to Know Me</button>
            <button onClick={() => openPanel('d3')}>My Activities</button>
            <button onClick={() => openPanel('d4')}>Reflection</button>
          </nav>

          {/* ===== PERSONAL INFO ===== */}
          <section className="parch me">
            <div className="photo">
              <img
                src="/assets/aistudio/51c4ff18-b274-4222-89a5-e6708b87aaa0_8f87eb31.jpg"
                alt="Leah Lauryn U. Ladringan"
              />
            </div>
            <div>
              <h2>Leah Lauryn U. Ladringan</h2>
              <div className="course">Bachelor of Science in Medical Laboratory Science</div>
              <ul className="facts">
                <li>
                  <b>Address</b> Purok 1, Balaybay Resettlement, Castillejos, Zambales, Philippines
                </li>
                <li>
                  <b>Email</b> <a href="mailto:ll.ladringan1048@tmtc.edu.ph">ll.ladringan1048@tmtc.edu.ph</a>
                </li>
                <li>
                  <b>Phone</b> 0906-346-1006
                </li>
              </ul>
            </div>
          </section>

          {/* ===== WELCOME MESSAGE ===== */}
          <section className="parch">
            <p className="welcome">
              Hello, and welcome to my portfolio! I hope you get to see me through the lens of this website that I have
              so carefully curated. As an aspiring Medical Technologist, I&apos;m passionate about combining clinical
              laboratory science with technology while bringing creativity into everything I do. Take your time, wander
              through the doors below, and enjoy your stay.
              <span className="sig">~ Leah</span>
            </p>
          </section>

          {/* ===== WHAT'S IN MY POCKETS ===== */}
          <section className="parch pockets">
            <div className="ribbonhead">What&apos;s in my pockets?</div>
            <div className="pile">
              <svg
                className="cut-obj"
                style={{ left: '1.5%', top: '14%', ...cssVars({ '--w': '98px', '--r': '-17deg' }) }}
                viewBox="0 0 90 175"
              >
                <title>ukulele</title>
                <g fill="#e8dcc4" stroke="#261208" strokeWidth="1">
                  <rect x="31" y="7" width="5" height="3.5" rx="1" />
                  <rect x="31" y="14" width="5" height="3.5" rx="1" />
                  <rect x="54" y="7" width="5" height="3.5" rx="1" />
                  <rect x="54" y="14" width="5" height="3.5" rx="1" />
                </g>
                <path d="M36 4 H54 L52 24 H38 Z" fill="#4a210d" stroke="#1f0b04" strokeWidth="1.5" />
                <rect x="40" y="24" width="10" height="66" fill="#2c1308" stroke="#1a0903" strokeWidth="1.2" />
                <g stroke="#c7b293" strokeWidth=".9">
                  <line x1="40" y1="32" x2="50" y2="32" />
                  <line x1="40" y1="40" x2="50" y2="40" />
                  <line x1="40" y1="48" x2="50" y2="48" />
                  <line x1="40" y1="56" x2="50" y2="56" />
                  <line x1="40" y1="64" x2="50" y2="64" />
                  <line x1="40" y1="72" x2="50" y2="72" />
                </g>
                <circle cx="45" cy="44" r="1.2" fill="#f5ebd6" />
                <circle cx="45" cy="60" r="1.2" fill="#f5ebd6" />
                <path
                  d="M45 78 C21 78 17 104 29 114 C11 126 16 164 45 164 C74 164 79 126 61 114 C73 104 69 78 45 78 Z"
                  fill="url(#koaWood)"
                  stroke="#240c03"
                  strokeWidth="2"
                />
                <path
                  d="M26 95 Q22 106 31 114 Q18 128 24 148"
                  fill="none"
                  stroke="rgba(255,215,170,.24)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle
                  cx="45"
                  cy="118"
                  r="13"
                  fill="none"
                  stroke="#e3b86b"
                  strokeWidth="1.8"
                  strokeDasharray="2 1.5"
                />
                <circle cx="45" cy="118" r="10.5" fill="#140703" stroke="#2c1106" strokeWidth="1.2" />
                <rect x="33" y="141" width="24" height="6" rx="1.5" fill="#2b1207" stroke="#140602" strokeWidth="1" />
                <line x1="35" y1="143" x2="55" y2="143" stroke="#f7eedc" strokeWidth="1.5" />
                <g stroke="#f5eedc" strokeWidth=".75" opacity=".9">
                  <line x1="41.5" y1="22" x2="40" y2="143" />
                  <line x1="43.8" y1="22" x2="43.2" y2="143" />
                  <line x1="46.2" y1="22" x2="46.8" y2="143" />
                  <line x1="48.5" y1="22" x2="50" y2="143" />
                </g>
              </svg>

              <svg
                className="cut-obj"
                style={{ left: '15%', top: '5%', ...cssVars({ '--w': '88px', '--r': '12deg' }) }}
                viewBox="0 0 110 110"
              >
                <title>yarn &amp; bamboo crochet hook</title>
                <path
                  d="M12 96 L88 18 C92 14 96 17 92 22 L89 24 L91 26 L16 100 Z"
                  fill="#d49e54"
                  stroke="#4a2e10"
                  strokeWidth="1.5"
                />
                <line x1="20" y1="90" x2="82" y2="27" stroke="rgba(255,240,200,.45)" strokeWidth="1.5" />
                <circle cx="56" cy="58" r="34" fill="#6b1426" stroke="#29050d" strokeWidth="2" />
                <g fill="none" strokeLinecap="round">
                  <path d="M26 46 Q56 26 86 48" stroke="#99243c" strokeWidth="3.2" />
                  <path d="M24 58 Q56 38 88 60" stroke="#4d0b19" strokeWidth="2.8" />
                  <path d="M28 70 Q56 52 84 72" stroke="#a82d46" strokeWidth="3" />
                  <path d="M40 26 Q66 56 46 88" stroke="#851c32" strokeWidth="3.2" />
                  <path d="M56 25 Q78 56 60 89" stroke="#450916" strokeWidth="2.6" />
                  <path d="M33 34 Q68 38 78 76" stroke="#b0354e" strokeWidth="2.2" />
                </g>
                <path
                  d="M78 82 C92 88 96 98 82 102 C72 104 68 96 76 93"
                  fill="none"
                  stroke="#7d192e"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>

              <svg
                className="cut-obj"
                style={{ left: '27%', top: '22%', ...cssVars({ '--w': '96px', '--r': '-28deg' }) }}
                viewBox="0 0 130 65"
              >
                <title>antique skeleton key</title>
                <path
                  d="M28 14 C16 14 10 22 14 32 C10 42 16 50 28 50 C36 50 42 44 43 36 H108 L114 32 L108 28 H43 C42 20 36 14 28 14 Z"
                  fill="url(#brassMetal)"
                  stroke="#382208"
                  strokeWidth="1.6"
                />
                <circle cx="24" cy="24" r="5" fill="#dfcba3" stroke="#382208" strokeWidth="1.3" />
                <circle cx="24" cy="40" r="5" fill="#dfcba3" stroke="#382208" strokeWidth="1.3" />
                <circle cx="34" cy="32" r="4.5" fill="#dfcba3" stroke="#382208" strokeWidth="1.3" />
                <rect x="46" y="25" width="4" height="14" rx="1.5" fill="url(#brassMetal)" stroke="#382208" strokeWidth="1.2" />
                <rect x="52" y="26" width="3" height="12" rx="1" fill="url(#brassMetal)" stroke="#382208" strokeWidth="1.2" />
                <path
                  d="M88 35 V50 H95 V43 H99 V50 H106 V35 Z"
                  fill="url(#brassMetal)"
                  stroke="#382208"
                  strokeWidth="1.5"
                />
                <line x1="56" y1="30" x2="106" y2="30" stroke="rgba(255,250,220,.65)" strokeWidth="1.3" />
              </svg>

              <svg
                className="cut-obj"
                style={{ left: '40%', top: '6%', ...cssVars({ '--w': '110px', '--r': '14deg' }) }}
                viewBox="0 0 120 120"
              >
                <title>MCR vinyl record</title>
                <circle cx="60" cy="60" r="55" fill="#111010" stroke="#050505" strokeWidth="2" />
                <path d="M60 60 L22 20 A55 55 0 0 1 52 6 Z" fill="rgba(255,255,255,.12)" />
                <path d="M60 60 L98 100 A55 55 0 0 1 68 114 Z" fill="rgba(255,255,255,.10)" />
                <g fill="none" stroke="#2b2828" strokeWidth=".9">
                  <circle cx="60" cy="60" r="49" />
                  <circle cx="60" cy="60" r="44" />
                  <circle cx="60" cy="60" r="39" />
                  <circle cx="60" cy="60" r="34" />
                  <circle cx="60" cy="60" r="29" />
                  <circle cx="60" cy="60" r="24" />
                </g>
                <circle cx="60" cy="60" r="19" fill="#7d182b" stroke="#0a0505" strokeWidth="1.5" />
                <circle cx="60" cy="60" r="16" fill="none" stroke="#d9a443" strokeWidth=".8" strokeDasharray="2 1" />
                <text x="60" y="51" fontFamily="serif" fontSize="5.5" fontWeight="bold" fill="#f7ebd2" textAnchor="middle">
                  THREE CHEERS
                </text>
                <text x="60" y="72" fontFamily="serif" fontSize="5" fill="#ffd98e" textAnchor="middle">
                  SIDE A · 33 RPM
                </text>
                <circle cx="60" cy="60" r="3.5" fill="#e6d3ad" stroke="#000" strokeWidth="1" />
              </svg>

              <svg
                className="cut-obj"
                style={{ left: '53%', top: '32%', ...cssVars({ '--w': '84px', '--r': '-12deg' }) }}
                viewBox="0 0 84 150"
              >
                <title>silver flip phone</title>
                <rect x="63" y="6" width="6" height="22" rx="2.5" fill="#232528" stroke="#0c0d0e" strokeWidth="1.3" />
                <rect x="17" y="22" width="46" height="56" rx="9" fill="url(#chromeMetal)" stroke="#232629" strokeWidth="2" />
                <rect x="22" y="28" width="36" height="42" rx="4" fill="#14181f" stroke="#3c424d" strokeWidth="1.2" />
                <rect x="25" y="32" width="30" height="32" rx="2" fill="#4f86b8" />
                <text x="40" y="46" fontFamily="monospace" fontSize="6.5" fontWeight="bold" fill="#0d1e30" textAnchor="middle">
                  11:11 PM
                </text>
                <text x="40" y="56" fontFamily="monospace" fontSize="5.5" fill="#0d1e30" textAnchor="middle">
                  1 NEW MSG
                </text>
                <rect x="15" y="75" width="50" height="6" rx="3" fill="#5e646c" stroke="#1f2226" strokeWidth="1.4" />
                <rect x="17" y="80" width="46" height="62" rx="9" fill="url(#chromeMetal)" stroke="#232629" strokeWidth="2" />
                <circle cx="40" cy="94" r="7.5" fill="#d0d5dc" stroke="#363a40" strokeWidth="1.4" />
                <circle cx="40" cy="94" r="3.5" fill="#707780" />
                <g fill="#e4e8ed" stroke="#454a52" strokeWidth=".9">
                  <rect x="23" y="105" width="9" height="5.5" rx="1.5" />
                  <rect x="35.5" y="105" width="9" height="5.5" rx="1.5" />
                  <rect x="48" y="105" width="9" height="5.5" rx="1.5" />
                  <rect x="23" y="113" width="9" height="5.5" rx="1.5" />
                  <rect x="35.5" y="113" width="9" height="5.5" rx="1.5" />
                  <rect x="48" y="113" width="9" height="5.5" rx="1.5" />
                  <rect x="23" y="121" width="9" height="5.5" rx="1.5" />
                  <rect x="35.5" y="121" width="9" height="5.5" rx="1.5" />
                  <rect x="48" y="121" width="9" height="5.5" rx="1.5" />
                  <rect x="23" y="129" width="9" height="5.5" rx="1.5" />
                  <rect x="35.5" y="129" width="9" height="5.5" rx="1.5" />
                  <rect x="48" y="129" width="9" height="5.5" rx="1.5" />
                </g>
              </svg>

              <svg
                className="cut-obj"
                style={{ left: '64%', top: '5%', ...cssVars({ '--w': '104px', '--r': '9deg' }) }}
                viewBox="0 0 115 138"
              >
                <title>leather sketchbook &amp; novel</title>
                <path d="M22 14 H95 V122 H22 Z" fill="#efe2c6" stroke="#3b2614" strokeWidth="1.5" />
                <line x1="92" y1="16" x2="92" y2="120" stroke="#cbb68e" strokeWidth="1.2" />
                <line x1="89" y1="16" x2="89" y2="120" stroke="#cbb68e" strokeWidth="1.2" />
                <rect x="16" y="12" width="74" height="112" rx="4" fill="#4f141f" stroke="#1c050a" strokeWidth="2" />
                <rect x="23" y="12" width="4" height="112" fill="#2c0910" />
                <g fill="#6b1e2c" stroke="#24070d" strokeWidth="1">
                  <rect x="16" y="28" width="9" height="4" />
                  <rect x="16" y="54" width="9" height="4" />
                  <rect x="16" y="80" width="9" height="4" />
                  <rect x="16" y="104" width="9" height="4" />
                </g>
                <rect x="32" y="22" width="50" height="92" fill="none" stroke="#d4a348" strokeWidth="1.6" />
                <rect x="35" y="25" width="44" height="86" fill="none" stroke="#d4a348" strokeWidth=".7" />
                <circle cx="57" cy="68" r="10" fill="none" stroke="#d4a348" strokeWidth="1.2" />
                <path d="M78 124 V135 L73 130 L68 135 V124 Z" fill="#c9953c" stroke="#382208" strokeWidth="1" />
              </svg>

              <svg
                className="cut-obj"
                style={{ left: '75.5%', top: '40%', ...cssVars({ '--w': '66px', '--r': '22deg' }) }}
                viewBox="0 0 64 150"
              >
                <title>MLS laboratory test tube</title>
                <path d="M21 8 H43 L41 25 H23 Z" fill="#b8844c" stroke="#472c12" strokeWidth="1.5" />
                <circle cx="28" cy="14" r="1" fill="#6b441e" />
                <circle cx="36" cy="19" r="1.2" fill="#6b441e" />
                <rect
                  x="16"
                  y="23"
                  width="32"
                  height="4"
                  rx="2"
                  fill="rgba(235,248,252,.85)"
                  stroke="#3b545e"
                  strokeWidth="1.3"
                />
                <path
                  d="M19 27 H45 V122 A13 13 0 0 1 19 122 Z"
                  fill="rgba(218,240,246,.42)"
                  stroke="#3b545e"
                  strokeWidth="1.6"
                />
                <path d="M20.5 74 Q32.5 78 43.5 74 V122 A11.5 11.5 0 0 1 20.5 122 Z" fill="#8e182e" />
                <ellipse cx="32" cy="74" rx="11.5" ry="2.2" fill="#ba2944" />
                <g stroke="#293d45" strokeWidth="1.1">
                  <line x1="36" y1="45" x2="43" y2="45" />
                  <line x1="38" y1="55" x2="43" y2="55" />
                  <line x1="36" y1="65" x2="43" y2="65" />
                  <line x1="38" y1="85" x2="43" y2="85" />
                  <line x1="36" y1="95" x2="43" y2="95" />
                  <line x1="38" y1="105" x2="43" y2="105" />
                </g>
                <line x1="23" y1="30" x2="23" y2="118" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity=".78" />
              </svg>

              <svg
                className="cut-obj"
                style={{ left: '81%', top: '6%', ...cssVars({ '--w': '102px', '--r': '-9deg' }) }}
                viewBox="0 0 115 138"
              >
                <title>stethoscope</title>
                <ellipse cx="30" cy="14" rx="4.5" ry="3.5" fill="#f5f0e6" stroke="#222" strokeWidth="1.3" />
                <ellipse cx="64" cy="14" rx="4.5" ry="3.5" fill="#f5f0e6" stroke="#222" strokeWidth="1.3" />
                <path d="M30 17 V38 M64 17 V38" stroke="url(#chromeMetal)" strokeWidth="4.5" strokeLinecap="round" />
                <path d="M38 34 Q47 38 56 34" fill="none" stroke="#7d848c" strokeWidth="2.5" />
                <path d="M30 37 C30 62 64 62 64 37" fill="none" stroke="#1c1c1e" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M47 57 V98 C47 120 88 120 88 94 V82" fill="none" stroke="#1c1c1e" strokeWidth="6" strokeLinecap="round" />
                <path d="M47 57 V98 C47 120 88 120 88 94 V82" fill="none" stroke="#48484d" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="88" cy="76" r="14" fill="url(#chromeMetal)" stroke="#232629" strokeWidth="2" />
                <circle cx="88" cy="76" r="10.5" fill="#e8ecef" stroke="#5e646c" strokeWidth="1.2" />
                <circle cx="88" cy="76" r="3.5" fill="#707780" />
              </svg>

              <svg
                className="cut-obj"
                style={{ left: '10%', top: '55%', ...cssVars({ '--w': '86px', '--r': '-12deg' }) }}
                viewBox="0 0 120 130"
              >
                <title>pressed autumn leaf</title>
                <path d="M58 92 Q54 112 46 125" fill="none" stroke="#3b1808" strokeWidth="3.2" strokeLinecap="round" />
                <path
                  d="M58 94 C36 92 18 82 14 66 C22 65 24 61 18 55 C28 52 30 47 24 40 C36 37 40 30 38 20 C48 22 54 16 58 6 C63 16 69 22 79 20 C77 30 81 37 93 40 C87 47 89 52 99 55 C93 61 95 65 103 66 C99 82 81 92 58 94 Z"
                  fill="url(#leafGrad1)"
                  stroke="#2b0d04"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M58 94 Q59 50 58 10 M58 78 Q38 74 20 66 M58 76 Q78 73 96 66 M58 60 Q40 54 24 43 M58 58 Q77 53 93 43 M58 40 Q46 33 40 23 M58 38 Q71 32 77 23"
                  fill="none"
                  stroke="#361205"
                  strokeWidth="1.2"
                />
              </svg>

              <svg
                className="cut-obj"
                style={{ left: '36%', top: '45%', ...cssVars({ '--w': '64px', '--r': '5deg' }) }}
                viewBox="0 0 70 155"
              >
                <title>melted beeswax candle</title>
                <circle cx="35" cy="24" r="20" fill="rgba(255,210,115,.35)" />
                <path d="M35 8 C28 20 28 31 35 34 C42 31 42 20 35 8 Z" fill="#ff9e22" />
                <path d="M35 15 C31 22 31 29 35 32 C39 29 39 22 35 15 Z" fill="#fffbe6" />
                <line x1="35" y1="32" x2="35" y2="39" stroke="#1c110a" strokeWidth="2" />
                <rect x="25" y="39" width="20" height="86" fill="#edd398" stroke="#473114" strokeWidth="1.5" />
                <path
                  d="M25 39 C23 52 24 68 26 68 C28 68 27 54 29 45 C31 58 30 78 33 78 C35 78 34 55 37 44 C39 54 40 64 42 64 C44 64 43 48 45 39 Z"
                  fill="#faf0d4"
                  stroke="#694b21"
                  strokeWidth="1"
                />
                <ellipse cx="35" cy="134" rx="26" ry="7" fill="url(#brassMetal)" stroke="#382208" strokeWidth="1.5" />
                <rect x="23" y="123" width="24" height="10" rx="2" fill="url(#brassMetal)" stroke="#382208" strokeWidth="1.4" />
                <path d="M56 132 C65 130 65 121 57 121" fill="none" stroke="#9e6f24" strokeWidth="3" strokeLinecap="round" />
              </svg>

              <svg
                className="cut-obj"
                style={{ left: '86%', top: '54%', ...cssVars({ '--w': '88px', '--r': '14deg' }) }}
                viewBox="0 0 140 120"
              >
                <title>burgundy satin ribbon</title>
                <path
                  d="M66 56 C44 74 28 96 14 112 L30 108 L36 118 C48 98 60 76 70 60 Z"
                  fill="url(#satinGrad)"
                  stroke="#24040a"
                  strokeWidth="1.2"
                />
                <path
                  d="M74 56 C92 76 106 98 122 114 L106 109 L100 118 C88 98 78 76 70 60 Z"
                  fill="url(#satinGrad)"
                  stroke="#24040a"
                  strokeWidth="1.2"
                />
                <path
                  d="M68 50 C42 20 8 24 14 50 C18 68 48 64 68 54 Z"
                  fill="url(#satinGrad)"
                  stroke="#24040a"
                  strokeWidth="1.4"
                />
                <path
                  d="M72 50 C98 20 132 24 126 50 C122 68 92 64 72 54 Z"
                  fill="url(#satinGrad)"
                  stroke="#24040a"
                  strokeWidth="1.4"
                />
                <rect
                  x="61"
                  y="42"
                  width="18"
                  height="17"
                  rx="5"
                  fill="url(#satinGrad)"
                  stroke="#24040a"
                  strokeWidth="1.4"
                />
              </svg>
            </div>
          </section>

          {/* ===== THE FOUR DOORS ===== */}
          <div className="doors">
            <button className="door" onClick={() => openPanel('d1')}>
              <svg className="ic" viewBox="0 0 120 130" aria-hidden="true">
                <path d="M58 92 Q54 112 46 125" fill="none" stroke="#3b1808" strokeWidth="3.2" strokeLinecap="round" />
                <path
                  d="M58 94 C36 92 18 82 14 66 C22 65 24 61 18 55 C28 52 30 47 24 40 C36 37 40 30 38 20 C48 22 54 16 58 6 C63 16 69 22 79 20 C77 30 81 37 93 40 C87 47 89 52 99 55 C93 61 95 65 103 66 C99 82 81 92 58 94 Z"
                  fill="url(#leafGrad1)"
                  stroke="#2b0d04"
                  strokeWidth="1.5"
                />
                <path
                  d="M58 94 Q59 50 58 10 M58 78 Q38 74 20 66 M58 76 Q78 73 96 66 M58 60 Q40 54 24 43 M58 58 Q77 53 93 43"
                  fill="none"
                  stroke="#361205"
                  strokeWidth="1.3"
                />
              </svg>
              Education, Experiences &amp; Achievements<small>where I&apos;ve been</small>
            </button>

            <button className="door" onClick={() => openPanel('d2')}>
              <svg className="ic" viewBox="0 0 140 120" aria-hidden="true">
                <path
                  d="M66 56 C44 74 28 96 14 112 L30 108 L36 118 C48 98 60 76 70 60 Z"
                  fill="url(#satinGrad)"
                  stroke="#24040a"
                  strokeWidth="1.2"
                />
                <path
                  d="M74 56 C92 76 106 98 122 114 L106 109 L100 118 C88 98 78 76 70 60 Z"
                  fill="url(#satinGrad)"
                  stroke="#24040a"
                  strokeWidth="1.2"
                />
                <path
                  d="M68 50 C42 20 8 24 14 50 C18 68 48 64 68 54 Z"
                  fill="url(#satinGrad)"
                  stroke="#24040a"
                  strokeWidth="1.4"
                />
                <path
                  d="M72 50 C98 20 132 24 126 50 C122 68 92 64 72 54 Z"
                  fill="url(#satinGrad)"
                  stroke="#24040a"
                  strokeWidth="1.4"
                />
                <rect
                  x="61"
                  y="42"
                  width="18"
                  height="17"
                  rx="5"
                  fill="url(#satinGrad)"
                  stroke="#24040a"
                  strokeWidth="1.4"
                />
              </svg>
              Hobbies &amp; Interests<small>get to know me!</small>
            </button>

            <button className="door" onClick={() => openPanel('d3')}>
              <svg className="ic" viewBox="0 0 70 155" aria-hidden="true">
                <path d="M35 8 C28 20 28 31 35 34 C42 31 42 20 35 8 Z" fill="#ff9e22" />
                <path d="M35 15 C31 22 31 29 35 32 C39 29 39 22 35 15 Z" fill="#fffbe6" />
                <line x1="35" y1="32" x2="35" y2="39" stroke="#1c110a" strokeWidth="2" />
                <rect x="25" y="39" width="20" height="86" fill="#edd398" stroke="#473114" strokeWidth="1.5" />
                <path
                  d="M25 39 C23 52 24 68 26 68 C28 68 27 54 29 45 C31 58 30 78 33 78 C35 78 34 55 37 44 C39 54 40 64 42 64 C44 64 43 48 45 39 Z"
                  fill="#faf0d4"
                />
                <ellipse cx="35" cy="134" rx="26" ry="7" fill="url(#brassMetal)" stroke="#382208" strokeWidth="1.5" />
                <rect x="23" y="123" width="24" height="10" rx="2" fill="url(#brassMetal)" stroke="#382208" strokeWidth="1.4" />
              </svg>
              My Activities<small>prelim · midterm · finals</small>
            </button>

            <button className="door" onClick={() => openPanel('d4')}>
              <svg className="ic" viewBox="0 0 130 65" aria-hidden="true">
                <path
                  d="M28 14 C16 14 10 22 14 32 C10 42 16 50 28 50 C36 50 42 44 43 36 H108 L114 32 L108 28 H43 C42 20 36 14 28 14 Z"
                  fill="url(#brassMetal)"
                  stroke="#382208"
                  strokeWidth="1.6"
                />
                <circle cx="24" cy="24" r="5" fill="#1f060c" stroke="#382208" strokeWidth="1.3" />
                <circle cx="24" cy="40" r="5" fill="#1f060c" stroke="#382208" strokeWidth="1.3" />
                <circle cx="34" cy="32" r="4.5" fill="#1f060c" stroke="#382208" strokeWidth="1.3" />
                <path
                  d="M88 35 V50 H95 V43 H99 V50 H106 V35 Z"
                  fill="url(#brassMetal)"
                  stroke="#382208"
                  strokeWidth="1.5"
                />
              </svg>
              Reflection<small>looking back</small>
            </button>
          </div>
        </div>
      </div>

      {/* ===================== DOMAIN 1 ===================== */}
      <div
        className={`panel${openDomain === 'd1' ? ' open' : ''}`}
        id="d1"
        ref={(el) => {
          panelRefs.current.d1 = el;
        }}
      >
        <button className="close" aria-label="Close" onClick={closeAll}>
          ✕
        </button>
        <div className="sheet">
          <span className="sc t" />
          <div className="title">
            <h2>Education, Experiences &amp; Achievements</h2>
            <p>the path so far</p>
          </div>

          <div className="box">
            <h3>♦ Education</h3>
            <div className="body">
              <div className="entry">
                <b>The Manila Times College of Subic</b>
                <span className="when">Bachelor of Science in Medical Laboratory Science</span>
                Expected graduation: June 2028 · GPA: 94
              </div>
              <div className="entry">
                <b>Castillejos National High School (CNHS)</b>
                <span className="when">S.Y. 2023 – 2024</span>High Honors
              </div>
              <div className="entry">
                <b>Precious Heritage School of Zambales (PHSZ)</b>
                <span className="when">S.Y. 2022 – 2023</span>Valedictorian
              </div>
              <div className="entry">
                <b>To God Be The Glory Christian Academy</b>
                <span className="when">S.Y. 2021 – 2022</span>High Honors
              </div>
            </div>
          </div>

          <div className="box">
            <h3>♦ Experience</h3>
            <div className="body">
              <div className="entry">
                <b>Work Immersion Intern</b>
                <span className="when">Castillejos Rural Health Unit · February 10 – 21, 2025</span>
                Developed strong interpersonal and administrative skills by assisting a high number of patients and
                managing records in a professional healthcare environment.
              </div>
            </div>
          </div>

          <div className="box">
            <h3>♦ Achievements &amp; Honors</h3>
            <div className="body">
              <ul>
                <li>
                  <b>Dean&apos;s Lister</b>, The Manila Times College of Subic · 1st Semester, S.Y. 2025 – 2026
                </li>
                <li>
                  <b>High Honors</b>, Castillejos National High School · S.Y. 2023 – 2024
                </li>
                <li>
                  <b>Valedictorian</b>, Precious Heritage School of Zambales · S.Y. 2022 – 2023
                </li>
                <li>
                  <b>3rd Place</b>, Quipper North Central Luzon Regional Poster Slogan Contest (PHSZ) · November 29, 2022
                </li>
                <li>
                  <b>High Honors</b>, To God Be The Glory Christian Academy · S.Y. 2021 – 2022
                </li>
              </ul>
            </div>
          </div>

          <div className="box">
            <h3>♦ Training &amp; Activities</h3>
            <div className="body">
              <div className="entry">
                <b>Basic Life Support Training</b>
                <span className="when">ZMMG COOP Hospital · November 8, 2025</span>
                Completed comprehensive training in Cardiopulmonary Resuscitation (CPR), rescue breathing, and
                emergency response protocols.
              </div>
              <div className="entry">
                <b>Treasurer (Club Officer)</b>, Theatre Guild, CNHS
                <span className="when">August 2024 – May 2025</span>
                Managed financial records, tracked expenses, and ensured accurate financial reporting for all
                organization activities.
              </div>
              <div className="entry">
                <b>Emergency Response Team Member</b>, CNHS
                <span className="when">August 2024 – May 2025</span>
                Served as a first responder for campus events, providing medical assistance and maintaining calm
                communication during emergencies, working with a team to uphold safety protocols.
              </div>
              <div className="entry">
                <b>Technical Director</b>, Ang Kastillyo: Filipino Radio Broadcasting, CNHS
                <span className="when">March 2024 – December 2024</span>
                Maintained and operated audio equipment and technical effects in live broadcasts under high pressure,
                demonstrating quick problem-solving and technical proficiency.
              </div>
              <div className="entry">
                <b>Editor-in-Chief</b>, Precious Gazette, PHSZ
                <span className="when">May 2023 – June 2023</span>
                Managed the production of the school publication, ensuring accuracy in content while meeting strict
                editorial deadlines.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===================== DOMAIN 2 ===================== */}
      <div
        className={`panel${openDomain === 'd2' ? ' open' : ''}`}
        id="d2"
        ref={(el) => {
          panelRefs.current.d2 = el;
        }}
      >
        <button className="close" aria-label="Close" onClick={closeAll}>
          ✕
        </button>
        <div className="sheet">
          <span className="sc t" />
          <div className="title">
            <h2>Hobbies &amp; Interests</h2>
            <p>get to know me!</p>
          </div>

          <div className="box">
            <h3>♪ Playing Instruments</h3>
            <div className="body">
              <p style={{ textAlign: 'center' }}>
                I play the piano, ukulele, guitar, bass, violin, and drums, but the <b>ukulele</b> and <b>piano</b> are
                my main loves.
              </p>
              <div className="stickers">
                <div className="sticker main" style={cssVars({ '--r': '-5deg' })}>
                  <svg viewBox="0 0 90 175">
                    <g fill="#e8dcc4" stroke="#261208" strokeWidth="1">
                      <rect x="31" y="7" width="5" height="3.5" rx="1" />
                      <rect x="31" y="14" width="5" height="3.5" rx="1" />
                      <rect x="54" y="7" width="5" height="3.5" rx="1" />
                      <rect x="54" y="14" width="5" height="3.5" rx="1" />
                    </g>
                    <path d="M36 4 H54 L52 24 H38 Z" fill="#4a210d" stroke="#1f0b04" strokeWidth="1.5" />
                    <rect x="40" y="24" width="10" height="66" fill="#2c1308" stroke="#1a0903" strokeWidth="1.2" />
                    <g stroke="#c7b293" strokeWidth=".9">
                      <line x1="40" y1="32" x2="50" y2="32" />
                      <line x1="40" y1="40" x2="50" y2="40" />
                      <line x1="40" y1="48" x2="50" y2="48" />
                      <line x1="40" y1="56" x2="50" y2="56" />
                      <line x1="40" y1="64" x2="50" y2="64" />
                      <line x1="40" y1="72" x2="50" y2="72" />
                    </g>
                    <circle cx="45" cy="44" r="1.2" fill="#f5ebd6" />
                    <circle cx="45" cy="60" r="1.2" fill="#f5ebd6" />
                    <path
                      d="M45 78 C21 78 17 104 29 114 C11 126 16 164 45 164 C74 164 79 126 61 114 C73 104 69 78 45 78 Z"
                      fill="url(#koaWood)"
                      stroke="#240c03"
                      strokeWidth="2"
                    />
                    <circle
                      cx="45"
                      cy="118"
                      r="13"
                      fill="none"
                      stroke="#e3b86b"
                      strokeWidth="1.8"
                      strokeDasharray="2 1.5"
                    />
                    <circle cx="45" cy="118" r="10.5" fill="#140703" stroke="#2c1106" strokeWidth="1.2" />
                    <rect x="33" y="141" width="24" height="6" rx="1.5" fill="#2b1207" />
                    <line x1="35" y1="143" x2="55" y2="143" stroke="#f7eedc" strokeWidth="1.5" />
                    <g stroke="#f5eedc" strokeWidth=".75">
                      <line x1="41.5" y1="22" x2="40" y2="143" />
                      <line x1="43.8" y1="22" x2="43.2" y2="143" />
                      <line x1="46.2" y1="22" x2="46.8" y2="143" />
                      <line x1="48.5" y1="22" x2="50" y2="143" />
                    </g>
                  </svg>
                  <span>Ukulele</span>
                </div>

                <div className="sticker main" style={cssVars({ '--r': '4deg' })}>
                  <svg viewBox="0 0 110 140">
                    <rect x="10" y="24" width="90" height="84" rx="4" fill="#3a120a" stroke="#140402" strokeWidth="2" />
                    <rect x="24" y="10" width="62" height="26" rx="2" fill="#521b10" stroke="#140402" strokeWidth="1.5" />
                    <rect x="32" y="13" width="22" height="20" fill="#f7ebd2" stroke="#8c7a5b" strokeWidth=".8" />
                    <rect x="56" y="13" width="22" height="20" fill="#f7ebd2" stroke="#8c7a5b" strokeWidth=".8" />
                    <g stroke="#3b2c1d" strokeWidth=".7">
                      <line x1="35" y1="18" x2="51" y2="18" />
                      <line x1="35" y1="22" x2="51" y2="22" />
                      <line x1="35" y1="26" x2="51" y2="26" />
                      <line x1="59" y1="18" x2="75" y2="18" />
                      <line x1="59" y1="22" x2="75" y2="22" />
                      <line x1="59" y1="26" x2="75" y2="26" />
                    </g>
                    <rect x="44" y="42" width="22" height="3.5" rx="1" fill="url(#brassMetal)" />
                    <rect x="14" y="50" width="82" height="44" rx="2" fill="#fbf3e1" stroke="#1c0f0a" strokeWidth="1.5" />
                    <g stroke="#291a12" strokeWidth="1">
                      <line x1="25.7" y1="50" x2="25.7" y2="94" />
                      <line x1="37.4" y1="50" x2="37.4" y2="94" />
                      <line x1="49.1" y1="50" x2="49.1" y2="94" />
                      <line x1="60.8" y1="50" x2="60.8" y2="94" />
                      <line x1="72.5" y1="50" x2="72.5" y2="94" />
                      <line x1="84.2" y1="50" x2="84.2" y2="94" />
                    </g>
                    <g fill="#140d0f" stroke="#000" strokeWidth="1">
                      <rect x="21" y="50" width="8" height="27" rx="1" />
                      <rect x="33" y="50" width="8" height="27" rx="1" />
                      <rect x="56" y="50" width="8" height="27" rx="1" />
                      <rect x="68" y="50" width="8" height="27" rx="1" />
                      <rect x="80" y="50" width="8" height="27" rx="1" />
                    </g>
                    <rect x="45" y="108" width="4" height="14" fill="url(#brassMetal)" stroke="#241304" strokeWidth=".9" />
                    <rect x="53" y="108" width="4" height="14" fill="url(#brassMetal)" stroke="#241304" strokeWidth=".9" />
                    <rect x="61" y="108" width="4" height="14" fill="url(#brassMetal)" stroke="#241304" strokeWidth=".9" />
                  </svg>
                  <span>Piano</span>
                </div>

                <div className="sticker" style={cssVars({ '--r': '-3deg' })}>
                  <svg viewBox="0 0 100 190">
                    <g fill="url(#chromeMetal)" stroke="#1f1f1f" strokeWidth=".9">
                      <rect x="37" y="7" width="4.5" height="3.5" rx="1" />
                      <rect x="37" y="14" width="4.5" height="3.5" rx="1" />
                      <rect x="37" y="21" width="4.5" height="3.5" rx="1" />
                      <rect x="58.5" y="7" width="4.5" height="3.5" rx="1" />
                      <rect x="58.5" y="14" width="4.5" height="3.5" rx="1" />
                      <rect x="58.5" y="21" width="4.5" height="3.5" rx="1" />
                    </g>
                    <path d="M42 4 H58 L56 28 H44 Z" fill="#2b1208" stroke="#120602" strokeWidth="1.4" />
                    <rect x="45" y="28" width="10" height="72" fill="#261007" stroke="#120602" strokeWidth="1.2" />
                    <g stroke="#d4c5ab" strokeWidth=".8">
                      <line x1="45" y1="36" x2="55" y2="36" />
                      <line x1="45" y1="44" x2="55" y2="44" />
                      <line x1="45" y1="52" x2="55" y2="52" />
                      <line x1="45" y1="60" x2="55" y2="60" />
                      <line x1="45" y1="68" x2="55" y2="68" />
                      <line x1="45" y1="76" x2="55" y2="76" />
                      <line x1="45" y1="84" x2="55" y2="84" />
                      <line x1="45" y1="92" x2="55" y2="92" />
                    </g>
                    <circle cx="50" cy="48" r="1.1" fill="#f7eedc" />
                    <circle cx="50" cy="64" r="1.1" fill="#f7eedc" />
                    <circle cx="50" cy="80" r="1.1" fill="#f7eedc" />
                    <path
                      d="M50 86 C26 86 20 110 31 122 C13 136 16 178 50 178 C84 178 87 136 69 122 C80 110 74 86 50 86 Z"
                      fill="url(#sunburstWood)"
                      stroke="#f5e6c8"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M50 86 C26 86 20 110 31 122 C13 136 16 178 50 178 C84 178 87 136 69 122 C80 110 74 86 50 86 Z"
                      fill="none"
                      stroke="#1a0803"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M60 115 C69 116 74 128 69 138 C65 144 58 142 58 134 C61 129 61 120 60 115 Z"
                      fill="#4a1109"
                      stroke="#1f0502"
                      strokeWidth=".9"
                    />
                    <circle cx="50" cy="122" r="14" fill="none" stroke="#f2d59b" strokeWidth="1.6" />
                    <circle cx="50" cy="122" r="11.5" fill="#120603" />
                    <path d="M35 150 H65 L63 157 H37 Z" fill="#240e06" stroke="#0f0502" strokeWidth="1" />
                    <line x1="38" y1="152" x2="62" y2="152" stroke="#fff9eb" strokeWidth="1.4" />
                    <g stroke="#e8dfd1" strokeWidth=".6">
                      <line x1="46" y1="26" x2="42" y2="152" />
                      <line x1="47.6" y1="26" x2="45.2" y2="152" />
                      <line x1="49.2" y1="26" x2="48.4" y2="152" />
                      <line x1="50.8" y1="26" x2="51.6" y2="152" />
                      <line x1="52.4" y1="26" x2="54.8" y2="152" />
                      <line x1="54" y1="26" x2="58" y2="152" />
                    </g>
                  </svg>
                  <span>Guitar</span>
                </div>

                <div className="sticker" style={cssVars({ '--r': '5deg' })}>
                  <svg viewBox="0 0 100 195">
                    <g fill="url(#chromeMetal)" stroke="#1c1c1c" strokeWidth="1">
                      <circle cx="40" cy="7" r="3" />
                      <circle cx="40" cy="13" r="3" />
                      <circle cx="40" cy="19" r="3" />
                      <circle cx="40" cy="25" r="3" />
                    </g>
                    <path d="M44 4 C54 4 57 12 54 28 H45 Z" fill="#dfb36c" stroke="#3b230a" strokeWidth="1.4" />
                    <rect x="46" y="28" width="8" height="84" fill="#291208" stroke="#120602" strokeWidth="1.2" />
                    <g stroke="#cfc2ab" strokeWidth=".75">
                      <line x1="46" y1="38" x2="54" y2="38" />
                      <line x1="46" y1="48" x2="54" y2="48" />
                      <line x1="46" y1="58" x2="54" y2="58" />
                      <line x1="46" y1="68" x2="54" y2="68" />
                      <line x1="46" y1="78" x2="54" y2="78" />
                      <line x1="46" y1="88" x2="54" y2="88" />
                      <line x1="46" y1="98" x2="54" y2="98" />
                    </g>
                    <path
                      d="M36 92 C29 92 26 112 31 126 C18 142 18 182 48 184 C78 186 82 152 70 132 C76 118 72 104 65 104 C61 104 59 114 54 114 H46 C42 114 41 92 36 92 Z"
                      fill="url(#bassBody)"
                      stroke="#1a0307"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M43 114 H56 C62 118 67 132 62 148 L48 164 L32 146 C30 132 36 118 43 114 Z"
                      fill="#f4e8ce"
                      stroke="#291c12"
                      strokeWidth="1.1"
                    />
                    <rect x="41" y="128" width="9" height="6" rx="1" fill="#18181a" stroke="#000" strokeWidth=".9" />
                    <rect x="50" y="133" width="9" height="6" rx="1" fill="#18181a" stroke="#000" strokeWidth=".9" />
                    <rect x="41" y="162" width="18" height="7" rx="1" fill="url(#chromeMetal)" stroke="#1f1f1f" strokeWidth="1" />
                    <circle cx="62" cy="156" r="2.8" fill="url(#chromeMetal)" stroke="#111" strokeWidth=".9" />
                    <circle cx="57" cy="166" r="2.8" fill="url(#chromeMetal)" stroke="#111" strokeWidth=".9" />
                    <g stroke="#d8dde3" strokeWidth="1">
                      <line x1="47.2" y1="26" x2="44.5" y2="162" />
                      <line x1="49" y1="26" x2="48.2" y2="162" />
                      <line x1="51" y1="26" x2="51.8" y2="162" />
                      <line x1="52.8" y1="26" x2="55.5" y2="162" />
                    </g>
                  </svg>
                  <span>Bass</span>
                </div>

                <div className="sticker" style={cssVars({ '--r': '-4deg' })}>
                  <svg viewBox="0 0 100 185">
                    <circle cx="50" cy="10" r="5.5" fill="#5e2108" stroke="#1f0902" strokeWidth="1.4" />
                    <circle cx="50" cy="10" r="2.2" fill="#290c02" />
                    <g fill="#1c0d07">
                      <rect x="40" y="16" width="6" height="3" rx="1" />
                      <rect x="40" y="23" width="6" height="3" rx="1" />
                      <rect x="54" y="19" width="6" height="3" rx="1" />
                      <rect x="54" y="26" width="6" height="3" rx="1" />
                    </g>
                    <path d="M47 15 H53 L55 96 H45 Z" fill="#171210" />
                    <path
                      d="M50 58 C31 58 27 78 36 86 C39 90 39 98 35 102 C22 112 22 152 50 152 C78 152 78 112 65 102 C61 98 61 90 64 86 C73 78 69 58 50 58 Z"
                      fill="url(#violinWood)"
                      stroke="#290c02"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M50 61 C34 61 30 79 38 86 C41 90 41 98 37 102 C25 111 25 149 50 149 C75 149 75 111 63 102 C59 98 59 90 62 86 C70 79 66 61 50 61 Z"
                      fill="none"
                      stroke="#1c0802"
                      strokeWidth=".8"
                    />
                    <path
                      d="M38 96 C35 104 37 114 34 120 M62 96 C65 104 63 114 66 120"
                      fill="none"
                      stroke="#140501"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <rect x="43" y="108" width="14" height="3.5" fill="#e8c384" stroke="#4a2b0d" strokeWidth=".7" />
                    <path d="M46 124 H54 L52 150 H48 Z" fill="#171210" />
                    <ellipse
                      cx="38"
                      cy="144"
                      rx="10"
                      ry="6"
                      transform="rotate(-18 38 144)"
                      fill="#1c1411"
                      stroke="#080504"
                      strokeWidth="1.2"
                    />
                    <g stroke="#e8dfd1" strokeWidth=".6">
                      <line x1="48" y1="16" x2="47.5" y2="124" />
                      <line x1="49.3" y1="16" x2="49.1" y2="124" />
                      <line x1="50.7" y1="16" x2="50.9" y2="124" />
                      <line x1="52" y1="16" x2="52.5" y2="124" />
                    </g>
                    <line x1="14" y1="176" x2="86" y2="46" stroke="#6b230b" strokeWidth="2.4" strokeLinecap="round" />
                    <line x1="17" y1="178" x2="87" y2="50" stroke="#f7f1e3" strokeWidth="1.2" />
                    <rect x="13" y="171" width="6" height="5" transform="rotate(-61 13 171)" fill="#171210" />
                  </svg>
                  <span>Violin</span>
                </div>

                <div className="sticker" style={cssVars({ '--r': '3deg' })}>
                  <svg viewBox="0 0 110 155">
                    <g stroke="#4a2e10" strokeWidth="1">
                      <path d="M18 18 L66 76 L63 79 L15 21 Z" fill="#dfb169" />
                      <ellipse cx="65.5" cy="78.5" rx="2.8" ry="2" transform="rotate(48 65.5 78.5)" fill="#dfb169" />
                      <path d="M92 18 L44 76 L47 79 L95 21 Z" fill="#dfb169" />
                      <ellipse cx="44.5" cy="78.5" rx="2.8" ry="2" transform="rotate(-48 44.5 78.5)" fill="#dfb169" />
                    </g>
                    <path d="M16 74 V116 C16 128 94 128 94 116 V74 Z" fill="url(#bassBody)" stroke="#170408" strokeWidth="2" />
                    <ellipse cx="55" cy="74" rx="39" ry="13" fill="#f7eedc" stroke="#1f1a17" strokeWidth="2" />
                    <ellipse cx="55" cy="74" rx="35" ry="11" fill="none" stroke="#d4c5a9" strokeWidth="1" />
                    <path d="M16 74 C16 86 94 86 94 74" fill="none" stroke="url(#chromeMetal)" strokeWidth="4.5" />
                    <path d="M16 116 C16 128 94 128 94 116" fill="none" stroke="url(#chromeMetal)" strokeWidth="4" />
                    <g fill="url(#chromeMetal)" stroke="#1f2226" strokeWidth="1">
                      <rect x="23" y="83" width="5" height="29" rx="1.5" />
                      <rect x="41" y="87" width="5" height="31" rx="1.5" />
                      <rect x="64" y="87" width="5" height="31" rx="1.5" />
                      <rect x="82" y="83" width="5" height="29" rx="1.5" />
                    </g>
                  </svg>
                  <span>Drums</span>
                </div>
              </div>
              <p
                style={{
                  textAlign: 'center',
                  fontFamily: "'Times New Roman',Times,Georgia,serif",
                  fontStyle: 'italic',
                  fontWeight: 'bold',
                  fontSize: '1.1rem',
                  color: 'var(--wine)',
                }}
              >
                Try the keys ↓
              </p>
              <div className="piano" id="piano">
                {WHITE_NOTES.map((freq, i) => (
                  <React.Fragment key={i}>
                    <div
                      className={`key${activeKey === `w-${i}` ? ' on' : ''}`}
                      onClick={() => playNote(freq, `w-${i}`)}
                    />
                    {BLACK_NOTES[i] && (
                      <div
                        className={`key black${activeKey === `b-${i}` ? ' on' : ''}`}
                        style={{ left: `${10 + (i + 1) * 34}px` }}
                        onClick={(e) => {
                          e.stopPropagation();
                          playNote(BLACK_NOTES[i], `b-${i}`);
                        }}
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          <div className="box">
            <h3>✎ Drawing</h3>
            <div className="body">
              <p>My little gallery.</p>
              <div className="grid">
                <figure className="pic drawing">
                  <SmartImage directSrc="/assets/aistudio/720b120d-8c3f-43f1-a718-870fefadfc14_1bc74ac0.jpg" alt="Drawing 1" />
                </figure>
                <figure className="pic drawing">
                  <SmartImage directSrc="/assets/aistudio/a1ebda94-b820-4912-bcde-6dac982e0580_0ab084f8.jpg" alt="Drawing 2" />
                </figure>
                <figure className="pic drawing">
                  <SmartImage directSrc="/assets/aistudio/58963116-6488-4aa9-b12b-e807171c41ea_b595aca0.jpg" alt="Drawing 3" />
                </figure>
                <figure className="pic drawing">
                  <SmartImage directSrc="/assets/aistudio/2d06bb97-212b-4900-af59-0e465bc68591_747ca1cd.jpg" alt="Drawing 4" />
                </figure>
              </div>
            </div>
          </div>

          <div className="box">
            <h3>📺 Animated Shows</h3>
            <div className="body">
              <div className="spot">
                <figure className="pic wide">
                  <SmartImage
                    directSrc="/assets/aistudio/8cefa340-ba27-43a4-86b7-b39038abd75f_6c0cc844.jpg"
                    alt="Arcane"
                    imgStyle={{ objectPosition: 'center 25%' }}
                  />
                  <figcaption>Arcane</figcaption>
                </figure>
                <div>
                  <span className="tag">my favorite 🧪</span>
                  <h4>Arcane</h4>
                  <p>A must watch for it&apos;s plot and peak animation.</p>
                </div>
              </div>
              <div className="grid">
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/0a61c237-bee2-453e-9616-ae1e36aa7b83_3c684018.jpg" alt="Ponyo" />
                  <figcaption>Ponyo</figcaption>
                </figure>
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/08c1916c-5705-429e-b67d-7520553b04b7_215057db.jpg" alt="Gravity Falls" />
                  <figcaption>Gravity Falls</figcaption>
                </figure>
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/138a08c4-48a7-4967-873d-a914aba8ad53_cbf7dcc4.jpg" alt="Steven Universe" />
                  <figcaption>Steven Universe</figcaption>
                </figure>
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/adfe3efd-4457-4b75-a170-8e505b4a2c58_735b16be.jpg" alt="Attack on Titan" />
                  <figcaption>Attack on Titan</figcaption>
                </figure>
              </div>
            </div>
          </div>

          <div className="box">
            <h3>🎭 Musicals</h3>
            <div className="body">
              <div className="ticket">
                ★ ADMIT ONE ★ · front row, always
                <small>Hamilton · Wicked · Heathers · Dear Evan Hansen</small>
              </div>
              <div className="grid">
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/b7cf3452-6f6b-4716-abc2-0928ac062981_54495ce7.jpg" alt="Hamilton" />
                  <figcaption>Hamilton</figcaption>
                </figure>
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/97b3046c-d5e1-45ea-b9d1-195633b60de5_892ba155.jpg" alt="Wicked" />
                  <figcaption>Wicked</figcaption>
                </figure>
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/d06fca8e-920a-46d1-903c-e4383c5cd547_6bfbebf6.jpg" alt="Heathers" />
                  <figcaption>Heathers</figcaption>
                </figure>
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/a228083f-f9c1-4cb8-8320-25e3842a40e4_fa181aae.jpg" alt="Dear Evan Hansen" />
                  <figcaption>Dear Evan Hansen</figcaption>
                </figure>
              </div>
            </div>
          </div>

          <div className="box">
            <h3>🎮 Games I Play</h3>
            <div className="body">
              <div className="grid">
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/da8da7f9-8301-4d81-9703-16aece18f333_31a18c0d.jpg" alt="Roblox" />
                  <figcaption>Roblox</figcaption>
                </figure>
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/4d6d43a5-b4da-4ab1-b279-2de52ba9b239_3195e88d.jpg" alt="Mobile Legends" />
                  <figcaption>Mobile Legends</figcaption>
                </figure>
                <figure className="pic">
                  <SmartImage directSrc="/assets/aistudio/70254081-64c9-49f6-8363-b5fa55c194ed_a4e2aaca.jpg" alt="Minecraft" />
                  <figcaption>Minecraft</figcaption>
                </figure>
              </div>
            </div>
          </div>

          <div className="box">
            <h3>♫ Favorite Band: My Chemical Romance</h3>
            <div className="body">
              <p style={{ textAlign: 'center' }}>
                My favorite song of theirs: <i>I Don&apos;t Love You</i>. Drop the needle:
              </p>
              <div className={`deck${isPlaying ? ' on' : ''}`} id="deck">
                <div className="platter">
                  <div className={`vinyl${isPlaying ? ' playing' : ''}`} id="vinyl">
                    <div className="label">
                      <SmartImage base="images/mcr" />
                      MCR
                    </div>
                  </div>
                </div>
                <div className="pivot" />
                <div className="arm" />
              </div>
              <button className="playbtn" id="playbtn" onClick={togglePlay}>
                {playStatus}
              </button>
              <div className="song">I Don&apos;t Love You</div>
              <audio id="song" ref={songRef} src="/audio/i-dont-love-you.mp3" loop />
            </div>
          </div>
        </div>
      </div>

      {/* ===================== DOMAIN 3 ===================== */}
      <div
        className={`panel${openDomain === 'd3' ? ' open' : ''}`}
        id="d3"
        ref={(el) => {
          panelRefs.current.d3 = el;
        }}
      >
        <button className="close" aria-label="Close" onClick={closeAll}>
          ✕
        </button>
        <div className="sheet">
          <span className="sc t" />
          <div className="title">
            <h2>My Activities</h2>
            <p>my work, term by term</p>
          </div>

          <div className="box">
            <h3>❦ Prelim</h3>
            <div className="body">
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))' }}>
                <a
                  className="slot filled"
                  href="/assets/aistudio/Activity__1_IT_in_My_Life__My_Profession__and_My_Future.docx_b0361475.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 1 — IT in My Life, My Profession, and My Future',
                      url: '/assets/aistudio/Activity__1_IT_in_My_Life__My_Profession__and_My_Future.docx_b0361475.pdf',
                      downloadName: 'Activity-1-IT-in-My-Life.pdf',
                      pages: ['/assets/previews/activity-1-p1.png', '/assets/previews/activity-1-p2.png'],
                    });
                  }}
                >
                  <span>Activity 1</span>
                  <small>IT in My Life, My Profession, and My Future</small>
                </a>
                <a
                  className="slot filled"
                  href="/assets/aistudio/Activity_2-My_Digital_Life_Map__1__afc21018.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 2 — My Digital Life Map',
                      url: '/assets/aistudio/Activity_2-My_Digital_Life_Map__1__afc21018.pdf',
                      downloadName: 'Activity-2-My-Digital-Life-Map.pdf',
                      pages: ['/assets/previews/activity-2-p1.png'],
                    });
                  }}
                >
                  <span>Activity 2</span>
                  <small>My Digital Life Map</small>
                </a>
                <a
                  className="slot filled"
                  href="/assets/aistudio/Activity__3_Asynchronous_Acitivity-BSMLS__1__49b02daa.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 3 — Diagnose the Digital Lab',
                      url: '/assets/aistudio/Activity__3_Asynchronous_Acitivity-BSMLS__1__49b02daa.pdf',
                      downloadName: 'Activity-3-Diagnose-the-Digital-Lab.pdf',
                      pages: ['/assets/previews/activity-3-p1.png'],
                    });
                  }}
                >
                  <span>Activity 3</span>
                  <small>Diagnose the Digital Lab</small>
                </a>
                <a
                  className="slot filled"
                  href="/assets/aistudio/Activity__4_-_Healthcare_Digital_Ethics___Privacy_Reflection__1__e2f7aeee.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 4 — Healthcare Digital Ethics & Privacy Reflection',
                      url: '/assets/aistudio/Activity__4_-_Healthcare_Digital_Ethics___Privacy_Reflection__1__e2f7aeee.pdf',
                      downloadName: 'Activity-4-Healthcare-Digital-Ethics-Privacy-Reflection.pdf',
                      pages: [
                        '/assets/previews/activity-4-p1.png',
                        '/assets/previews/activity-4-p2.png',
                        '/assets/previews/activity-4-p3.png',
                      ],
                    });
                  }}
                >
                  <span>Activity 4</span>
                  <small>Healthcare Digital Ethics &amp; Privacy Reflection</small>
                </a>
                <a
                  className="slot filled"
                  href="/assets/aistudio/Activity__5_-_Healthcare_Digital_Ethics___Patient_Safety_ba4c7f4c.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 5 — Healthcare Cybersecurity & Patient Safety',
                      url: '/assets/aistudio/Activity__5_-_Healthcare_Digital_Ethics___Patient_Safety_ba4c7f4c.pdf',
                      downloadName: 'Activity-5-Healthcare-Cybersecurity-Patient-Safety.pdf',
                      pages: [
                        '/assets/previews/activity-5-p1.png',
                        '/assets/previews/activity-5-p2.png',
                        '/assets/previews/activity-5-p3.png',
                        '/assets/previews/activity-5-p4.png',
                      ],
                    });
                  }}
                >
                  <span>Activity 5</span>
                  <small>Healthcare Cybersecurity &amp; Patient Safety</small>
                </a>
              </div>
            </div>
          </div>
          <div className="box">
            <h3>❦ Midterm</h3>
            <div className="body">
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))' }}>
                <a
                  className="slot filled"
                  href="/assets/aistudio/LADRINGAN-Activity__6_-_The_Digital_Guardian___Patient_Privacy_in_Healthcare__1__6b9999a6.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 6 — The Digital Guardian: Patient Privacy in Healthcare',
                      url: '/assets/aistudio/LADRINGAN-Activity__6_-_The_Digital_Guardian___Patient_Privacy_in_Healthcare__1__6b9999a6.pdf',
                      downloadName: 'Activity-6-The-Digital-Guardian.pdf',
                      pages: [
                        '/assets/previews/activity-6-p1.png',
                        '/assets/previews/activity-6-p2.png',
                        '/assets/previews/activity-6-p3.png',
                      ],
                    });
                  }}
                >
                  <span>Activity 6</span>
                  <small>The Digital Guardian: Patient Privacy in Healthcare</small>
                </a>
                <a
                  className="slot filled"
                  href="/assets/aistudio/LADRINGAN_Cloud_Computing_Activity_7_and_Quiz__1__c166d38f.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 7 — Cloud Computing and Emerging Technologies',
                      url: '/assets/aistudio/LADRINGAN_Cloud_Computing_Activity_7_and_Quiz__1__c166d38f.pdf',
                      downloadName: 'Activity-7-Cloud-Computing-and-Quiz.pdf',
                      pages: [
                        '/assets/previews/activity-7-p1.png',
                        '/assets/previews/activity-7-p2.png',
                        '/assets/previews/activity-7-p3.png',
                        '/assets/previews/activity-7-p4.png',
                        '/assets/previews/activity-7-p5.png',
                      ],
                    });
                  }}
                >
                  <span>Activity 7</span>
                  <small>Cloud Computing &amp; Emerging Technologies</small>
                </a>
                <a
                  className="slot filled"
                  href="/assets/aistudio/LADRINGAN_ACTIVITY_8_Analytical_Essay_on_Artificial_Intelligence_and_Automation_in_Nursing_and_Healthcare__1__d2cb54c3.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 8 — Analytical Essay on AI & Automation in Healthcare',
                      url: '/assets/aistudio/LADRINGAN_ACTIVITY_8_Analytical_Essay_on_Artificial_Intelligence_and_Automation_in_Nursing_and_Healthcare__1__d2cb54c3.pdf',
                      downloadName: 'Activity-8-AI-and-Automation-Essay.pdf',
                      pages: [
                        '/assets/previews/activity-8-p1.png',
                        '/assets/previews/activity-8-p2.png',
                      ],
                    });
                  }}
                >
                  <span>Activity 8</span>
                  <small>AI &amp; Automation in Nursing and Healthcare</small>
                </a>
                <a
                  className="slot filled"
                  href="/assets/aistudio/Ladringan_LeahLauryn_Week12_Activity_9.docx__1__6a3bf288.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 9 — IT Applications in Healthcare, Business, and Education',
                      url: '/assets/aistudio/Ladringan_LeahLauryn_Week12_Activity_9.docx__1__6a3bf288.pdf',
                      downloadName: 'Activity-9-IT-Applications-Week12.pdf',
                      pages: [
                        '/assets/previews/activity-9-p1.png',
                        '/assets/previews/activity-9-p2.png',
                        '/assets/previews/activity-9-p3.png',
                        '/assets/previews/activity-9-p4.png',
                      ],
                    });
                  }}
                >
                  <span>Activity 9</span>
                  <small>IT Applications in Healthcare, Business, and Education</small>
                </a>
              </div>
            </div>
          </div>
          <div className="box">
            <h3>❦ Finals</h3>
            <div className="body">
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))' }}>
                <a
                  className="slot filled"
                  href="/assets/aistudio/Ladringan_MLS2A_Problem-Solving_Written_Proposal.pdf__1__ACT_10_784b5d5b.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 10 — Problem-Solving Written Proposal',
                      url: '/assets/aistudio/Ladringan_MLS2A_Problem-Solving_Written_Proposal.pdf__1__ACT_10_784b5d5b.pdf',
                      downloadName: 'Activity-10-Problem-Solving-Written-Proposal.pdf',
                      pages: [
                        '/assets/previews/activity-10-p1.png',
                        '/assets/previews/activity-10-p2.png',
                        '/assets/previews/activity-10-p3.png',
                        '/assets/previews/activity-10-p4.png',
                        '/assets/previews/activity-10-p5.png',
                      ],
                    });
                  }}
                >
                  <span>Activity 10</span>
                  <small>Problem-Solving Written Proposal</small>
                </a>
                <a
                  className="slot filled"
                  href="/assets/aistudio/Critical_Thinking___Problem_Solving_in_Digital_Healthcare._ACT_11_373c313f.pdf"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePdf({
                      title: 'Activity 11 — Critical Thinking & Problem Solving in Digital Healthcare',
                      url: '/assets/aistudio/Critical_Thinking___Problem_Solving_in_Digital_Healthcare._ACT_11_373c313f.pdf',
                      downloadName: 'Activity-11-Critical-Thinking-Digital-Healthcare.pdf',
                      pages: [
                        '/assets/previews/activity-11-p1.png',
                        '/assets/previews/activity-11-p2.png',
                        '/assets/previews/activity-11-p3.png',
                        '/assets/previews/activity-11-p4.png',
                      ],
                    });
                  }}
                >
                  <span>Activity 11</span>
                  <small>Critical Thinking &amp; Problem Solving in Digital Healthcare</small>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===================== DOMAIN 4 ===================== */}
      <div
        className={`panel${openDomain === 'd4' ? ' open' : ''}`}
        id="d4"
        ref={(el) => {
          panelRefs.current.d4 = el;
        }}
      >
        <button className="close" aria-label="Close" onClick={closeAll}>
          ✕
        </button>
        <div className="sheet">
          <span className="sc t" />
          <div className="title">
            <h2>Reflection</h2>
          </div>
          <div className="box">
            <h3>✎ Dear reader,</h3>
            <div className="body">
              <div className="write">
                <p style={{ marginBottom: '34px' }}>
                  Walking through my Medical Technology journey has been anything but easy. Between endless laboratory
                  protocols, demanding exams, and days where everything felt overwhelming, there were moments when I
                  questioned whether I could keep up. What carried me forward was never strength alone—it was the people
                  around me. My friends and classmates who stayed beside me during late-night reviews, shared laughs
                  between classes, and reminded me to breathe turned heavy days into memories I will always treasure.
                </p>
                <p style={{ marginBottom: '34px' }}>
                  Along the way, I learned that being a MedTech is not only about memorization. If you treat this course
                  as nothing more than terms, values, and checklists to memorize, it is remarkably easy to get lost in
                  the pressure and forget why you started. You have to find something to truly love about it—whether
                  that is the quiet satisfaction of working inside the lab, the curiosity of understanding how the
                  human body speaks through every specimen, or the purpose of helping patients behind the scenes.
                </p>
                <p>
                  Just as importantly, holding on to the things I love and am passionate about outside of
                  academics—playing music, drawing, and getting lost in good stories—gave me a place to rest and
                  recharge. Those passions reminded me of who I am beyond my textbooks and gave me the energy to return
                  to the lab with a clearer heart.
                </p>
              </div>
              <div
                className="grid"
                style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', marginTop: '22px' }}
              >
                <figure className="pic wide">
                  <SmartImage
                    directSrc="/assets/aistudio/dc6e5b37-95f4-4790-8aa7-fcb842c16a29_f6a30016.jpg"
                    alt="Working in the medical laboratory"
                  />
                </figure>
                <figure className="pic wide">
                  <SmartImage
                    directSrc="/assets/aistudio/9b98c499-5b2c-449f-b640-ef2977fb6c94__1__24f8c93d.jpg"
                    alt="With classmates and friends on campus"
                  />
                </figure>
                <figure className="pic wide">
                  <SmartImage
                    directSrc="/assets/aistudio/f39a373e-e753-4f9f-809e-e5529af1680b_49a44e29.jpg"
                    alt="Looking through a laboratory microscope"
                    imgStyle={{ objectPosition: 'center 42%' }}
                  />
                </figure>
                <figure className="pic wide">
                  <SmartImage
                    directSrc="/assets/aistudio/94085b05-7f42-4fee-a55a-a4221bf4076f_3ea0b22e.jpg"
                    alt="Class group photo at San Rafael"
                    imgStyle={{ objectPosition: 'center 45%' }}
                  />
                </figure>
              </div>
            </div>
          </div>
        </div>
      </div>

      {activePdf && (
        <div
          className="pdf-modal"
          role="dialog"
          aria-modal="true"
          aria-label={activePdf.title}
          onClick={() => setActivePdf(null)}
        >
          <div className="pdf-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="pdf-bar">
              <strong>{activePdf.title}</strong>
              <div className="pdf-actions">
                <a className="pdf-btn" href={activePdf.url} target="_blank" rel="noopener noreferrer">
                  Open
                </a>
                <a className="pdf-btn" href={activePdf.url} download={activePdf.downloadName}>
                  Download
                </a>
                <button className="pdf-btn" type="button" onClick={() => setActivePdf(null)}>
                  ✕ Close
                </button>
              </div>
            </div>
            <div className="pdf-pages">
              {activePdf.pages.map((pageUrl, idx) => (
                <img
                  key={pageUrl}
                  className="pdf-page"
                  src={pageUrl}
                  alt={`${activePdf.title} — Page ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
