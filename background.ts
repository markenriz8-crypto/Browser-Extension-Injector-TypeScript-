/**
 * Background script for Browser Extension Injector
 * Handles network interception, tab management, and core functionality
 */

interface NetworkRequest {
  id: string;
  url: string;
  method: string;
  headers: Record<string, string>;
  timestamp: number;
  tabId: number;
  type: string;
  initiator?: string;
}

interface InjectionTarget {
  tabId: number;
  url: string;
  scripts: string[];
  styles: string[];
  autoRun: boolean;
}

class BackgroundController {
  private networkRequests: Map<string, NetworkRequest> = new Map();
  private injectionTargets: Map<number, InjectionTarget> = new Map();
  private isIntercepting: boolean = false;

  constructor() {
    this.setupEventListeners();
    this.loadSettings();
  }

  private setupEventListeners(): void {
    // Network request interception
    chrome.webRequest.onBeforeRequest.addListener(
      this.handleBeforeRequest.bind(this),
      { urls: ['<all_urls>'] },
      ['requestBody']
    );

    chrome.webRequest.onBeforeSendHeaders.addListener(
      this.handleBeforeSendHeaders.bind(this),
      { urls: ['<all_urls>'] },
      ['requestHeaders', 'extraHeaders']
    );

    chrome.webRequest.onHeadersReceived.addListener(
      this.handleHeadersReceived.bind(this),
      { urls: ['<all_urls>'] },
      ['responseHeaders', 'extraHeaders']
    );

    // Tab events
    chrome.tabs.onUpdated.addListener(this.handleTabUpdated.bind(this));
    chrome.tabs.onRemoved.addListener(this.handleTabRemoved.bind(this));

    // Message handling
    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));

    // Context menu
    this.setupContextMenu();
  }

  private handleBeforeRequest(details: chrome.webRequest.WebRequestBodyDetails): void {
    if (!this.isIntercepting) return;

    const request: NetworkRequest = {
      id: details.requestId,
      url: details.url,
      method: details.method,
      headers: {},
      timestamp: Date.now(),
      tabId: details.tabId,
      type: details.type,
      initiator: details.initiator
    };

    this.networkRequests.set(details.requestId, request);

    // Log interesting requests
    if (this.isInterestingRequest(details)) {
      console.log('🕸️ Intercepted request:', details.method, details.url);
      
      // Send to popup if open
      this.sendToPopup('networkRequest', request);
    }
  }

  private handleBeforeSendHeaders(details: chrome.webRequest.WebRequestHeadersDetails): void {
    if (!this.isIntercepting) return;

    const request = this.networkRequests.get(details.requestId);
    if (request && details.requestHeaders) {
      // Store headers
      details.requestHeaders.forEach(header => {
        request.headers[header.name] = header.value || '';
      });

      // Modify headers if needed
      const modifiedHeaders = this.modifyRequestHeaders(details.requestHeaders, details.url);
      
      return { requestHeaders: modifiedHeaders };
    }
  }

  private handleHeadersReceived(details: chrome.webRequest.WebResponseHeadersDetails): void {
    if (!this.isIntercepting) return;

    const request = this.networkRequests.get(details.requestId);
    if (request && details.responseHeaders) {
      // Log response details
      console.log('📡 Response received:', details.statusCode, details.url);

      // Check for interesting response headers
      const interestingHeaders = this.extractInterestingHeaders(details.responseHeaders);
      if (Object.keys(interestingHeaders).length > 0) {
        console.log('🔍 Interesting headers found:', interestingHeaders);
      }

      // Modify response headers if needed
      const modifiedHeaders = this.modifyResponseHeaders(details.responseHeaders, details.url);
      
      return { responseHeaders: modifiedHeaders };
    }
  }

  private handleTabUpdated(tabId: number, changeInfo: chrome.tabs.TabChangeInfo, tab: chrome.tabs.Tab): void {
    if (changeInfo.status === 'complete' && tab.url) {
      // Check if we should inject scripts
      const target = this.injectionTargets.get(tabId);
      if (target && target.autoRun) {
        this.injectScripts(tabId, target.scripts, target.styles);
      }

      // Auto-analyze page
      this.analyzePage(tabId, tab.url);
    }
  }

  private handleTabRemoved(tabId: number): void {
    this.injectionTargets.delete(tabId);
  }

  private handleMessage(
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ): boolean {
    switch (message.type) {
      case 'startInterception':
        this.isIntercepting = true;
        sendResponse({ success: true });
        break;

      case 'stopInterception':
        this.isIntercepting = false;
        sendResponse({ success: true });
        break;

      case 'getNetworkRequests':
        sendResponse({ requests: Array.from(this.networkRequests.values()) });
        break;

      case 'clearNetworkRequests':
        this.networkRequests.clear();
        sendResponse({ success: true });
        break;

      case 'injectScript':
        this.injectCustomScript(message.tabId, message.script);
        sendResponse({ success: true });
        break;

      case 'extractData':
        this.extractPageData(message.tabId, sendResponse);
        return true; // Will respond asynchronously

      case 'bypassCSP':
        this.bypassCSP(message.tabId);
        sendResponse({ success: true });
        break;

      case 'modifyRequests':
        this.setupRequestModification(message.rules);
        sendResponse({ success: true });
        break;

      default:
        sendResponse({ error: 'Unknown message type' });
    }

    return false;
  }

  private setupContextMenu(): void {
    chrome.contextMenus.create({
      id: 'injectScript',
      title: 'Inject Custom Script',
      contexts: ['page']
    });

    chrome.contextMenus.create({
      id: 'extractData',
      title: 'Extract Page Data',
      contexts: ['page']
    });

    chrome.contextMenus.create({
      id: 'bypassCSP',
      title: 'Bypass CSP',
      contexts: ['page']
    });

    chrome.contextMenus.onClicked.addListener((info, tab) => {
      if (!tab?.id) return;

      switch (info.menuItemId) {
        case 'injectScript':
          this.showScriptInjectionDialog(tab.id);
          break;
        case 'extractData':
          this.extractPageData(tab.id);
          break;
        case 'bypassCSP':
          this.bypassCSP(tab.id);
          break;
      }
    });
  }

  private isInterestingRequest(details: chrome.webRequest.WebRequestBodyDetails): boolean {
    const url = details.url.toLowerCase();
    
    return url.includes('/api/') ||
           url.includes('/graphql') ||
           url.includes('.json') ||
           url.includes('ajax') ||
           details.method !== 'GET' ||
           url.includes('auth') ||
           url.includes('login') ||
           url.includes('token');
  }

  private modifyRequestHeaders(
    headers: chrome.webRequest.HttpHeader[],
    url: string
  ): chrome.webRequest.HttpHeader[] {
    // Add custom headers for bypassing restrictions
    const modifiedHeaders = [...headers];

    // Add CORS bypass headers
    modifiedHeaders.push({
      name: 'Access-Control-Allow-Origin',
      value: '*'
    });

    // Modify User-Agent for evasion
    const userAgentIndex = headers.findIndex(h => h.name.toLowerCase() === 'user-agent');
    if (userAgentIndex !== -1) {
      modifiedHeaders[userAgentIndex].value = this.getRandomUserAgent();
    }

    // Add debugging headers
    modifiedHeaders.push({
      name: 'X-Injector-Debug',
      value: 'true'
    });

    return modifiedHeaders;
  }

  private modifyResponseHeaders(
    headers: chrome.webRequest.HttpHeader[],
    url: string
  ): chrome.webRequest.HttpHeader[] {
    const modifiedHeaders = [...headers];

    // Remove CSP headers to allow script injection
    const cspIndex = headers.findIndex(h => 
      h.name.toLowerCase() === 'content-security-policy' ||
      h.name.toLowerCase() === 'content-security-policy-report-only'
    );
    
    if (cspIndex !== -1) {
      modifiedHeaders.splice(cspIndex, 1);
      console.log('🔓 CSP header removed for:', url);
    }

    // Remove X-Frame-Options to allow embedding
    const frameOptionsIndex = headers.findIndex(h => 
      h.name.toLowerCase() === 'x-frame-options'
    );
    
    if (frameOptionsIndex !== -1) {
      modifiedHeaders.splice(frameOptionsIndex, 1);
    }

    return modifiedHeaders;
  }

  private extractInterestingHeaders(headers: chrome.webRequest.HttpHeader[]): Record<string, string> {
    const interesting: Record<string, string> = {};

    headers.forEach(header => {
      const name = header.name.toLowerCase();
      
      if (name.includes('server') ||
          name.includes('x-powered-by') ||
          name.includes('x-version') ||
          name.includes('x-debug') ||
          name.includes('x-api') ||
          name.startsWith('x-')) {
        interesting[header.name] = header.value || '';
      }
    });

    return interesting;
  }

  private async injectScripts(tabId: number, scripts: string[], styles: string[]): Promise<void> {
    try {
      // Inject styles first
      for (const style of styles) {
        await chrome.scripting.insertCSS({
          target: { tabId },
          css: style
        });
      }

      // Inject scripts
      for (const script of scripts) {
        await chrome.scripting.executeScript({
          target: { tabId },
          func: new Function(script)
        });
      }

      console.log('✅ Scripts injected successfully');
    } catch (error) {
      console.error('❌ Script injection failed:', error);
    }
  }

  private async injectCustomScript(tabId: number, script: string): Promise<void> {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        func: new Function(script)
      });

      console.log('✅ Custom script injected');
    } catch (error) {
      console.error('❌ Custom script injection failed:', error);
    }
  }

  private async extractPageData(tabId: number, callback?: (data: any) => void): Promise<void> {
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          // Extract various data from the page
          const data = {
            title: document.title,
            url: window.location.href,
            cookies: document.cookie,
            localStorage: { ...localStorage },
            sessionStorage: { ...sessionStorage },
            forms: Array.from(document.forms).map(form => ({
              action: form.action,
              method: form.method,
              inputs: Array.from(form.elements).map(el => ({
                name: (el as HTMLInputElement).name,
                type: (el as HTMLInputElement).type,
                value: (el as HTMLInputElement).value
              }))
            })),
            links: Array.from(document.links).map(link => ({
              href: link.href,
              text: link.textContent
            })),
            scripts: Array.from(document.scripts).map(script => ({
              src: script.src,
              inline: !script.src ? script.textContent?.substring(0, 100) : null
            })),
            meta: Array.from(document.querySelectorAll('meta')).map(meta => ({
              name: meta.getAttribute('name'),
              content: meta.getAttribute('content'),
              property: meta.getAttribute('property')
            }))
          };

          return data;
        }
      });

      const extractedData = results[0].result;
      console.log('📊 Extracted page data:', extractedData);

      if (callback) {
        callback(extractedData);
      }

      // Store data
      await chrome.storage.local.set({
        [`pageData_${tabId}`]: extractedData
      });

    } catch (error) {
      console.error('❌ Data extraction failed:', error);
      if (callback) {
        callback({ error: error.message });
      }
    }
  }

  private async bypassCSP(tabId: number): Promise<void> {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          // Remove existing CSP meta tags
          const cspMetas = document.querySelectorAll('meta[http-equiv*="Content-Security-Policy"]');
          cspMetas.forEach(meta => meta.remove());

          // Override CSP via meta tag
          const meta = document.createElement('meta');
          meta.httpEquiv = 'Content-Security-Policy';
          meta.content = "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:;";
          document.head.appendChild(meta);

          console.log('🔓 CSP bypassed');
        }
      });
    } catch (error) {
      console.error('❌ CSP bypass failed:', error);
    }
  }

  private async analyzePage(tabId: number, url: string): Promise<void> {
    // Auto-analyze page for interesting elements
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          // Look for interesting elements
          const analysis = {
            hasLogin: !!document.querySelector('input[type="password"]'),
            hasAPI: !!document.querySelector('script[src*="api"]'),
            hasAjax: document.documentElement.innerHTML.includes('ajax'),
            hasWebSocket: document.documentElement.innerHTML.includes('WebSocket'),
            hasReact: !!(window as any).React,
            hasVue: !!(window as any).Vue,
            hasAngular: !!(window as any).angular,
            hasJQuery: !!(window as any).$
          };

          console.log('🔍 Page analysis:', analysis);
          return analysis;
        }
      });
    } catch (error) {
      console.error('❌ Page analysis failed:', error);
    }
  }

  private setupRequestModification(rules: any[]): void {
    // Setup dynamic request modification rules
    console.log('⚙️ Setting up request modification rules:', rules);
  }

  private showScriptInjectionDialog(tabId: number): void {
    // This would typically open a popup or send message to content script
    console.log('💉 Opening script injection dialog for tab:', tabId);
  }

  private getRandomUserAgent(): string {
    const userAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    ];
    
    return userAgents[Math.floor(Math.random() * userAgents.length)];
  }

  private sendToPopup(type: string, data: any): void {
    // Send data to popup if it's open
    chrome.runtime.sendMessage({ type, data }).catch(() => {
      // Popup not open, ignore
    });
  }

  private async loadSettings(): Promise<void> {
    const settings = await chrome.storage.sync.get(['autoIntercept', 'autoInject']);
    
    if (settings.autoIntercept) {
      this.isIntercepting = true;
    }
  }
}

// Initialize background controller
new BackgroundController();
