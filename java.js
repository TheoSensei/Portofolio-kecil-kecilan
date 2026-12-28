// animasi nav dan interaksi halaman
document.addEventListener('DOMContentLoaded', () => {
  const navLinks = document.querySelectorAll('nav a');
  const statusText = document.getElementById('statusText');
  const currentYear = document.getElementById('currentYear');
  const pesanInput = document.getElementById('pesan');
  const charCount = document.getElementById('charCount');
  const contactForm = document.getElementById('contactForm');
  const formMessage = document.getElementById('formMessage');
  const backToTopButton = document.getElementById('backtotop');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const settingsToggle = document.getElementById('settingsToggle');
  const settingsPanel = document.getElementById('settingsPanel');
  const darkModeToggle = document.getElementById('darkModeToggle');
  const themeStatusText = document.getElementById('themeStatusText');
  const motionScaleInputs = document.querySelectorAll('input[name="motionScale"]');

  const applyMotionScale = (scale) => {
    const safeScale = ['high', 'medium', 'low'].includes(scale) ? scale : 'high';
    document.documentElement.dataset.motion = safeScale;
    motionScaleInputs.forEach((input) => {
      input.checked = input.value === safeScale;
    });
  };

  const getMotionDuration = (duration) => {
    const scale = document.documentElement.dataset.motion;
    return Math.round(duration * (scale === 'medium' ? 0.75 : scale === 'low' ? 0.5 : 1));
  };

  let savedMotion = null;
  try {
    savedMotion = localStorage.getItem('portfolio-motion');
  } catch (_) {}

  applyMotionScale(savedMotion || 'high');

  motionScaleInputs.forEach((input) => {
    input.addEventListener('change', () => {
      if (!input.checked) return;
      applyMotionScale(input.value);
      try {
        localStorage.setItem('portfolio-motion', input.value);
      } catch (_) {}
    });
  });

  const applyTheme = (isDark) => {
    const theme = isDark ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.body.dataset.theme = theme;
    if (darkModeToggle) {
      darkModeToggle.checked = isDark;
      darkModeToggle.setAttribute('aria-checked', String(isDark));
    }
    if (themeStatusText) {
      themeStatusText.textContent = isDark ? 'Tema gelap aktif' : 'Tema terang aktif';
    }
  };

  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem('portfolio-theme');
  } catch (_) {}

  applyTheme(savedTheme ? savedTheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches);

  if (settingsToggle && settingsPanel) {
    settingsToggle.addEventListener('click', () => {
      const isOpen = settingsToggle.getAttribute('aria-expanded') === 'true';

      settingsToggle.classList.remove('is-pressing', 'is-pressed');
      void settingsToggle.offsetWidth;
      settingsToggle.classList.add('is-pressing', 'is-pressed');

      settingsToggle.setAttribute('aria-expanded', String(!isOpen));
      settingsPanel.hidden = isOpen;

      window.setTimeout(() => {
        settingsToggle.classList.remove('is-pressing', 'is-pressed');
      }, getMotionDuration(320));
    });

    document.addEventListener('click', (event) => {
      if (settingsPanel.hidden || settingsPanel.contains(event.target) || settingsToggle.contains(event.target)) return;
      settingsToggle.setAttribute('aria-expanded', 'false');
      settingsPanel.hidden = true;
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || settingsPanel.hidden) return;
      settingsToggle.setAttribute('aria-expanded', 'false');
      settingsPanel.hidden = true;
      settingsToggle.focus();
    });
  }

  if (darkModeToggle) {
    darkModeToggle.addEventListener('change', () => {
      applyTheme(darkModeToggle.checked);
      try {
        localStorage.setItem('portfolio-theme', darkModeToggle.checked ? 'dark' : 'light');
      } catch (_) {}
    });
  }

  const typewriter = document.querySelector('.hero .span-size');
  if (typewriter) {
    const text = typewriter.getAttribute('aria-label') || 'Tio Adrian';

    if (prefersReducedMotion.matches) {
      typewriter.textContent = text;
    } else {
      let characterCount = 0;
      let deleting = false;

      const animateTypewriter = () => {
        characterCount += deleting ? -1 : 1;
        typewriter.textContent = text.slice(0, characterCount);

        let delay = deleting ? 75 : 125;
        if (!deleting && characterCount === text.length) {
          deleting = true;
          delay = 1400;
        } else if (deleting && characterCount === 0) {
          deleting = false;
          delay = 450;
        }

        window.setTimeout(animateTypewriter, getMotionDuration(delay));
      };

      typewriter.textContent = '';
      animateTypewriter();
    }
  }

  if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
  }

  if (backToTopButton) {
    backToTopButton.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion.matches ? 'instant' : 'smooth' });
      backToTopButton.blur();
    });

    const scrollProgress = document.getElementById('scrollProgress');
    const progressIndicator = backToTopButton.querySelector('.backtotop-indicator');
    let scrollUpdateScheduled = false;

    const updateBackToTop = () => {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollableHeight > 0
        ? Math.min(1, Math.max(0, window.scrollY / scrollableHeight))
        : 0;
      const percentage = Math.round(progress * 100);
      const isVisible = window.scrollY > 240;

      backToTopButton.classList.toggle('is-visible', isVisible);
      backToTopButton.setAttribute('aria-hidden', String(!isVisible));
      backToTopButton.tabIndex = isVisible ? 0 : -1;

      if (scrollProgress) {
        scrollProgress.textContent = `${percentage}%`;
      }

      if (progressIndicator) {
        progressIndicator.style.strokeDashoffset = String(100 - percentage);
      }

      scrollUpdateScheduled = false;
    };

    window.addEventListener('scroll', () => {
      if (scrollUpdateScheduled) return;
      scrollUpdateScheduled = true;
      window.requestAnimationFrame(updateBackToTop);
    }, { passive: true });

    window.addEventListener('resize', updateBackToTop);
    updateBackToTop();
  }

  const ketupatBurstLayer = document.createElement('div');
  ketupatBurstLayer.className = 'ketupat-burst-layer';
  document.body.appendChild(ketupatBurstLayer);

  function legoKetupatBurst(link) {
    if (link.dataset.shattered === 'true') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    link.dataset.shattered = 'true';

    const rect = link.getBoundingClientRect();
    link.classList.remove('is-reforming');
    link.classList.add('is-broken');

    const fragmentCount = document.documentElement.dataset.motion === 'low'
      ? 4
      : document.documentElement.dataset.motion === 'medium'
        ? 6
        : 8;
    const ketupatColors = ['#e7bd53', '#0e6a43', '#d93633', '#fff3cc'];
    const fragments = [];
    let completedFragments = 0;
    let burstFinished = false;
    let fallbackTimer;

    const finishBurst = () => {
      if (burstFinished || completedFragments !== fragmentCount) return;
      burstFinished = true;
      window.clearTimeout(fallbackTimer);
      fragments.forEach((fragment) => fragment.remove());
      link.classList.remove('is-broken');
      link.classList.add('is-reforming');
      link.dataset.shattered = 'false';

      let reformTimer;
      const finishReforming = (event) => {
        if (event && event.animationName !== 'reform') return;
        window.clearTimeout(reformTimer);
        link.classList.remove('is-reforming');
        link.removeEventListener('animationend', finishReforming);
      };
      link.addEventListener('animationend', finishReforming);
      reformTimer = window.setTimeout(finishReforming, getMotionDuration(450));
    };

    for (let i = 0; i < fragmentCount; i++) {
      const angle = (Math.PI * 2 * i) / fragmentCount + (Math.random() - 0.5) * 0.35;
      const distance = 55 + Math.random() * Math.min(115, rect.width * 0.22);
      const fragment = document.createElement('span');
      fragment.className = 'ketupat-fragment';
      fragment.style.left = `${rect.left + rect.width / 2 - 7}px`;
      fragment.style.top = `${rect.top + rect.height / 2 - 7}px`;
      fragment.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      fragment.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
      fragment.style.setProperty('--spin', `${180 + Math.random() * 360}deg`);
      fragment.style.setProperty('--fragment-color', ketupatColors[i % ketupatColors.length]);
      fragment.addEventListener('animationend', () => {
        completedFragments += 1;
        finishBurst();
      }, { once: true });
      ketupatBurstLayer.appendChild(fragment);
      fragments.push(fragment);
    }

    fallbackTimer = window.setTimeout(() => {
      completedFragments = fragmentCount;
      finishBurst();
    }, getMotionDuration(900));
  }

  const profileImage = document.querySelector('.profile-image');
  if (profileImage) {
    profileImage.addEventListener('click', () => legoKetupatBurst(profileImage));
    profileImage.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      legoKetupatBurst(profileImage);
    });
  }

  const ramadanScene = document.querySelector('.ramadan-scene');
  if (ramadanScene) {
    ramadanScene.addEventListener('click', (event) => {
      const item = event.target.closest('.ramadan-item');
      if (!item || !ramadanScene.contains(item) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      if (item.classList.contains('ramadan-ketupat')) {
        legoKetupatBurst(item);
      } else {
        item.classList.remove('is-celebrating');
        void item.offsetWidth;
        item.classList.add('is-celebrating');
      }
    });

    const clearCelebration = (event) => {
      if (event.target.classList.contains('is-celebrating')) {
        event.target.classList.remove('is-celebrating');
      }
    };
    ramadanScene.addEventListener('animationend', clearCelebration);
    ramadanScene.addEventListener('animationcancel', clearCelebration);
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.forEach((item) => item.classList.remove('is-active', 'is-pressing'));
      link.classList.add('is-active', 'is-pressing');

      window.setTimeout(() => {
        link.classList.remove('is-pressing');
      }, getMotionDuration(280));

      if (statusText) {
        statusText.textContent = 'Aktif: ' + link.textContent.trim();
      }

      legoKetupatBurst(link);
    });

    link.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      link.classList.remove('is-pressing');
      void link.offsetWidth;
      link.classList.add('is-pressing');
    });
  });

  const skills = document.querySelector('.skills');
  if (skills) {
    skills.addEventListener('click', (event) => {
      const skill = event.target.closest('.skill-chip');
      if (!skill || !skills.contains(skill) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      skill.classList.remove('is-building');
      void skill.offsetWidth;
      skill.classList.add('is-building');
    });

    const clearSkillAnimation = (event) => {
      if (event.target.classList.contains('is-building')) {
        event.target.classList.remove('is-building');
      }
    };
    skills.addEventListener('animationend', clearSkillAnimation);
    skills.addEventListener('animationcancel', clearSkillAnimation);
  }

  if (pesanInput && charCount) {
    pesanInput.addEventListener('input', () => {
      charCount.textContent = `${pesanInput.value.length}/300 karakter`;
    });
  }

  if (contactForm) {
    const formFields = contactForm.querySelectorAll('input, textarea');

    const validateField = (field) => {
      if (!field.value.trim()) {
        field.classList.remove('is-valid', 'is-invalid');
        return;
      }
      field.classList.toggle('is-valid', field.checkValidity());
      field.classList.toggle('is-invalid', !field.checkValidity());
    };

    formFields.forEach((field) => {
      field.addEventListener('blur', () => validateField(field));
      field.addEventListener('input', () => validateField(field));
    });

    const sendButton = contactForm.querySelector('.btn-kirim');
    const sendLabel = sendButton?.querySelector('span:first-child');
    const sendIcon = sendButton?.querySelector('.send-icon');
    const originalLabel = sendLabel?.textContent || 'Kirim Pesan';

    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (sendButton?.disabled) return;

      contactForm.classList.add('contact-form-loading');
      if (sendButton) {
        sendButton.disabled = true;
        sendButton.setAttribute('aria-busy', 'true');
        sendButton.classList.remove('is-sent');
        sendButton.classList.add('is-sending');
      }
      if (sendLabel) sendLabel.textContent = 'Mengirim...';
      if (sendIcon) sendIcon.textContent = '';
      if (formMessage) formMessage.classList.remove('is-updated');

      try {
        const response = await fetch(contactForm.action, {
          method: 'POST',
          body: new URLSearchParams(new FormData(contactForm)),
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(15000)
        });
        if (!response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Server kontak tidak memberikan respons yang valid.');
        }
        const result = await response.json();

        if (!response.ok || result.status !== 'sukses') {
          throw new Error(result.message || 'Pesan gagal disimpan.');
        }

        if (sendButton) sendButton.classList.add('is-sent');
        if (sendLabel) sendLabel.textContent = result.notification === 'gagal' ? 'Tersimpan' : 'Terkirim!';
        if (sendIcon) sendIcon.textContent = '✓';
        if (formMessage) {
          formMessage.textContent = result.message;
          formMessage.classList.add('is-updated');
        }
        contactForm.reset();
        if (charCount) charCount.textContent = '0/300 karakter';

        window.setTimeout(() => {
          if (sendButton) sendButton.classList.remove('is-sent');
          if (sendLabel) sendLabel.textContent = originalLabel;
          if (sendIcon) sendIcon.textContent = '➤';
        }, getMotionDuration(1800));
      } catch (error) {
        if (formMessage) {
          formMessage.textContent = error instanceof Error && error.name === 'TimeoutError'
            ? 'Server terlalu lama merespons. Periksa koneksi MongoDB Atlas dan log API di Vercel.'
            : error instanceof TypeError
              ? 'Tidak dapat menghubungi server. Silakan coba lagi.'
              : error instanceof Error
                ? error.message
                : 'Pesan gagal dikirim. Silakan coba lagi.';
        }
        if (sendLabel) sendLabel.textContent = originalLabel;
        if (sendIcon) sendIcon.textContent = '➤';
      } finally {
        contactForm.classList.remove('contact-form-loading');
        if (sendButton) {
          sendButton.classList.remove('is-sending');
          sendButton.removeAttribute('aria-busy');
          sendButton.disabled = false;
        }
      }
    });
  }
});

(function () {
      try {
        var saved = localStorage.getItem('portfolio-theme');
        var theme = saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        document.documentElement.dataset.theme = theme;
        document.documentElement.style.colorScheme = theme;
      } catch (_) {}
    })();

    (function () {
      try {
        var theme = localStorage.getItem('portfolio-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        var motion = localStorage.getItem('portfolio-motion') || 'high';
        document.documentElement.dataset.theme = theme;
        document.documentElement.dataset.motion = motion;
        document.documentElement.style.colorScheme = theme;
      } catch (_) {}
    })();