// ==========================================
// RSVP → GOOGLE SHEETS
// Apps Script-ის Web app URL აქ ჩასვით (იხ. RSVP-SETUP.md)
// ==========================================

const RSVP_URL = 'https://script.google.com/macros/s/AKfycbwPVhjyPCB5lvhcuMymaJGI9IvvQomMC86qDoR8sc4w3U4Rb4fbQhgsv-2FYL3BtI5kxg/exec';


// ==========================================
// ELEMENTS
// ==========================================

const intro = document.getElementById('envelopeIntro');
const seal = document.getElementById('openSeal');

const music = document.getElementById('bgMusic');
const musicCtl = document.getElementById('musicControl');
const musicBtn = document.getElementById('musicBtn');


// ==========================================
// MUSIC
// ==========================================

function setMusicState(isPlaying) {
  musicCtl.classList.toggle('playing', isPlaying);
  musicBtn.textContent = isPlaying ? 'Ⅱ' : '♪';
  musicBtn.setAttribute('aria-label', isPlaying ? 'მუსიკის გამორთვა' : 'მუსიკის ჩართვა');
}

async function playMusic() {
  try {
    await music.play();
    setMusicState(true);
  } catch (error) {
    console.log('Music could not start:', error);
    setMusicState(false);
  }
}

musicBtn.addEventListener('click', (event) => {
  event.preventDefault();
  event.stopPropagation();

  if (music.paused) {
    playMusic();
  } else {
    music.pause();
  }
});

music.addEventListener('pause', () => setMusicState(false));
music.addEventListener('play', () => setMusicState(true));


// ==========================================
// OPEN ENVELOPE
// ==========================================

seal.addEventListener('click', () => {
  if (intro.classList.contains('opening')) return;

  intro.classList.add('opening');
  document.body.classList.remove('locked');
  document.getElementById('invite').scrollIntoView({ behavior: 'auto' });

  music.currentTime = 0;
  playMusic();

  setTimeout(() => intro.remove(), 1400);
}, { once: true });


// ==========================================
// PAGE REVEAL + NAVIGATION DOTS
// ==========================================

const pages = [...document.querySelectorAll('.page')];
const dots = [...document.querySelectorAll('.pager a')];

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;

    entry.target.classList.add('in-view');

    const index = pages.indexOf(entry.target);
    dots.forEach((dot, dotIndex) => {
      dot.classList.toggle('active', index === dotIndex);
    });
  });
}, { threshold: 0.55 });

pages.forEach((page) => observer.observe(page));


// ==========================================
// RSVP FORM
// ==========================================

const rsvpForm = document.getElementById('rsvpForm');
const statusEl = document.getElementById('formStatus');

rsvpForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const button = rsvpForm.querySelector('.submit');
  const nameInput = document.getElementById('name');
  const name = nameInput.value.trim();
  const attendance = rsvpForm.querySelector('input[name="attendance"]:checked');

  statusEl.textContent = '';

  if (!name) {
    statusEl.textContent = 'გთხოვთ, მიუთითოთ სახელი და გვარი.';
    nameInput.focus();
    return;
  }

  if (!attendance) {
    statusEl.textContent = 'გთხოვთ, მონიშნოთ დასწრება.';
    return;
  }

  if (RSVP_URL.startsWith('PASTE_')) {
    statusEl.textContent = 'RSVP ჯერ არ არის დაკავშირებული Google Sheet-თან.';
    return;
  }

  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = 'იგზავნება...';

  try {
    // text/plain keeps this a "simple" request, so Apps Script accepts it without CORS preflight
    await fetch(RSVP_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        name,
        attendance: attendance.value
      })
    });

    button.classList.add('done');
    button.textContent = 'მადლობა ♡';
    statusEl.textContent = attendance.value === 'yes'
      ? 'გელოდებით 19 დეკემბერს!'
      : 'მადლობა, რომ შეგვატყობინეთ.';

    nameInput.value = '';
    attendance.checked = false;
  } catch (error) {
    console.error('RSVP ERROR:', error);
    button.disabled = false;
    button.textContent = originalText;
    statusEl.textContent = 'დაფიქსირდა შეცდომა. გთხოვთ, სცადოთ თავიდან.';
  }
});
