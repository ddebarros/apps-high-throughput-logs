# Apps Log UI Tester

A modern web application designed to simulate high logging throughput for testing log UI systems. This tool provides a beautiful browser interface to control log generation and view real-time logs with configurable rates, helping you test the performance and behavior of your logging infrastructure.

## Features

- 🌐 **Modern Web Interface**: Beautiful, responsive browser-based UI with real-time controls
- 🚀 **Configurable Log Rate**: Control how many log lines are generated per second (1-10,000+/s)
- 🚦 **Configurable Severity Mix**: Set the percentage of ERROR and WARN logs; the remainder are INFO
- 📊 **Live Statistics**: Real-time monitoring of log generation rate, count, duration, and severity breakdown
- 🎯 **Quick Rate Presets**: One-click buttons for common rates (10/s, 100/s, 500/s, 1K/s, 5K/s)
- 📝 **Realistic HTTP Logs**: Standard HTTP access log format with randomly generated data
- 🎨 **Syntax Highlighting**: Color-coded log display with method and status code highlighting
- ⏸️ **Log Controls**: Pause/resume log display, auto-scroll, and clear functionality
- 🔄 **WebSocket Streaming**: Real-time log streaming with minimal latency
- 📱 **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- 🎯 **Multiple HTTP Methods**: GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS
- 🌐 **Diverse Status Codes**: INFO uses 2xx (200, 201, 204), WARN uses 4xx (400, 401, 403, 404, 422), ERROR uses 5xx (500, 502, 503)
- 📱 **Realistic User Agents**: Various browser and mobile user agents
- 🔗 **Dynamic Paths**: Random API endpoints with query parameters and IDs
- ⏱️ **Response Times**: Random response times between 10-2010ms
- 🆔 **Request IDs**: Unique request identifiers for tracking
- ⌨️ **Keyboard Shortcuts**: Ctrl/Cmd+Enter to start/stop, Escape to clear logs

## Installation

1. Clone or download this repository
2. Install dependencies:

```bash
npm install
```

## Usage

### Start the Web Application

1. Start the server:

```bash
npm start
```

2. Open your browser and navigate to:

```
http://localhost:3000
```

3. Use the web interface to control log simulation:
   - **Set Rate**: Enter desired logs per second (1-10,000+)
   - **Set Severity Mix**: Choose the percentage of ERROR and WARN logs (the rest become INFO)
   - **Quick Rates**: Click preset buttons for common rates
   - **Start/Stop**: Control log generation with large action buttons
   - **Live Logs**: View real-time logs with syntax highlighting
   - **Statistics**: Monitor performance metrics and severity breakdown in real-time

### Web Interface Controls

- **Rate Input**: Specify exact logs per second
- **Error / Warning %**: Set the severity mix; both must be between 0 and 100 and cannot add up to more than 100
- **Quick Rate Buttons**: 10/s, 100/s, 500/s, 1K/s, 5K/s presets
- **Start Button**: Begin log generation
- **Stop Button**: Stop log generation
- **Clear Logs**: Remove all displayed logs
- **Pause/Resume**: Pause log display without stopping generation
- **Auto-scroll**: Toggle automatic scrolling to newest logs

### Keyboard Shortcuts

- **Ctrl/Cmd + Enter**: Start or stop logging
- **Escape**: Clear all displayed logs

## Log Format

The application generates logs in a standard HTTP access log format similar to Apache/Nginx:

```
192.168.1.100 - - [2024-01-15T10:30:45.123Z] "GET /api/users/1234?page=1&limit=10 HTTP/1.1" 200 1024 "https://example.com/dashboard" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" 150ms req_id=abc123def456 level=INFO
```

Each log line includes:

- **IP Address**: Randomly selected from a pool of realistic IPs
- **Timestamp**: Current ISO timestamp
- **HTTP Method**: Randomly selected from common HTTP methods
- **Path**: Randomly generated API endpoints with optional query parameters
- **Level**: `INFO`, `WARN`, or `ERROR`, selected according to the configured percentages
- **Status Code**: Chosen to match the level (2xx for INFO, 4xx for WARN, 5xx for ERROR)
- **Response Size**: Random content length (100-5100 bytes)
- **Referer**: Random referer URL or "-"
- **User Agent**: Randomly selected from realistic user agents
- **Response Time**: Random response time (10-2010ms)
- **Request ID**: Unique 12-character identifier

## Usage Examples

### High-Volume Testing

- Set rate to **5000** or **10000** logs/second in the web interface
- Use for stress testing log ingestion systems
- Monitor browser performance with high throughput

### Moderate Load Testing

- Set rate to **500-1000** logs/second
- Perfect for testing log processing pipelines
- Balanced performance and resource usage

### Low-Volume Testing

- Set rate to **10-100** logs/second
- Ideal for development and debugging
- Easy to follow individual log entries

### API Testing

You can also control the application programmatically:

```bash
# Start logging via API (5% errors, 15% warnings, 80% info)
curl -X POST http://localhost:3000/api/start -H "Content-Type: application/json" -d '{"rate": 1000, "errorRate": 5, "warningRate": 15}'

# Stop logging via API
curl -X POST http://localhost:3000/api/stop

# Get current status
curl http://localhost:3000/api/status
```

## Performance Notes

- **Lightweight & Efficient**: Designed for minimal resource usage
- **Real-time Streaming**: WebSocket-based log delivery with low latency
- **Browser Optimization**: Automatic log limiting (1000 displayed) to prevent memory issues
- **Responsive UI**: Maintains smooth performance even at high log rates
- **Memory Management**: Logs are generated and immediately streamed, not stored
- **CPU Scaling**: Resource usage scales with configured log rate
- **High-Rate Handling**: Supports 10,000+ logs/second (browser performance may vary)

## Requirements

- Node.js 14.0.0 or higher
- Modern web browser (Chrome, Firefox, Safari, Edge)
- JavaScript enabled

## Troubleshooting

### High CPU Usage

If you experience high CPU usage with very high log rates:

- Reduce the log generation rate in the web interface
- Close other browser tabs to free up resources
- Use the pause feature to temporarily stop log display
- Consider using a more powerful device for extreme rates (>5000/s)

### Browser Performance Issues

For optimal performance with high log rates:

- Use Chrome or Firefox for best WebSocket performance
- Enable hardware acceleration in your browser
- Close unnecessary browser tabs and extensions
- Use the auto-scroll toggle to reduce rendering load

### Connection Issues

If the web interface shows "Disconnected":

- Check that the server is running (`npm start`)
- Refresh the browser page
- Ensure no firewall is blocking port 3000
- Check browser console for WebSocket errors

### Log Display Issues

If logs aren't appearing:

- Check that logging is actually started (green status indicator)
- Ensure logs aren't paused (check pause button)
- Try clearing logs and restarting
- Verify WebSocket connection in browser developer tools

## License

MIT License - feel free to use this tool for testing your logging infrastructure.
