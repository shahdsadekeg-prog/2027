const video = document.getElementById('bg-video');
const countdownAudio = document.getElementById('countdown-audio');
const canvas = document.getElementById('fw');
const ctx = canvas.getContext('2d');
const homeCard = document.getElementById('view-home');
const waitCard = document.getElementById('view-wait');
const showMsgCard = document.getElementById('view-show-msg');
const waitTitle = document.getElementById('wait-title');
const waitText = document.getElementById('wait-text');
const waitTimer = document.getElementById('wait-timer');
const replayBtn = document.getElementById('replay-btn');
const messageAudio = document.getElementById('message-audio');
const cheerAudio = document.getElementById('cheer-audio');

// حساب السنة المستهدفة تلقائياً كل سنة
const nowDate = new Date();
const currentYear = nowDate.getFullYear();

// لو إحنا يوم 1 يناير، بنعرض احتفال السنة الحالية (مثلاً 2027)
// لو إحنا من بعد يوم 1 يناير لحد 31 ديسمبر، بنعد لبداية السنة الجاية (مثلاً 2028)
const isJanFirst = nowDate.getMonth() === 0 && nowDate.getDate() === 1;
const TARGET_YEAR = isJanFirst ? currentYear : currentYear + 1;

// ميعاد بدء الـ Countdown: 31 ديسمبر الساعة 11:59:55 مساءً قبل السنة المستهدفة
let TARGET_TIME = new Date(TARGET_YEAR - 1, 11, 31, 23, 59, 55).getTime();


// مفتاح الحفظ مرتبط بالسنة عشان يتجدد تلقائياً كل سنة جديدة
const STORAGE_KEY = `newyear_${TARGET_YEAR}_username`;

// تحديث عنوان المتصفح وعنوان شاشة البداية تلقائياً بالسنة المستهدفة
document.title = `Happy new year ✨ ${TARGET_YEAR} ✨`;
const homeTitle = document.getElementById('home-title');
if (homeTitle) {
  homeTitle.textContent = `Welcome to ${TARGET_YEAR} ✨`;
}


let W, H;
let particles = [];
let animationId = null;
let userName = '';
let lastShownIndex = -1;
let waitInterval = null;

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

// فحص حالة المستخدم والوقت أول ما الصفحة تفتح
window.addEventListener('DOMContentLoaded', () => {
  const savedName = localStorage.getItem(STORAGE_KEY);
  const now = Date.now();

  if (savedName) {
    // المستخدم سجّل اسمه قبل كده -> مش هنطلب منه يدخله تاني
    userName = savedName;
    homeCard.classList.add('hidden');

    if (now < TARGET_TIME) {
      showWaitScreen(userName);
    } else {
      // الوقت عدّى -> نظهر زرار Show Message في نص الشاشة لتشغيل الصوت مع الرسالة
      showMsgCard.classList.remove('hidden');
    }
  } else {
    // المستخدم لسه ما سجّلش اسمه
    if (now >= TARGET_TIME) {
      // فتح بعد الـ countdown أو بعد الساعة 12 -> اسم "my friend" + زرار Show Message
      userName = 'my friend';
      homeCard.classList.add('hidden');
      showMsgCard.classList.remove('hidden');
    } else {
      // لسه بدري وما سجّلش -> نظهر شاشة إدخال الاسم
      homeCard.classList.remove('hidden');
    }
  }
});

// كشف اللغة من الاسم المدخل
function isEnglishName(name) {
  if (name.toUpperCase() === 'SH*') return true;
  if (name === 'ش*') return false;
  return /[a-zA-Z]/.test(name) && !/[\u0600-\u06FF]/.test(name);
}

// بدء التجربة عند ضغط زر "ابدأ العرض"
function startExperience() {
  const inputName = document.getElementById('home-name').value.trim();
  userName = inputName || 'my friend';

  // حفظ الاسم عشان لو خرج ورجع تاني ما يدخلوش من جديد
  localStorage.setItem(STORAGE_KEY, userName);

  homeCard.classList.add('hidden');
  showMsgCard.classList.add('hidden');
  replayBtn.classList.add('hidden');

  if (Date.now() < TARGET_TIME) {
    showWaitScreen(userName);
  } else {
    startSequence();
  }
}

// عند الضغط على زرار Show Message (بيسمح للمتصفح بتشغيل الأصوات عادي)
function triggerMessageWithSound() {
  showMsgCard.classList.add('hidden');
  showMessageDirectly(userName, true);
}

// عرض شاشة الانتظار بالوقت المتبقي قبل 11:59:55
function showWaitScreen(name) {
  const isEng = isEnglishName(name);

  waitCard.dir = isEng ? 'ltr' : 'rtl';
  if (isEng) {
    waitTitle.textContent = `Almost time! ✨`;
    waitText.textContent = `Your surprise will appear right after the countdown ends!`;
  } else {
    waitTitle.textContent = `فاضل شوية صغيرة! ✨`;
    waitText.textContent = `المفاجأة هتظهرلك أول ما الـ Countdown يخلص!`;
  }

  waitCard.classList.remove('hidden');

  updateWaitTimer();
  clearInterval(waitInterval);
  waitInterval = setInterval(updateWaitTimer, 1000);
}

function updateWaitTimer() {
  const remaining = TARGET_TIME - Date.now();

  if (remaining <= 0) {
    clearInterval(waitInterval);
    waitInterval = null;
    waitCard.classList.add('hidden');
    startSequence();
    return;
  }

  const totalSeconds = Math.ceil(remaining / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n) => String(n).padStart(2, '0');
  waitTimer.textContent = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

// عرض الرسالة مباشرة (مع إمكانية تشغيل الصوتيات)
function showMessageDirectly(name, playSound = false) {
  const { lines, direction, fontScale } = getMessageConfig(name);
  formTextWithSparks(lines, {
    fontScale,
    startYRatio: 0.14,
    direction
  });

  if (playSound) {
    cheerAudio.pause();
    cheerAudio.currentTime = 0;

    messageAudio.pause();
    messageAudio.currentTime = 0;
    messageAudio.play().catch(() => {});
  }

  replayBtn.classList.remove('hidden');
}

// إعادة العرض مباشرة (الـ Countdown ثم الألعاب النارية من غير شاشة الاسم)
function replay() {
  replayBtn.classList.add('hidden');
  waitCard.classList.add('hidden');
  showMsgCard.classList.add('hidden');
  clearInterval(waitInterval);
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

  cheerAudio.pause();
  cheerAudio.currentTime = 0;

  lastShownIndex = -1;
  countdownAudio.play().catch(() => {});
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
  video.play().catch(() => {});
});

// لما الفيديو يخلص، الشرارات تتشكل في السماء فوق البرج ويشتغل صوت الـ drums
video.addEventListener('ended', () => {
  showMessageDirectly(userName, true);
});

// أول ما صوت الـ drums يخلص، يشتغل صوت التهنئة الجديد فوراً
messageAudio.addEventListener('ended', () => {
  cheerAudio.currentTime = 0;
  cheerAudio.play().catch(() => {});
});

// تحديد الرسالة حسب الاسم المدخل ولغته
function getMessageConfig(name) {
  if (name === 'ش*') {
    return {
      lines: [
        'كل عام وأنتم بخير!',
        'ويا رب السنة الجديدة تكون شايلة',
        'مفاجآت جميلة لينا كلنا'
      ],
      direction: 'rtl',
      fontScale: 17
    };
  }

  if (name.toUpperCase() === 'SH*') {
    return {
      lines: [
        'Happy New Year everyone!',
        'wishing that the new year brings',
        'beautiful surprises for us all'
      ],
      direction: 'ltr',
      fontScale: 17
    };
  }

  if (isEnglishName(name)) {
    return {
      lines: [
        `Happy New Year, ${name}!`,
        `Wishing you a year full of joy and success!`
      ],
      direction: 'ltr',
      fontScale: 13
    };
  }

  return {
    lines: [
      `كل عام وانت بخير يا ${name}!`,
      'اتمنى لك سنة مليانة سعادة ونجاح!'
    ],
    direction: 'rtl',
    fontScale: 12
  };
}

// تحويل النص لإحداثيات نقاط واضحة للكمبيوتر وللموبايل والتابلت
function formTextWithSparks(lines, options = {}) {
  const {
    fontScale = 14,
    startYRatio = 0.17,
    direction = 'rtl'
  } = options;
  const isMobile = W < 640;
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const octx = off.getContext('2d');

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
          speed: isMobile
            ? 0.14 + Math.random() * 0.08
            : 0.11 + Math.random() * 0.06,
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
