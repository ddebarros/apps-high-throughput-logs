const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const path = require("path");
const chalk = require("chalk");

class LogSimulator {
  constructor() {
    this.isRunning = false;
    this.intervalId = null;
    this.logCount = 0;
    this.startTime = null;
    this.currentRate = 0;
    this.io = null;

    // Percentage of generated logs that should be errors / warnings.
    // The remainder are info logs.
    this.errorRate = 5;
    this.warningRate = 15;

    // Per-level counters
    this.levelCounts = { info: 0, warning: 0, error: 0 };

    // Level labels used in the raw log line
    this.levelLabels = { info: "INFO", warning: "WARN", error: "ERROR" };

    // Sample data for generating realistic logs
    this.methods = ["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"];
    this.statusCodesByLevel = {
      info: [200, 201, 204],
      warning: [400, 401, 403, 404, 422],
      error: [500, 502, 503],
    };
    this.userAgents = [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15",
      "Mozilla/5.0 (Android 11; Mobile; rv:68.0) Gecko/68.0 Firefox/88.0",
    ];
    this.paths = [
      "/api/users",
      "/api/products",
      "/api/orders",
      "/api/auth/login",
      "/api/auth/logout",
      "/api/dashboard",
      "/api/reports",
      "/api/settings",
      "/api/notifications",
      "/api/search",
      "/api/upload",
      "/api/download",
      "/api/health",
      "/api/metrics",
      "/api/logs",
    ];
    this.ips = [
      "192.168.1.100",
      "10.0.0.50",
      "172.16.0.25",
      "203.0.113.42",
      "198.51.100.15",
      "203.0.113.100",
      "198.51.100.200",
      "192.0.2.1",
      "203.0.113.1",
      "198.51.100.1",
    ];
  }

  setSocketIo(io) {
    this.io = io;
  }

  generateRandomString(length) {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  generateRandomPath() {
    const basePath = this.paths[Math.floor(Math.random() * this.paths.length)];
    const hasQuery = Math.random() > 0.5;
    const hasId = Math.random() > 0.7;

    let path = basePath;
    if (hasId) {
      path += `/${Math.floor(Math.random() * 10000)}`;
    }
    if (hasQuery) {
      const queryParams = [
        "page",
        "limit",
        "sort",
        "filter",
        "search",
        "type",
        "status",
      ];
      const param = queryParams[Math.floor(Math.random() * queryParams.length)];
      const value = this.generateRandomString(8);
      path += `?${param}=${value}`;
    }

    return path;
  }

  generateLogLine() {
    const timestamp = new Date().toISOString();
    const method =
      this.methods[Math.floor(Math.random() * this.methods.length)];
    const path = this.generateRandomPath();
    const level = this.determineLevel();
    const statusPool = this.statusCodesByLevel[level];
    const statusCode = statusPool[Math.floor(Math.random() * statusPool.length)];
    const responseTime = Math.floor(Math.random() * 2000) + 10; // 10-2010ms
    const ip = this.ips[Math.floor(Math.random() * this.ips.length)];
    const userAgent =
      this.userAgents[Math.floor(Math.random() * this.userAgents.length)];
    const contentLength = Math.floor(Math.random() * 5000) + 100;
    const referer =
      Math.random() > 0.3
        ? `"https://example.com${this.generateRandomPath()}"`
        : '"-"';

    // Generate a unique request ID
    const requestId = this.generateRandomString(12);

    this.levelCounts[level]++;

    // Standard HTTP access log format (similar to Apache/Nginx) with a level tag
    const logLine = `${ip} - - [${timestamp}] "${method} ${path} HTTP/1.1" ${statusCode} ${contentLength} ${referer} "${userAgent}" ${responseTime}ms req_id=${requestId} level=${this.levelLabels[level]}`;

    return {
      raw: logLine,
      timestamp,
      method,
      path,
      level,
      statusCode,
      responseTime,
      ip,
      requestId,
    };
  }

  determineLevel() {
    const roll = Math.random() * 100;
    if (roll < this.errorRate) {
      return "error";
    }
    if (roll < this.errorRate + this.warningRate) {
      return "warning";
    }
    return "info";
  }

  // Validates and normalizes level percentages. Returns null when valid.
  validateLevelRates(errorRate, warningRate) {
    const errors = parseFloat(errorRate);
    const warnings = parseFloat(warningRate);

    if (isNaN(errors) || errors < 0 || errors > 100) {
      return "Error percentage must be between 0 and 100";
    }
    if (isNaN(warnings) || warnings < 0 || warnings > 100) {
      return "Warning percentage must be between 0 and 100";
    }
    if (errors + warnings > 100) {
      return "Error and warning percentages cannot add up to more than 100%";
    }

    return null;
  }

  startLogging(ratePerSecond, errorRate = this.errorRate, warningRate = this.warningRate) {
    if (this.isRunning) {
      console.log(chalk.yellow("Logging is already running. Stop it first."));
      return { success: false, message: "Logging is already running" };
    }

    if (isNaN(ratePerSecond) || ratePerSecond <= 0) {
      return { success: false, message: "Rate must be a positive number" };
    }

    const levelError = this.validateLevelRates(errorRate, warningRate);
    if (levelError) {
      return { success: false, message: levelError };
    }

    this.isRunning = true;
    this.logCount = 0;
    this.startTime = Date.now();
    this.currentRate = ratePerSecond;
    this.errorRate = parseFloat(errorRate);
    this.warningRate = parseFloat(warningRate);
    this.levelCounts = { info: 0, warning: 0, error: 0 };

    console.log(
      chalk.green(
        `🚀 Starting log simulation at ${ratePerSecond} logs/second ` +
          `(${this.errorRate}% errors, ${this.warningRate}% warnings)`
      )
    );

    // Calculate interval based on desired rate
    const intervalMs = 1000 / ratePerSecond;

    this.intervalId = setInterval(() => {
      const logData = this.generateLogLine();

      // Send to console
      console.log(logData.raw);

      // Send to connected web clients
      if (this.io) {
        this.io.emit("log", logData);
      }

      this.logCount++;

      // Send stats update every 100 logs or every 5 seconds
      if (
        this.logCount % 100 === 0 ||
        this.logCount % Math.max(1, Math.floor(ratePerSecond * 5)) === 0
      ) {
        const stats = this.getStats();
        if (this.io) {
          this.io.emit("stats", stats);
        }
      }
    }, intervalMs);

    return {
      success: true,
      message: `Started logging at ${ratePerSecond} logs/second`,
    };
  }

  stopLogging() {
    if (!this.isRunning) {
      console.log(chalk.yellow("Logging is not running."));
      return { success: false, message: "Logging is not running" };
    }

    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    const stats = this.getStats();
    console.log(chalk.red(`🛑 Stopped logging`));
    console.log(chalk.blue(`📊 Total logs generated: ${this.logCount}`));
    console.log(
      chalk.blue(
        `   INFO: ${this.levelCounts.info}  WARN: ${this.levelCounts.warning}  ERROR: ${this.levelCounts.error}`
      )
    );
    console.log(chalk.blue(`⏱️  Duration: ${stats.duration} seconds`));
    console.log(chalk.blue(`📈 Average rate: ${stats.actualRate} logs/second`));

    // Send final stats to web clients
    if (this.io) {
      this.io.emit("stats", stats);
      this.io.emit("stopped");
    }

    return { success: true, message: "Logging stopped", stats };
  }

  getStats() {
    if (!this.startTime) {
      return {
        isRunning: this.isRunning,
        logCount: 0,
        duration: 0,
        actualRate: 0,
        targetRate: 0,
        levels: { info: 0, warning: 0, error: 0 },
        errorRate: this.errorRate,
        warningRate: this.warningRate,
      };
    }

    const elapsed = (Date.now() - this.startTime) / 1000;
    const actualRate = elapsed > 0 ? (this.logCount / elapsed).toFixed(2) : 0;

    return {
      isRunning: this.isRunning,
      logCount: this.logCount,
      duration: elapsed.toFixed(2),
      actualRate: parseFloat(actualRate),
      targetRate: this.currentRate,
      levels: { ...this.levelCounts },
      errorRate: this.errorRate,
      warningRate: this.warningRate,
    };
  }
}

// Create Express app and HTTP server
const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Create log simulator instance
const simulator = new LogSimulator();
simulator.setSocketIo(io);

// Serve static files
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

// API Routes
app.get("/api/status", (req, res) => {
  res.json(simulator.getStats());
});

app.post("/api/start", (req, res) => {
  const { rate, errorRate, warningRate } = req.body;
  const rateNum = parseInt(rate);

  if (isNaN(rateNum) || rateNum <= 0) {
    return res
      .status(400)
      .json({ success: false, message: "Rate must be a positive number" });
  }

  const result = simulator.startLogging(rateNum, errorRate, warningRate);
  res.status(result.success ? 200 : 400).json(result);
});

app.post("/api/stop", (req, res) => {
  const result = simulator.stopLogging();
  res.json(result);
});

// WebSocket connections
io.on("connection", (socket) => {
  console.log(chalk.cyan("Client connected"));

  // Send current status to new client
  socket.emit("stats", simulator.getStats());

  socket.on("disconnect", () => {
    console.log(chalk.cyan("Client disconnected"));
  });

  // Handle direct socket commands
  socket.on("start", (data = {}) => {
    const rate = parseInt(data.rate);
    const result = simulator.startLogging(rate, data.errorRate, data.warningRate);
    socket.emit("command-result", result);
  });

  socket.on("stop", () => {
    const result = simulator.stopLogging();
    socket.emit("command-result", result);
  });

  socket.on("get-stats", () => {
    socket.emit("stats", simulator.getStats());
  });
});

// Handle graceful shutdown
process.on("SIGINT", () => {
  console.log(chalk.yellow("\n\nReceived SIGINT. Stopping..."));
  simulator.stopLogging();
  server.close(() => {
    console.log(chalk.blue("Server closed"));
    process.exit(0);
  });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(
    chalk.green(`🌐 Log UI Tester running at http://localhost:${PORT}`)
  );
  console.log(chalk.blue("Open your browser to control the log simulation"));
});
