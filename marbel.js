const video = document.getElementById('bg-video');
const countdownAudio = document.getElementById('countdown-audio');
const canvas = document.getElementById('fw');
const ctx = canvas.getContext('2d');
const homeCard = document.getElementById('view-home');
const replayBtn = document.getElementById('replay-btn');
const messageAudio = document.getElementById('message-audio');

let W, H;
let particles = [];
let animationId = null;
let userName = '';
let lastShownIndex = -1;

const colors = ['#d48e00', '#dbbd81'];

const COUNTDOWN_MARKS = [
  { time: 0.0, text: '5' },
  { time: 1.0, text: '4' },
  { time: 2.0, text: '3' },
  { time: 3.0, text: '2' },
  { time: 4.0, text: '1' }
];

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// بدء التجربة: إخفاء الكارت وتشغيل الـ Countdown الأول
function startExperience() {
  userName = document.getElementById('home-name').value.trim() || 'صديقي';
  homeCard.classList.add('hidden');
  replayBtn.classList.add('hidden');
  startSequence();
}

// إعادة العرض مباشرة (الـ Countdown ثم الألعاب النارية من غير شاشة الاسم)
function replay() {
  replayBtn.classList.add('hidden');
  startSequence();
}

function startSequence() {
  particles = [];
  ctx.clearRect(0, 0, W, H);
  video.pause();
  video.currentTime = 0;

  countdownAudio.pause();
  countdownAudio.currentTime = 0;

  messageAudio.pause();
  messageAudio.currentTime = 0;

  lastShownIndex = -1;
  countdownAudio.play();
}

// عرض الرقم المتوافق مع لحظة الصوت الحالية في ملف countdown.wav
countdownAudio.addEventListener('timeupdate', () => {
  const t = countdownAudio.currentTime;

  for (let i = COUNTDOWN_MARKS.length - 1; i >= 0; i--) {
    if (t >= COUNTDOWN_MARKS[i].time) {
      if (lastShownIndex !== i) {
        lastShownIndex = i;
        formTextWithSparks([COUNTDOWN_MARKS[i].text], {
          fontScale: 5.5,
          startYRatio: 0.30,
          direction: 'ltr'
        });
      }
      break;
    }
  }
});

// أول ما ملف countdown.wav يخلص، يختفي الرقم وتبدأ الألعاب النارية فوراً
countdownAudio.addEventListener('ended', () => {
  particles = [];
  ctx.clearRect(0, 0, W, H);
  video.currentTime = 0;
  video.play();
});

// لما الفيديو يخلص، الشرارات تتشكل في السماء فوق البرج ويشتغل صوت الرسالة
video.addEventListener('ended', () => {
  const { lines, direction, fontScale, slowMotion } = getMessageConfig(userName);
  formTextWithSparks(lines, {
    fontScale,
    startYRatio: 0.14,
    direction,
    slowMotion
  });

  messageAudio.currentTime = 0;
  messageAudio.play().catch(() => {});

  replayBtn.classList.remove('hidden');
});

// تحديد الرسالة حسب الاسم المدخل ولغته
function getMessageConfig(name) {
  if (name === 'ش*') {
    return {
      lines: [
        'كل عام وأنتم بخير!',
        'ويا رب السنة الجديدة تكون شايلة',
        'مفاجآت جميلة لينا كلنا✨'
      ],
      direction: 'rtl',
      fontScale: 17,
      slowMotion: false
    };
  }

  if (name.toUpperCase() === 'SH*') {
    return {
      lines: [
        'Happy New Year everyone!',
        'wishing that the new year brings',
        'beautiful surprises for us all✨'
      ],
      direction: 'ltr',
      fontScale: 17,
      slowMotion: false
    };
  }

  // فحص إذا كان الاسم يحتوي على حروف إنجليزية (وبدون حروف عربية)
  const isEnglish = /[a-zA-Z]/.test(name) && !/[\u0600-\u06FF]/.test(name);

  if (isEnglish) {
    return {
      lines: [
        `Happy New Year, ${name}!`,
        `Wishing you a year full of joy and success✨`
      ],
      direction: 'ltr',
      fontScale: 13,
      slowMotion: true // وقت أطول في التكوين
    };
  }

  return {
    lines: [
      `كل عام وانت بخير يا ${name}!`,
      'اتمنى لك سنة مليانة سعادة ونجاح✨'
    ],
    direction: 'rtl',
    fontScale: 12,
    slowMotion: true // وقت أطول في التكوين
  };
}

// تحويل النص لإحداثيات نقاط واضحة للكمبيوتر وللموبايل والتابلت
function formTextWithSparks(lines, options = {}) {
  const {
    fontScale = 14,
    startYRatio = 0.17,
    direction = 'rtl',
    slowMotion = false
  } = options;
  const isMobile = W < 640;
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const octx = off.getContext('2d');

  // حساب حجم خط أكبر وأوضح
  let fontSize;
  if (fontScale < 10) {
    fontSize = isMobile
      ? Math.max(95, Math.min(140, Math.floor(W / 3.2)))
      : Math.max(100, Math.min(200, Math.floor(W / fontScale)));
  } else {
    fontSize = isMobile
      ? Math.max(22, Math.min(36, Math.floor(W / 13.5)))
      : Math.max(36, Math.min(82, Math.floor(W / fontScale)));
  }

  octx.font = `800 ${fontSize}px Cairo, sans-serif`;
  octx.fillStyle = '#ffffff';
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  octx.direction = direction;

  const startY = H * (isMobile ? Math.max(0.20, startYRatio) : startYRatio);
  const lineGap = fontSize * 1.48;

  lines.forEach((line, i) => {
    octx.fillText(line, W / 2, startY + i * lineGap, W * 0.92);
  });

  const imgData = octx.getImageData(0, 0, W, H).data;
  const step = isMobile ? 2 : Math.max(2, Math.min(3, Math.floor(W / 480)));
  particles = [];

  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      const idx = (y * W + x) * 4;
      if (imgData[idx + 3] > 120) {
        particles.push({
          x: W / 2 + (Math.random() - 0.5) * 180,
          y: H * 0.55 + Math.random() * 60,
          tx: x,
          ty: y,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: isMobile ? 0.9 + Math.random() * 0.35 : 1.2 + Math.random() * 0.6,
          speed: slowMotion
            ? (isMobile ? 0.045 + Math.random() * 0.03 : 0.035 + Math.random() * 0.025)
            : (isMobile ? 0.14 + Math.random() * 0.08 : 0.11 + Math.random() * 0.06),
          twinkle: Math.random() * Math.PI * 2
        });
      }
    }
  }

  if (!animationId) animate();
}

function animate() {
  ctx.clearRect(0, 0, W, H);
  const isMobile = W < 640;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.x += (p.tx - p.x) * p.speed;
    p.y += (p.ty - p.y) * p.speed;
    p.twinkle += 0.07;

    const alpha = 0.88 + Math.sin(p.twinkle) * 0.12;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = isMobile ? 1.5 : 4;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  animationId = requestAnimationFrame(animate);
}
