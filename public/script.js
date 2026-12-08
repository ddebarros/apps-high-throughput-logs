// WebSocket connection
const socket = io();

// DOM elements
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const logRateInput = document.getElementById("logRate");
const errorRateInput = document.getElementById("errorRate");
const warningRateInput = document.getElementById("warningRate");
const levelHint = document.getElementById("levelHint");
const logCountElement = document.getElementById("logCount");
const actualRateElement = document.getElementById("actualRate");
const targetRateElement = document.getElementById("targetRate");
const durationElement = document.getElementById("duration");
const errorCountElement = document.getElementById("errorCount");
const errorLabelElement = document.getElementById("errorLabel");
const warningCountElement = document.getElementById("warningCount");
const warningLabelElement = document.getElementById("warningLabel");
const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");
const logsOutput = document.getElementById("logsOutput");
const clearLogsBtn = document.getElementById("clearLogsBtn");
const pauseLogsBtn = document.getElementById("pauseLogsBtn");
const autoScrollCheckbox = document.getElementById("autoScroll");
const logsCountElement = document.getElementById("logsCount");
const logsRateElement = document.getElementById("logsRate");

// State management
let isRunning = false;
let isPaused = false;
let logBuffer = [];
let displayedLogs = 0;
let lastLogTime = Date.now();
let logRateCounter = 0;
let logRateInterval;

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  setupEventListeners();
  startLogRateCounter();
});

function setupEventListeners() {
  // Control buttons
  startBtn.addEventListener("click", startLogging);
  stopBtn.addEventListener("click", stopLogging);

  // Quick rate buttons
  document.querySelectorAll("[data-rate]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const rate = e.target.getAttribute("data-rate");
      logRateInput.value = rate;
    });
  });

  // Log controls
  clearLogsBtn.addEventListener("click", clearLogs);
  pauseLogsBtn.addEventListener("click", toggleLogPause);

  // Level percentage hint
  errorRateInput.addEventListener("input", updateLevelHint);
  warningRateInput.addEventListener("input", updateLevelHint);
  updateLevelHint();

  // Enter key on input
  logRateInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && !isRunning) {
      startLogging();
    }
  });

  // Socket event listeners
  socket.on("connect", () => {
    console.log("Connected to server");
    updateConnectionStatus(true);
  });

  socket.on("disconnect", () => {
    console.log("Disconnected from server");
    updateConnectionStatus(false);
  });

  socket.on("stats", updateStats);
  socket.on("log", handleNewLog);
  socket.on("stopped", handleStopped);
  socket.on("command-result", handleCommandResult);
}

function startLogging() {
  const rate = parseInt(logRateInput.value);
  const errorRate = parseFloat(errorRateInput.value);
  const warningRate = parseFloat(warningRateInput.value);

  if (isNaN(rate) || rate <= 0) {
    showNotification("Please enter a valid rate (positive number)", "error");
    return;
  }

  const levelError = validateLevelRates(errorRate, warningRate);
  if (levelError) {
    showNotification(levelError, "error");
    return;
  }

  if (rate > 10000) {
    if (
      !confirm(
        "High rates (>10,000/s) may impact browser performance. Continue?"
      )
    ) {
      return;
    }
  }

  setLoadingState(startBtn, true);

  // Send start command via API
  fetch("/api/start", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ rate, errorRate, warningRate }),
  })
    .then((response) => response.json())
    .then((result) => {
      setLoadingState(startBtn, false);
      if (result.success) {
        showNotification(result.message, "success");
      } else {
        showNotification(result.message, "error");
      }
    })
    .catch((error) => {
      setLoadingState(startBtn, false);
      showNotification("Failed to start logging", "error");
      console.error("Error:", error);
    });
}

function stopLogging() {
  setLoadingState(stopBtn, true);

  fetch("/api/stop", {
    method: "POST",
  })
    .then((response) => response.json())
    .then((result) => {
      setLoadingState(stopBtn, false);
      if (result.success) {
        showNotification(result.message, "success");
      } else {
        showNotification(result.message, "error");
      }
    })
    .catch((error) => {
      setLoadingState(stopBtn, false);
      showNotification("Failed to stop logging", "error");
      console.error("Error:", error);
    });
}

function validateLevelRates(errorRate, warningRate) {
  if (isNaN(errorRate) || errorRate < 0 || errorRate > 100) {
    return "Error percentage must be between 0 and 100";
  }
  if (isNaN(warningRate) || warningRate < 0 || warningRate > 100) {
    return "Warning percentage must be between 0 and 100";
  }
  if (errorRate + warningRate > 100) {
    return "Error and warning percentages cannot add up to more than 100%";
  }
  return null;
}

function updateLevelHint() {
  const errorRate = parseFloat(errorRateInput.value) || 0;
  const warningRate = parseFloat(warningRateInput.value) || 0;
  const infoRate = 100 - errorRate - warningRate;

  if (infoRate < 0) {
    levelHint.textContent = "Errors + warnings cannot exceed 100%";
    levelHint.classList.add("invalid");
    return;
  }

  levelHint.classList.remove("invalid");
  levelHint.textContent = `INFO: ${Number(infoRate.toFixed(1))}% of logs`;
}

function updateStats(stats) {
  isRunning = stats.isRunning;

  // Update UI state
  startBtn.disabled = isRunning;
  stopBtn.disabled = !isRunning;
  logRateInput.disabled = isRunning;
  errorRateInput.disabled = isRunning;
  warningRateInput.disabled = isRunning;

  // Update status indicator
  if (isRunning) {
    statusDot.classList.add("running");
    statusText.textContent = "Running";
  } else {
    statusDot.classList.remove("running");
    statusText.textContent = "Stopped";
  }

  // Update stats display
  logCountElement.textContent = formatNumber(stats.logCount);
  actualRateElement.textContent = formatNumber(stats.actualRate);
  targetRateElement.textContent = formatNumber(stats.targetRate);
  durationElement.textContent = stats.duration;

  // Update level breakdown
  const levels = stats.levels || { info: 0, warning: 0, error: 0 };
  const total = stats.logCount || 0;
  const errorPercent =
    total > 0 ? ((levels.error / total) * 100).toFixed(1) : "0.0";
  const warningPercent =
    total > 0 ? ((levels.warning / total) * 100).toFixed(1) : "0.0";

  errorCountElement.textContent = formatNumber(levels.error);
  errorLabelElement.textContent = `Errors (${errorPercent}%)`;
  warningCountElement.textContent = formatNumber(levels.warning);
  warningLabelElement.textContent = `Warnings (${warningPercent}%)`;
}

function handleNewLog(logData) {
  if (isPaused) return;

  logRateCounter++;

  // Create log entry element
  const logEntry = document.createElement("div");
  logEntry.className = `log-entry new level-${logData.level || "info"}`;

  // Add syntax highlighting
  const colorizedLog = colorizeLog(logData.raw);
  logEntry.innerHTML = colorizedLog;

  // Add to logs output
  logsOutput.appendChild(logEntry);
  displayedLogs++;

  // Remove 'new' class after animation
  setTimeout(() => {
    logEntry.classList.remove("new");
  }, 300);

  // Limit displayed logs to prevent memory issues
  const maxLogs = 1000;
  if (displayedLogs > maxLogs) {
    const oldLogs = logsOutput.querySelectorAll(".log-entry");
    const removeCount = displayedLogs - maxLogs;
    for (let i = 0; i < removeCount; i++) {
      if (oldLogs[i]) {
        oldLogs[i].remove();
        displayedLogs--;
      }
    }
  }

  // Auto-scroll if enabled
  if (autoScrollCheckbox.checked) {
    logsOutput.scrollTop = logsOutput.scrollHeight;
  }

  // Update logs count
  logsCountElement.textContent = `${displayedLogs} logs displayed`;
}

function colorizeLog(logLine) {
  // Escape HTML
  let escaped = logLine.replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // Colorize HTTP methods
  escaped = escaped.replace(
    /"(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)/g,
    (match, method) =>
      `"<span class="method-${method.toLowerCase()}">${method}</span>`
  );

  // Colorize status codes
  escaped = escaped.replace(/"\s+(\d{3})\s+/g, (match, status) => {
    const statusClass = getStatusClass(parseInt(status));
    return match.replace(
      status,
      `<span class="${statusClass}">${status}</span>`
    );
  });

  // Colorize timestamps
  escaped = escaped.replace(
    /\[([\d-T:.Z]+)\]/g,
    '<span style="color: #a0aec0;">[$1]</span>'
  );

  // Colorize log level
  const levelClass = { INFO: "info", WARN: "warning", ERROR: "error" };
  escaped = escaped.replace(/level=(INFO|WARN|ERROR)/g, (match, level) => {
    const cls = levelClass[level];
    return `level=<span class="level-${cls}">${level}</span>`;
  });

  // Colorize request IDs
  escaped = escaped.replace(
    /req_id=([a-zA-Z0-9]+)/g,
    'req_id=<span style="color: #ffd700;">$1</span>'
  );

  return escaped;
}

function getStatusClass(status) {
  if (status >= 200 && status < 300) return "status-2xx";
  if (status >= 300 && status < 400) return "status-3xx";
  if (status >= 400 && status < 500) return "status-4xx";
  if (status >= 500) return "status-5xx";
  return "";
}

function handleStopped() {
  // This is called when logging stops
  updateConnectionStatus(true);
}

function handleCommandResult(result) {
  if (result.success) {
    showNotification(result.message, "success");
  } else {
    showNotification(result.message, "error");
  }
}

function clearLogs() {
  logsOutput.innerHTML = "";
  displayedLogs = 0;
  logsCountElement.textContent = "0 logs displayed";
  showNotification("Logs cleared", "info");
}

function toggleLogPause() {
  isPaused = !isPaused;

  if (isPaused) {
    pauseLogsBtn.innerHTML = '<i class="fas fa-play"></i> Resume';
    pauseLogsBtn.classList.add("btn-start");
    pauseLogsBtn.classList.remove("btn-secondary");
    showNotification("Log display paused", "info");
  } else {
    pauseLogsBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
    pauseLogsBtn.classList.remove("btn-start");
    pauseLogsBtn.classList.add("btn-secondary");
    showNotification("Log display resumed", "info");
  }
}

function updateConnectionStatus(connected) {
  if (!connected) {
    showNotification("Connection lost. Attempting to reconnect...", "warning");
    statusText.textContent = "Disconnected";
    statusDot.classList.remove("running");
  }
}

function setLoadingState(button, loading) {
  if (loading) {
    button.classList.add("loading");
    button.disabled = true;
  } else {
    button.classList.remove("loading");
    // Don't re-enable if the state doesn't allow it
    if (button === startBtn) {
      button.disabled = isRunning;
    } else if (button === stopBtn) {
      button.disabled = !isRunning;
    }
  }
}

function showNotification(message, type = "info") {
  // Create notification element
  const notification = document.createElement("div");
  notification.className = `notification notification-${type}`;
  notification.textContent = message;

  // Style the notification
  Object.assign(notification.style, {
    position: "fixed",
    top: "20px",
    right: "20px",
    padding: "12px 20px",
    borderRadius: "8px",
    color: "white",
    fontWeight: "500",
    zIndex: "10000",
    maxWidth: "400px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
    transform: "translateX(100%)",
    transition: "transform 0.3s ease",
  });

  // Set background color based on type
  const colors = {
    success: "#48bb78",
    error: "#f56565",
    warning: "#ed8936",
    info: "#4299e1",
  };
  notification.style.background = colors[type] || colors.info;

  // Add to DOM
  document.body.appendChild(notification);

  // Animate in
  setTimeout(() => {
    notification.style.transform = "translateX(0)";
  }, 10);

  // Remove after delay
  setTimeout(() => {
    notification.style.transform = "translateX(100%)";
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 300);
  }, 4000);
}

function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M";
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K";
  }
  return num.toString();
}

function startLogRateCounter() {
  logRateInterval = setInterval(() => {
    logsRateElement.textContent = `${logRateCounter} logs/s`;
    logRateCounter = 0;
  }, 1000);
}

// Cleanup on page unload
window.addEventListener("beforeunload", () => {
  if (logRateInterval) {
    clearInterval(logRateInterval);
  }
});

// Handle window focus/blur for performance
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    // Page is hidden, could reduce update frequency
  } else {
    // Page is visible, resume normal updates
  }
});

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  // Ctrl/Cmd + Enter to start/stop
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    if (isRunning) {
      stopLogging();
    } else {
      startLogging();
    }
  }

  // Escape to clear logs
  if (e.key === "Escape") {
    clearLogs();
  }
});
