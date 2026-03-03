(() => {
  const modes = {
    pomodoro: { label: "Focus", minutes: 25 },
    short: { label: "Short break", minutes: 5 },
    long: { label: "Long break", minutes: 15 },
  };

  let currentMode = "pomodoro";
  let remainingSeconds = modes[currentMode].minutes * 60;
  let timerId = null;
  let sessionCount = 1;
  let endTimestamp = null;

  const minutesEl = document.getElementById("minutes");
  const secondsEl = document.getElementById("seconds");
  const startPauseBtn = document.getElementById("start-pause");
  const resetBtn = document.getElementById("reset");
  const modeButtons = Array.from(document.querySelectorAll(".mode-button"));
  const sessionLabelEl = document.getElementById("session-label");
  const soundEl = document.getElementById("end-sound");

  const pomodoroLengthInput = document.getElementById("pomodoro-length");
  const shortLengthInput = document.getElementById("short-length");
  const longLengthInput = document.getElementById("long-length");
  const sessionsPerLongInput = document.getElementById("sessions-per-long");
  const autoStartCheckbox = document.getElementById("auto-start");
  const soundToggleCheckbox = document.getElementById("sound-toggle");
  const srStatusEl = document.getElementById("sr-status");

  const modeToInput = {
    pomodoro: pomodoroLengthInput,
    short: shortLengthInput,
    long: longLengthInput,
  };

  function updateDisplay() {
    const mins = Math.floor(remainingSeconds / 60)
      .toString()
      .padStart(2, "0");
    const secs = (remainingSeconds % 60).toString().padStart(2, "0");
    minutesEl.textContent = mins;
    secondsEl.textContent = secs;
  }

  function updateSessionLabel() {
    const label = modes[currentMode].label;
    if (currentMode === "pomodoro") {
      sessionLabelEl.textContent = `Session ${sessionCount} • ${label}`;
    } else {
      sessionLabelEl.textContent = label;
    }
  }

  function setMode(mode) {
    currentMode = mode;
    const lengthMinutes = getModeLengthMinutes(mode);
    remainingSeconds = lengthMinutes * 60;
    endTimestamp = null;
    updateDisplay();
    updateSessionLabel();

    modeButtons.forEach((btn) => {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
      btn.tabIndex = isActive ? 0 : -1;
    });
  }

  function getModeLengthMinutes(mode) {
    switch (mode) {
      case "pomodoro":
        return clampMinutes(parseInt(pomodoroLengthInput.value, 10), 1, 60, 25);
      case "short":
        return clampMinutes(parseInt(shortLengthInput.value, 10), 1, 30, 5);
      case "long":
        return clampMinutes(parseInt(longLengthInput.value, 10), 1, 60, 15);
      default:
        return 25;
    }
  }

  function clampMinutes(value, min, max, fallback) {
    if (Number.isNaN(value)) return fallback;
    return Math.min(Math.max(value, min), max);
  }

  function startTimer() {
    if (timerId !== null) return;
    if (remainingSeconds <= 0) {
      remainingSeconds = getModeLengthMinutes(currentMode) * 60;
    }
    const now = Date.now();
    endTimestamp = now + remainingSeconds * 1000;
    updateDisplay();
    timerId = window.setInterval(tick, 500);
    startPauseBtn.textContent = "Pause";
    resetBtn.disabled = false;
  }

  function pauseTimer() {
    if (timerId === null) return;
    clearInterval(timerId);
    timerId = null;
    if (endTimestamp !== null) {
      const diffMs = endTimestamp - Date.now();
      remainingSeconds = Math.max(0, Math.round(diffMs / 1000));
      updateDisplay();
    }
    startPauseBtn.textContent = "Resume";
  }

  function resetTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    remainingSeconds = getModeLengthMinutes(currentMode) * 60;
    endTimestamp = null;
    updateDisplay();
    updateSessionLabel();
    startPauseBtn.textContent = "Start";
    resetBtn.disabled = true;
  }

  function playEndSound() {
    if (!soundToggleCheckbox.checked || !soundEl) return;
    try {
      soundEl.currentTime = 0;
      soundEl.play().catch((error) => {
        // Surface failure for debugging without breaking UX
        console.warn("Pomodoro end sound could not be played.", error);
      });
    } catch (error) {
      console.warn("Pomodoro end sound threw an error.", error);
    }
  }

  function tick() {
    if (endTimestamp !== null) {
      const diffMs = endTimestamp - Date.now();
      remainingSeconds = Math.max(0, Math.round(diffMs / 1000));
      updateDisplay();
      if (remainingSeconds > 0) {
        return;
      }
    }

    clearInterval(timerId);
    timerId = null;
    endTimestamp = null;
    playEndSound();

    const sessionsPerLong = clampMinutes(
      parseInt(sessionsPerLongInput.value, 10),
      1,
      10,
      4
    );

    if (currentMode === "pomodoro") {
      if (sessionCount % sessionsPerLong === 0) {
        setMode("long");
        if (srStatusEl) {
          srStatusEl.textContent =
            "Pomodoro complete. Starting long break session.";
        }
      } else {
        setMode("short");
        if (srStatusEl) {
          srStatusEl.textContent =
            "Pomodoro complete. Starting short break session.";
        }
      }
      sessionCount += 1;
    } else {
      setMode("pomodoro");
      if (srStatusEl) {
        srStatusEl.textContent =
          "Break complete. Starting a new Pomodoro session.";
      }
    }

    updateSessionLabel();
    resetBtn.disabled = false;

    if (autoStartCheckbox.checked) {
      startTimer();
    } else {
      startPauseBtn.textContent = "Start";
    }
  }

  startPauseBtn.addEventListener("click", () => {
    if (timerId === null) {
      startTimer();
    } else {
      pauseTimer();
    }
  });

  resetBtn.addEventListener("click", resetTimer);

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      if (!mode || mode === currentMode) return;
      const wasRunning = timerId !== null;
      resetTimer();
      setMode(mode);
      if (srStatusEl) {
        srStatusEl.textContent = `${modes[mode].label} mode selected.`;
      }
      if (wasRunning) {
        startTimer();
      }
    });
  });

  [pomodoroLengthInput, shortLengthInput, longLengthInput].forEach((input) =>
    input.addEventListener("change", () => {
      if (!input) return;
      const value = parseInt(input.value, 10);
      if (Number.isNaN(value)) return;
      if (input === pomodoroLengthInput) {
        input.value = clampMinutes(value, 1, 60, 25);
      } else if (input === shortLengthInput) {
        input.value = clampMinutes(value, 1, 30, 5);
      } else if (input === longLengthInput) {
        input.value = clampMinutes(value, 1, 60, 15);
      }
      if (input === modeToInput[currentMode]) {
        remainingSeconds = getModeLengthMinutes(currentMode) * 60;
        if (timerId !== null) {
          const now = Date.now();
          endTimestamp = now + remainingSeconds * 1000;
        } else {
          endTimestamp = null;
        }
        updateDisplay();
      }
    })
  );

  document.addEventListener("visibilitychange", () => {
    if (document.hidden || endTimestamp === null) return;
    const diffMs = endTimestamp - Date.now();
    remainingSeconds = Math.max(0, Math.round(diffMs / 1000));
    updateDisplay();
  });

  setMode("pomodoro");
  updateDisplay();
  updateSessionLabel();
})();
