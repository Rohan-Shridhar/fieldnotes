(() => {
  'use strict';

  const STORAGE_KEY = 'fieldnotes-ai-fundamentals-v1';
  const PASS_MARK = 4;
  const LESSONS = ['lesson-1', 'lesson-2', 'lesson-3'];

  const QUIZ = [
    {
      question: 'Which statement best describes artificial intelligence?',
      options: [
        'A single machine that thinks exactly like a person',
        'A field focused on systems performing tasks associated with human intelligence',
        'Any software that runs automatically',
        'A database containing large amounts of information'
      ],
      answer: 1,
      explanation: 'AI is a broad field covering systems that perform tasks such as recognising patterns, understanding speech or generating content.'
    },
    {
      question: 'What is the main idea behind machine learning?',
      options: [
        'Writing a separate rule for every possible situation',
        'Making computers faster by adding more memory',
        'Learning patterns from examples to make predictions or decisions',
        'Removing the need to test software'
      ],
      answer: 2,
      explanation: 'Machine-learning models learn patterns from examples and use them when processing new inputs.'
    },
    {
      question: 'In supervised learning, training data usually contains…',
      options: [
        'Examples paired with their correct labels or answers',
        'Only unlabelled images',
        'Rewards but no examples',
        'No data at all'
      ],
      answer: 0,
      explanation: 'Supervised learning uses labelled examples, such as emails marked as spam or not spam.'
    },
    {
      question: 'Which is a sensible way to use an AI-generated answer?',
      options: [
        'Treat it as correct if it sounds confident',
        'Share private information so it has more context',
        'Use it without checking in important situations',
        'Check important claims against reliable sources'
      ],
      answer: 3,
      explanation: 'AI outputs can be inaccurate. Important claims should be checked using reliable, independent sources.'
    },
    {
      question: 'Which statement about responsible AI use is most accurate?',
      options: [
        'AI systems are always neutral',
        'Human oversight and attention to bias and privacy are important',
        'Training data never affects a model',
        'AI should make every high-impact decision alone'
      ],
      answer: 1,
      explanation: 'Responsible use includes checking for bias, protecting private information and keeping accountable people involved.'
    }
  ];

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  const views = $$('.view');
  const navButtons = $$('.nav-item[data-view]');
  const state = loadState();

  let quizSubmitted = Boolean(state.passed);

  function defaultState() {
    return {
      learner: null,
      completed: [],
      score: null,
      passed: false,
      certificateKey: null,
      completedAt: null
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

      if (!saved || typeof saved !== 'object') {
        return defaultState();
      }

      return {
        ...defaultState(),
        ...saved,
        completed: Array.isArray(saved.completed)
          ? saved.completed.filter(id => LESSONS.includes(id))
          : []
      };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      setMessage(
        $('#details-message'),
        'Your browser could not save progress. You can still continue, but avoid refreshing this page.',
        'error'
      );
    }
  }

  function setMessage(element, message, type = '') {
    if (!element) return;

    element.textContent = message;
    element.classList.toggle('is-error', type === 'error');
    element.classList.toggle('is-success', type === 'success');
  }

  function canOpen(view) {
    if (view === 'details') return true;

    if (!state.learner) return false;

    if (LESSONS.includes(view)) return true;

    if (view === 'assessment') {
      return LESSONS.every(id => state.completed.includes(id));
    }

    if (view === 'certificate') return state.passed;

    return false;
  }

  function showView(view) {
    if (!canOpen(view)) {
      if (!state.learner) {
        showView('details');
      } else if (!LESSONS.every(id => state.completed.includes(id))) {
        showView(
          LESSONS.find(id => !state.completed.includes(id)) || 'lesson-1'
        );
      } else {
        showView('assessment');
      }

      return;
    }

    views.forEach(section => {
      section.classList.toggle(
        'is-visible',
        section.id === `view-${view}`
      );
    });

    navButtons.forEach(button => {
      const active = button.dataset.view === view;

      button.classList.toggle('is-active', active);

      if (active) {
        button.setAttribute('aria-current', 'page');
      } else {
        button.removeAttribute('aria-current');
      }
    });

    updateProgress();

    if (view === 'certificate') renderCertificate();
    if (view === 'assessment') renderQuiz();

    $('#reading-status').textContent = state.passed
      ? 'COURSE COMPLETED'
      : state.learner
        ? 'IN PROGRESS'
        : 'NOT STARTED';

    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth'
    });
  }

  function updateProgress() {
    const done = state.completed.length + (state.passed ? 1 : 0);
    const percent = Math.round((done / 4) * 100);

    $('#progress-percent').textContent = `${percent}%`;
    $('#progress-fill').style.width = `${percent}%`;

    $('#progress-track').setAttribute(
      'aria-valuenow',
      String(percent)
    );

    navButtons.forEach(button => {
      const view = button.dataset.view;
      const enabled = canOpen(view);

      button.disabled = !enabled;

      button.classList.toggle(
        'is-complete',
        state.completed.includes(view) ||
        (view === 'assessment' && state.passed)
      );

      const marker = $('.nav-state', button);

      if (marker) {
        marker.textContent =
          state.completed.includes(view) ||
          (view === 'assessment' && state.passed)
            ? '✓'
            : button.classList.contains('is-active')
              ? '●'
              : '';
      }
    });

    $('#avatar-initials').textContent = state.learner
      ? initials(state.learner.name)
      : '—';
  }

  function initials(name) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('');
  }

  function validateDetails(name, email) {
    let valid = true;

    const nameInput = $('#learner-name');
    const emailInput = $('#learner-email');

    const nameError = $('#name-error');
    const emailError = $('#email-error');

    nameError.textContent = '';
    emailError.textContent = '';

    nameInput.removeAttribute('aria-invalid');
    emailInput.removeAttribute('aria-invalid');

    if (name.length < 2 || !/[A-Za-zÀ-ÿ]/.test(name)) {
      nameError.textContent = 'Enter a name with at least two letters.';
      nameInput.setAttribute('aria-invalid', 'true');
      valid = false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      emailError.textContent = 'Enter a valid email address.';
      emailInput.setAttribute('aria-invalid', 'true');
      valid = false;
    }

    return valid;
  }

  $('#details-form').addEventListener('submit', event => {
    event.preventDefault();

    const name = $('#learner-name')
      .value
      .trim()
      .replace(/\s+/g, ' ');

    const email = $('#learner-email')
      .value
      .trim()
      .toLowerCase();

    if (!validateDetails(name, email)) return;

    state.learner = { name, email };

    saveState();
    updateProgress();

    setMessage(
      $('#details-message'),
      'Your details are saved on this device. Let’s begin.',
      'success'
    );

    showView('lesson-1');
  });

  navButtons.forEach(button => {
    button.addEventListener('click', () => {
      showView(button.dataset.view);
    });
  });

  $$('[data-complete]').forEach(button => {
    button.addEventListener('click', () => {
      const lesson = button.dataset.complete;

      if (!state.completed.includes(lesson)) {
        state.completed.push(lesson);
      }

      saveState();
      updateProgress();

      const next =
        lesson === 'lesson-1'
          ? 'lesson-2'
          : lesson === 'lesson-2'
            ? 'lesson-3'
            : 'assessment';

      showView(next);
    });
  });

  $$('[data-go]').forEach(button => {
    button.addEventListener('click', () => {
      showView(button.dataset.go);
    });
  });

  $('#reset-progress').addEventListener('click', () => {
    const confirmed = window.confirm(
      'Reset all progress on this device? Your lessons, assessment result and completion key will be cleared.'
    );

    if (!confirmed) return;

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage is unavailable; in-memory state is still reset.
    }

    Object.assign(state, defaultState());
    quizSubmitted = false;

    $('#learner-name').value = '';
    $('#learner-email').value = '';

    $('#name-error').textContent = '';
    $('#email-error').textContent = '';

    $('#learner-name').removeAttribute('aria-invalid');
    $('#learner-email').removeAttribute('aria-invalid');

    setMessage($('#details-message'), '');
    setMessage($('#certificate-message'), '');

    $('#quiz-questions').innerHTML = '';
    $('#quiz-result').hidden = true;

    $('#quiz-form')
      .querySelectorAll('input,button[type="submit"]')
      .forEach(element => {
        element.disabled = false;
      });

    setMessage(
      $('#quiz-message'),
      'Select an answer for every question before submitting.'
    );

    $('#certificate-locked').hidden = false;
    $('#certificate-ready').hidden = true;

    $('#preview-name').textContent = 'Learner Name';
    $('#preview-date').textContent = '—';
    $('#preview-score').textContent = '—';
    $('#preview-key').textContent = '—';

    updateProgress();
    showView('details');
  });

  function renderQuiz() {
    if (quizSubmitted) {
      showQuizResult();
      return;
    }

    const container = $('#quiz-questions');

    if (container.children.length) return;

    container.innerHTML = QUIZ.map((item, index) => `
      <fieldset class="question">
        <legend class="question-heading">
          <span class="question-number">0${index + 1}</span>
          <h2>${escapeHTML(item.question)}</h2>
        </legend>

        <div class="options">
          ${item.options.map((option, optionIndex) => `
            <label class="option">
              <input
                type="radio"
                name="question-${index}"
                value="${optionIndex}"
              >
              <span>${escapeHTML(option)}</span>
            </label>
          `).join('')}
        </div>
      </fieldset>
    `).join('');
  }

  function escapeHTML(value) {
    return String(value).replace(
      /[&<>"']/g,
      character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[character]
    );
  }

  $('#quiz-form').addEventListener('submit', event => {
    event.preventDefault();

    if (quizSubmitted) return;

    const answers = QUIZ.map((_, index) => {
      const selected = $(
        `input[name="question-${index}"]:checked`
      );

      return selected ? Number(selected.value) : null;
    });

    const unanswered = answers.filter(
      answer => answer === null
    ).length;

    if (unanswered) {
      setMessage(
        $('#quiz-message'),
        `You still have ${unanswered} unanswered ${
          unanswered === 1 ? 'question' : 'questions'
        }.`,
        'error'
      );

      const firstMissing = answers.findIndex(
        answer => answer === null
      );

      const firstInput = $(
        `input[name="question-${firstMissing}"]`
      );

      if (firstInput) firstInput.focus();

      return;
    }

    state.score = answers.reduce(
      (score, answer, index) =>
        score + (answer === QUIZ[index].answer ? 1 : 0),
      0
    );

    state.passed = state.score >= PASS_MARK;
    quizSubmitted = true;

    if (state.passed) {
      state.completedAt = state.completedAt || new Date().toISOString();
    } else {
      state.completedAt = null;
      state.certificateKey = null;
    }

    saveState();
    updateProgress();
    showQuizResult();
  });

  function showQuizResult() {
    const result = $('#quiz-result');

    if (!result) return;

    result.hidden = false;

    const score = Number.isInteger(state.score)
      ? state.score
      : 0;

    result.innerHTML = state.passed
      ? `
        <h2>Good work. You passed.</h2>
        <p>
          You answered ${score} out of 5 questions correctly.
          Your certificate is now available.
        </p>
        <button
          class="button button-primary"
          type="button"
          data-result-certificate
        >
          View your certificate
          <span aria-hidden="true">→</span>
        </button>
        <button
          class="button button-ghost"
          type="button"
          data-retry-quiz
        >
          Retake quiz
          <span aria-hidden="true">↻</span>
        </button>
      `
      : `
        <h2>Not quite there yet.</h2>
        <p>
          You scored ${score} out of 5.
          A score of 4 is required.
          Revisit the lessons, then try the assessment again.
        </p>
        <button
          class="button button-primary"
          type="button"
          data-retry-quiz
        >
          Review and try again
          <span aria-hidden="true">↻</span>
        </button>
      `;

    $('#quiz-form')
      .querySelectorAll('input,button[type="submit"]')
      .forEach(element => {
        element.disabled = true;
      });

    result
      .querySelector('[data-result-certificate]')
      ?.addEventListener('click', () => {
        showView('certificate');
      });

    result
      .querySelector('[data-retry-quiz]')
      ?.addEventListener('click', resetQuiz);

    setMessage(
      $('#quiz-message'),
      state.passed
        ? 'Assessment passed.'
        : 'You can review the course and make another attempt.',
      state.passed ? 'success' : ''
    );
  }

  function resetQuiz() {
    // Keeps the stored result until a new attempt is submitted.
    quizSubmitted = false;

    $('#quiz-questions').innerHTML = '';
    $('#quiz-result').hidden = true;

    $('#quiz-form')
      .querySelectorAll('input,button[type="submit"]')
      .forEach(element => {
        element.disabled = false;
      });

    setMessage(
      $('#quiz-message'),
      'Select an answer for every question before submitting.'
    );

    updateProgress();
    renderQuiz();

    $('#quiz-questions').scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  function renderCertificate() {
    const ready = state.passed && state.learner;

    $('#certificate-locked').hidden = Boolean(ready);
    $('#certificate-ready').hidden = !ready;

    if (!ready) return;

    $('#preview-name').textContent = state.learner.name;

    $('#preview-date').textContent = new Date(
      state.completedAt || Date.now()
    ).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    $('#preview-score').textContent = `${state.score} / 5`;

    $('#preview-key').textContent = state.certificateKey ||
      'Generated when downloaded';
  }

  $('#download-certificate').addEventListener(
    'click',
    async event => {
      const button = event.currentTarget;
      const message = $('#certificate-message');

      if (!state.passed || !state.learner) return;

      button.disabled = true;
      button.textContent = 'Preparing certificate…';

      setMessage(
        message,
        'Creating your PDF certificate…'
      );

      try {
        const response = await fetch(
          '/api/generate-certificate',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              name: state.learner.name,
              email: state.learner.email,
              score: state.score,
              completedAt: state.completedAt,
              key: state.certificateKey
            })
          }
        );

        const contentType =
          response.headers.get('content-type') || '';

        if (
          !response.ok ||
          !contentType.includes('application/pdf')
        ) {
          let detail =
            'The certificate service could not create the PDF.';

          try {
            const payload = await response.json();

            if (payload.error) {
              detail = payload.error;
            }
          } catch {
            // The response was not JSON.
          }

          throw new Error(detail);
        }

        const key = response.headers.get(
          'X-Certificate-Key'
        );

        if (!key) {
          throw new Error(
            'The certificate was created without a completion key. Please try again.'
          );
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');

        link.href = url;
        link.download =
          `AI-Fundamentals-Certificate-${key}.pdf`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

        state.certificateKey = key;

        saveState();
        renderCertificate();

        setMessage(
          message,
          `Certificate downloaded. Your completion key is ${key}. Keep it with your PDF.`,
          'success'
        );
      } catch (error) {
        setMessage(
          message,
          `${error.message} If you are testing locally, run the project with Vercel CLI rather than opening index.html directly.`,
          'error'
        );
      } finally {
        button.disabled = false;

        button.innerHTML =
          'Download certificate PDF <span aria-hidden="true">↓</span>';
      }
    }
  );

  function restoreLearner() {
    if (!state.learner) return;

    $('#learner-name').value = state.learner.name;
    $('#learner-email').value = state.learner.email;

    updateProgress();

    if (state.passed) {
      quizSubmitted = true;
    }
  }

  restoreLearner();
  updateProgress();

  if (state.passed) {
    showView('certificate');
  } else if (state.learner) {
    const nextLesson = LESSONS.find(
      id => !state.completed.includes(id)
    );

    showView(nextLesson || 'assessment');
  } else {
    showView('details');
  }
})();