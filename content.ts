/**
 * Content script for Browser Extension Injector
 * Runs in the context of web pages to perform DOM manipulation and data extraction
 */

interface PageData {
  title: string;
  url: string;
  forms: any[];
  inputs: any[];
  links: any[];
  scripts: any[];
  cookies: string;
  localStorage: any;
  sessionStorage: any;
}

class ContentScriptController {
  private isInjected: boolean = false;
  private observers: MutationObserver[] = [];

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setup());
    } else {
      this.setup();
    }
  }

  private setup(): void {
    console.log('🔧 Content script initialized for:', window.location.href);
    
    // Setup message listener
    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
    
    // Auto-analyze page
    this.analyzePage();
    
    // Setup DOM monitoring
    this.setupDOMMonitoring();
    
    // Inject helper functions into page context
    this.injectHelperFunctions();
    
    // Setup keyboard shortcuts
    this.setupKeyboardShortcuts();
  }

  private handleMessage(
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ): boolean {
    switch (message.type) {
      case 'extractData':
        this.extractPageData().then(sendResponse);
        return true;

      case 'injectScript':
        this.injectScript(message.script);
        sendResponse({ success: true });
        break;

      case 'highlightElements':
        this.highlightElements(message.selector);
        sendResponse({ success: true });
        break;

      case 'fillForm':
        this.fillForm(message.data);
        sendResponse({ success: true });
        break;

      case 'clickElement':
        this.clickElement(message.selector);
        sendResponse({ success: true });
        break;

      case 'interceptFetch':
        this.interceptFetch();
        sendResponse({ success: true });
        break;

      case 'bypassCSP':
        this.bypassCSP();
        sendResponse({ success: true });
        break;

      default:
        sendResponse({ error: 'Unknown message type' });
    }

    return false;
  }

  private async extractPageData(): Promise<PageData> {
    const data: PageData = {
      title: document.title,
      url: window.location.href,
      forms: this.extractForms(),
      inputs: this.extractInputs(),
      links: this.extractLinks(),
      scripts: this.extractScripts(),
      cookies: document.cookie,
      localStorage: this.extractLocalStorage(),
      sessionStorage: this.extractSessionStorage()
    };

    console.log('📊 Extracted page data:', data);
    return data;
  }

  private extractForms(): any[] {
    return Array.from(document.forms).map(form => ({
      action: form.action,
      method: form.method,
      target: form.target,
      enctype: form.enctype,
      elements: Array.from(form.elements).map(el => ({
        name: (el as HTMLInputElement).name,
        type: (el as HTMLInputElement).type,
        value: (el as HTMLInputElement).value,
        placeholder: (el as HTMLInputElement).placeholder,
        required: (el as HTMLInputElement).required
      }))
    }));
  }

  private extractInputs(): any[] {
    return Array.from(document.querySelectorAll('input, textarea, select')).map(el => ({
      tagName: el.tagName,
      type: (el as HTMLInputElement).type,
      name: (el as HTMLInputElement).name,
      id: el.id,
      value: (el as HTMLInputElement).value,
      placeholder: (el as HTMLInputElement).placeholder,
      className: el.className,
      xpath: this.getXPath(el)
    }));
  }

  private extractLinks(): any[] {
    return Array.from(document.links).map(link => ({
      href: link.href,
      text: link.textContent?.trim(),
      target: link.target,
      rel: link.rel,
      className: link.className
    }));
  }

  private extractScripts(): any[] {
    return Array.from(document.scripts).map(script => ({
      src: script.src,
      type: script.type,
      async: script.async,
      defer: script.defer,
      inline: !script.src ? script.textContent?.substring(0, 200) + '...' : null,
      integrity: script.integrity
    }));
  }

  private extractLocalStorage(): any {
    const data: any = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          data[key] = localStorage.getItem(key);
        }
      }
    } catch (e) {
      console.warn('Cannot access localStorage:', e);
    }
    return data;
  }

  private extractSessionStorage(): any {
    const data: any = {};
    try {
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key) {
          data[key] = sessionStorage.getItem(key);
        }
      }
    } catch (e) {
      console.warn('Cannot access sessionStorage:', e);
    }
    return data;
  }

  private injectScript(script: string): void {
    try {
      // Create script element and inject into page
      const scriptEl = document.createElement('script');
      scriptEl.textContent = script;
      (document.head || document.documentElement).appendChild(scriptEl);
      scriptEl.remove();
      
      console.log('✅ Script injected successfully');
    } catch (error) {
      console.error('❌ Script injection failed:', error);
    }
  }

  private highlightElements(selector: string): void {
    // Remove previous highlights
    document.querySelectorAll('.injector-highlight').forEach(el => {
      el.classList.remove('injector-highlight');
    });

    // Add highlight to matching elements
    const elements = document.querySelectorAll(selector);
    elements.forEach(el => {
      el.classList.add('injector-highlight');
    });

    // Inject highlight styles if not already present
    if (!document.getElementById('injector-styles')) {
      const style = document.createElement('style');
      style.id = 'injector-styles';
      style.textContent = `
        .injector-highlight {
          outline: 3px solid #ff0000 !important;
          background-color: rgba(255, 0, 0, 0.1) !important;
          animation: injector-pulse 1s infinite;
        }
        
        @keyframes injector-pulse {
          0% { outline-color: #ff0000; }
          50% { outline-color: #ff6666; }
          100% { outline-color: #ff0000; }
        }
      `;
      document.head.appendChild(style);
    }

    console.log(`🎯 Highlighted ${elements.length} elements with selector: ${selector}`);
  }

  private fillForm(data: Record<string, string>): void {
    Object.entries(data).forEach(([selector, value]) => {
      const elements = document.querySelectorAll(selector) as NodeListOf<HTMLInputElement>;
      elements.forEach(el => {
        if (el.type === 'checkbox' || el.type === 'radio') {
          el.checked = value === 'true';
        } else {
          el.value = value;
          
          // Trigger events to simulate user input
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    });

    console.log('📝 Form filled with data:', data);
  }

  private clickElement(selector: string): void {
    const element = document.querySelector(selector) as HTMLElement;
    if (element) {
      element.click();
      console.log('👆 Clicked element:', selector);
    } else {
      console.warn('❌ Element not found:', selector);
    }
  }

  private interceptFetch(): void {
    // Inject fetch interception into page context
    const interceptScript = `
      (function() {
        const originalFetch = window.fetch;
        window.fetch = function(...args) {
          console.log('🌐 Fetch intercepted:', args[0]);
          
          // Send to content script
          window.postMessage({
            type: 'FETCH_INTERCEPTED',
            url: args[0],
            options: args[1]
          }, '*');
          
          return originalFetch.apply(this, args).then(response => {
            console.log('📡 Fetch response:', response.status, response.url);
            return response;
          });
        };
        
        // Also intercept XMLHttpRequest
        const originalXHR = window.XMLHttpRequest;
        window.XMLHttpRequest = function() {
          const xhr = new originalXHR();
          const originalOpen = xhr.open;
          const originalSend = xhr.send;
          
          xhr.open = function(method, url, ...args) {
            console.log('🌐 XHR intercepted:', method, url);
            
            window.postMessage({
              type: 'XHR_INTERCEPTED',
              method: method,
              url: url
            }, '*');
            
            return originalOpen.apply(this, [method, url, ...args]);
          };
          
          return xhr;
        };
      })();
    `;

    this.injectScript(interceptScript);

    // Listen for intercepted requests
    window.addEventListener('message', (event) => {
      if (event.data.type === 'FETCH_INTERCEPTED' || event.data.type === 'XHR_INTERCEPTED') {
        console.log('📨 Request intercepted:', event.data);
        
        // Forward to background script
        chrome.runtime.sendMessage({
          type: 'interceptedRequest',
          data: event.data
        });
      }
    });

    console.log('🕸️ Fetch interception enabled');
  }

  private bypassCSP(): void {
    // Remove CSP meta tags
    const cspMetas = document.querySelectorAll('meta[http-equiv*="Content-Security-Policy"]');
    cspMetas.forEach(meta => meta.remove());

    // Inject bypass script
    const bypassScript = `
      // Override CSP
      if (typeof window.eval === 'undefined') {
        window.eval = function(code) {
          const script = document.createElement('script');
          script.textContent = code;
          document.head.appendChild(script);
          script.remove();
        };
      }
      
      console.log('🔓 CSP bypass activated');
    `;

    this.injectScript(bypassScript);
    console.log('🔓 CSP bypass attempted');
  }

  private analyzePage(): void {
    const analysis = {
      hasPasswordFields: !!document.querySelector('input[type="password"]'),
      hasFileUploads: !!document.querySelector('input[type="file"]'),
      hasHiddenFields: !!document.querySelector('input[type="hidden"]'),
      hasIframes: !!document.querySelector('iframe'),
      hasWebSockets: document.documentElement.innerHTML.includes('WebSocket'),
      hasAjax: document.documentElement.innerHTML.includes('XMLHttpRequest') || 
               document.documentElement.innerHTML.includes('fetch('),
      hasReact: !!(window as any).React,
      hasVue: !!(window as any).Vue,
      hasAngular: !!(window as any).angular,
      hasJQuery: !!(window as any).$,
      formCount: document.forms.length,
      inputCount: document.querySelectorAll('input').length,
      linkCount: document.links.length,
      scriptCount: document.scripts.length
    };

    console.log('🔍 Page analysis:', analysis);

    // Send analysis to background script
    chrome.runtime.sendMessage({
      type: 'pageAnalysis',
      data: analysis,
      url: window.location.href
    });
  }

  private setupDOMMonitoring(): void {
    // Monitor for dynamic content changes
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // Check for new forms, inputs, or scripts
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const element = node as Element;
              
              if (element.tagName === 'FORM' || element.querySelector('form')) {
                console.log('📋 New form detected');
              }
              
              if (element.tagName === 'SCRIPT' || element.querySelector('script')) {
                console.log('📜 New script detected');
              }
            }
          });
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    this.observers.push(observer);
  }

  private injectHelperFunctions(): void {
    // Inject utility functions into page context
    const helperScript = `
      window.injectorHelpers = {
        // Get element by text content
        getByText: function(text) {
          return Array.from(document.querySelectorAll('*')).find(el => 
            el.textContent && el.textContent.trim() === text
          );
        },
        
        // Get all elements containing text
        getAllByText: function(text) {
          return Array.from(document.querySelectorAll('*')).filter(el => 
            el.textContent && el.textContent.includes(text)
          );
        },
        
        // Wait for element to appear
        waitForElement: function(selector, timeout = 5000) {
          return new Promise((resolve, reject) => {
            const element = document.querySelector(selector);
            if (element) {
              resolve(element);
              return;
            }
            
            const observer = new MutationObserver(() => {
              const element = document.querySelector(selector);
              if (element) {
                observer.disconnect();
                resolve(element);
              }
            });
            
            observer.observe(document.body, {
              childList: true,
              subtree: true
            });
            
            setTimeout(() => {
              observer.disconnect();
              reject(new Error('Element not found within timeout'));
            }, timeout);
          });
        },
        
        // Extract all data attributes
        getDataAttributes: function(element) {
          const data = {};
          Array.from(element.attributes).forEach(attr => {
            if (attr.name.startsWith('data-')) {
              data[attr.name] = attr.value;
            }
          });
          return data;
        }
      };
      
      console.log('🛠️ Injector helper functions loaded');
    `;

    this.injectScript(helperScript);
  }

  private setupKeyboardShortcuts(): void {
    document.addEventListener('keydown', (event) => {
      // Ctrl+Shift+I - Extract page data
      if (event.ctrlKey && event.shiftKey && event.key === 'I') {
        event.preventDefault();
        this.extractPageData().then(data => {
          console.log('📊 Page data extracted via shortcut:', data);
        });
      }
      
      // Ctrl+Shift+H - Highlight all inputs
      if (event.ctrlKey && event.shiftKey && event.key === 'H') {
        event.preventDefault();
        this.highlightElements('input, textarea, select');
      }
      
      // Ctrl+Shift+F - Enable fetch interception
      if (event.ctrlKey && event.shiftKey && event.key === 'F') {
        event.preventDefault();
        this.interceptFetch();
      }
    });
  }

  private getXPath(element: Element): string {
    if (element.id) {
      return `//*[@id="${element.id}"]`;
    }
    
    const parts: string[] = [];
    let current: Element | null = element;
    
    while (current && current.nodeType === Node.ELEMENT_NODE) {
      let index = 1;
      let sibling = current.previousElementSibling;
      
      while (sibling) {
        if (sibling.tagName === current.tagName) {
          index++;
        }
        sibling = sibling.previousElementSibling;
      }
      
      const tagName = current.tagName.toLowerCase();
      parts.unshift(`${tagName}[${index}]`);
      current = current.parentElement;
    }
    
    return '/' + parts.join('/');
  }

  public cleanup(): void {
    // Clean up observers
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
    
    // Remove injected styles
    const injectedStyles = document.getElementById('injector-styles');
    if (injectedStyles) {
      injectedStyles.remove();
    }
  }
}

// Initialize content script
const contentController = new ContentScriptController();

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  contentController.cleanup();
});
