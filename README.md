# Browser Extension Injector

Advanced TypeScript-based browser extension for reverse engineering, automation, and security testing.

## Features

- 🔧 **Script Injection**: Inject custom JavaScript into any webpage
- 🌐 **Network Interception**: Monitor and modify HTTP/HTTPS requests
- 🎯 **Element Manipulation**: Highlight, click, and interact with page elements
- 📊 **Data Extraction**: Extract forms, inputs, links, and storage data
- 🔓 **Security Bypass**: CSP bypass and anti-detection techniques
- 🕸️ **Request Monitoring**: Real-time network traffic analysis
- 📝 **Form Automation**: Automated form filling and submission
- 🛠️ **Developer Tools**: Advanced debugging and analysis features

## Installation

### Development Setup
```bash
# Install dependencies
npm install

# Build extension
npm run build

# Development mode (watch for changes)
npm run dev
```

### Browser Installation

#### Chrome/Chromium
1. Open `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `dist` folder

#### Firefox
1. Open `about:debugging`
2. Click "This Firefox"
3. Click "Load Temporary Add-on"
4. Select `manifest.json` from `dist` folder

#### Edge
1. Open `edge://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `dist` folder

## Usage

### Quick Start
1. Click the extension icon in the browser toolbar
2. Navigate to the "Main" tab for quick actions
3. Use "Extract Data" to analyze the current page
4. Try "Highlight Inputs" to see all form elements

### Network Monitoring
1. Go to the "Network" tab
2. Click "Start" to begin monitoring requests
3. Browse the website to capture traffic
4. View captured requests in real-time

### Script Injection
1. Navigate to the "Inject" tab
2. Enter JavaScript code in the text area
3. Click "Inject Script" to execute
4. Use element selectors for targeted actions

### Advanced Features

#### CSP Bypass
```javascript
// Automatically removes Content Security Policy restrictions
// Allows injection of arbitrary scripts and styles
```

#### Request Interception
```javascript
// Intercepts fetch() and XMLHttpRequest calls
// Logs all network activity to console
// Sends data to extension for analysis
```

#### Form Automation
```json
{
  "#username": "testuser",
  "#password": "password123",
  "input[name='email']": "test@example.com"
}
```

## API Reference

### Background Script Messages
```typescript
// Start network interception
chrome.runtime.sendMessage({ type: 'startInterception' });

// Extract page data
chrome.tabs.sendMessage(tabId, { type: 'extractData' });

// Inject custom script
chrome.tabs.sendMessage(tabId, { 
  type: 'injectScript', 
  script: 'console.log("Hello World");' 
});
```

### Content Script Functions
```typescript
// Highlight elements
window.injectorHelpers.getAllByText('Login');

// Wait for dynamic content
await window.injectorHelpers.waitForElement('.dynamic-content');

// Extract data attributes
const data = window.injectorHelpers.getDataAttributes(element);
```

## Keyboard Shortcuts

- `Ctrl+Shift+I` - Extract page data
- `Ctrl+Shift+H` - Highlight all inputs
- `Ctrl+Shift+F` - Enable fetch interception

## Security Features

### Anti-Detection
- Random user agent rotation
- Request timing randomization
- Header modification
- CSP bypass techniques

### Network Analysis
- SSL/TLS certificate inspection
- Response header analysis
- Cookie extraction
- Storage data access

### Vulnerability Detection
- XSS injection points
- CSRF token extraction
- Authentication bypass attempts
- API endpoint discovery

## Configuration

### Settings
- **Auto Intercept**: Automatically start network monitoring
- **Auto Inject**: Inject helper functions on page load
- **Debug Mode**: Enable verbose logging
- **Stealth Mode**: Minimize detection footprint

### Custom Scripts
Save frequently used scripts in the extension storage:

```javascript
// Example: Extract all links
Array.from(document.links).map(link => ({
  href: link.href,
  text: link.textContent
}));
```

## Troubleshooting

### Common Issues

#### Extension Not Loading
- Check manifest.json syntax
- Verify all required files are present
- Check browser console for errors

#### Script Injection Fails
- CSP may be blocking execution
- Try the "Bypass CSP" feature
- Check for syntax errors in injected code

#### Network Interception Not Working
- Ensure extension has proper permissions
- Check if site uses service workers
- Try refreshing the page after starting interception

### Debug Mode
Enable debug mode for detailed logging:
```javascript
localStorage.setItem('injector-debug', 'true');
```

## Legal and Ethical Use

This extension is designed for:
- **Security Testing**: Authorized penetration testing
- **Web Development**: Debugging and analysis
- **Research**: Educational and academic purposes
- **Bug Bounty**: Responsible vulnerability disclosure

**Important**: Only use on websites you own or have explicit permission to test. Unauthorized use may violate terms of service and applicable laws.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Disclaimer

This tool is provided for educational and authorized testing purposes only. Users are responsible for ensuring compliance with all applicable laws and regulations.
