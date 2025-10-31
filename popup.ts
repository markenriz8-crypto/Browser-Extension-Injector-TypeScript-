/**
 * Popup script for Browser Extension Injector
 * Handles UI interactions and communication with background script
 */

class PopupController {
  private currentTab: chrome.tabs.Tab | null = null;
  private networkRequests: any[] = [];
  private logs: string[] = [];

  constructor() {
    this.initialize();
  }

  private async initialize(): Promise<void> {
    // Get current active tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    this.currentTab = tabs[0];

    // Setup event listeners
    this.setupEventListeners();
    
    // Load settings
    await this.loadSettings();
    
    // Update stats
    this.updateStats();
    
    // Setup tab switching
    this.setupTabs();

    console.log('🎛️ Popup initialized for tab:', this.currentTab?.url);
  }

  private setupEventListeners(): void {
    // Quick Actions
    document.getElementById('extractData')?.addEventListener('click', () => this.extractData());
    document.getElementById('highlightInputs')?.addEventListener('click', () => this.highlightInputs());
    document.getElementById('bypassCSP')?.addEventListener('click', () => this.bypassCSP());
    document.getElementById('interceptFetch')?.addEventListener('click', () => this.interceptFetch());

    // Network Tab
    document.getElementById('startInterception')?.addEventListener('click', () => this.startInterception());
    document.getElementById('stopInterception')?.addEventListener('click', () => this.stopInterception());
    document.getElementById('clearRequests')?.addEventListener('click', () => this.clearRequests());

    // Inject Tab
    document.getElementById('injectScript')?.addEventListener('click', () => this.injectScript());
    document.getElementById('highlightElements')?.addEventListener('click', () => this.highlightElements());
    document.getElementById('clickElement')?.addEventListener('click', () => this.clickElement());
    document.getElementById('fillForm')?.addEventListener('click', () => this.fillForm());

    // Logs Tab
    document.getElementById('clearLogs')?.addEventListener('click', () => this.clearLogs());
    document.getElementById('exportLogs')?.addEventListener('click', () => this.exportLogs());

    // Settings
    document.getElementById('autoIntercept')?.addEventListener('change', (e) => 
      this.saveSetting('autoIntercept', (e.target as HTMLInputElement).checked));
    document.getElementById('autoInject')?.addEventListener('change', (e) => 
      this.saveSetting('autoInject', (e.target as HTMLInputElement).checked));

    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message) => {
      this.handleBackgroundMessage(message);
    });
  }

  private setupTabs(): void {
    const tabs = document.querySelectorAll('.tab');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const targetTab = tab.getAttribute('data-tab');
        
        // Remove active class from all tabs and contents
        tabs.forEach(t => t.classList.remove('active'));
        contents.forEach(c => c.classList.remove('active'));
        
        // Add active class to clicked tab and corresponding content
        tab.classList.add('active');
        document.getElementById(targetTab!)?.classList.add('active');
      });
    });
  }

  private async extractData(): Promise<void> {
    if (!this.currentTab?.id) return;

    try {
      const response = await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'extractData'
      });

      this.addLog('info', 'Data extraction completed');
      console.log('📊 Extracted data:', response);
      
      // Show data in a new tab or download
      this.downloadData(response, 'page-data.json');
      
    } catch (error) {
      this.addLog('error', `Data extraction failed: ${error}`);
    }
  }

  private async highlightInputs(): Promise<void> {
    if (!this.currentTab?.id) return;

    try {
      await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'highlightElements',
        selector: 'input, textarea, select'
      });

      this.addLog('info', 'Input elements highlighted');
    } catch (error) {
      this.addLog('error', `Highlighting failed: ${error}`);
    }
  }

  private async bypassCSP(): Promise<void> {
    if (!this.currentTab?.id) return;

    try {
      await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'bypassCSP'
      });

      this.addLog('info', 'CSP bypass attempted');
    } catch (error) {
      this.addLog('error', `CSP bypass failed: ${error}`);
    }
  }

  private async interceptFetch(): Promise<void> {
    if (!this.currentTab?.id) return;

    try {
      await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'interceptFetch'
      });

      this.addLog('info', 'Fetch interception enabled');
    } catch (error) {
      this.addLog('error', `Fetch interception failed: ${error}`);
    }
  }

  private async startInterception(): Promise<void> {
    try {
      await chrome.runtime.sendMessage({
        type: 'startInterception'
      });

      this.addLog('info', 'Network interception started');
      this.updateButton('startInterception', 'active');
    } catch (error) {
      this.addLog('error', `Failed to start interception: ${error}`);
    }
  }

  private async stopInterception(): Promise<void> {
    try {
      await chrome.runtime.sendMessage({
        type: 'stopInterception'
      });

      this.addLog('info', 'Network interception stopped');
      this.updateButton('startInterception', '');
    } catch (error) {
      this.addLog('error', `Failed to stop interception: ${error}`);
    }
  }

  private async clearRequests(): Promise<void> {
    try {
      await chrome.runtime.sendMessage({
        type: 'clearNetworkRequests'
      });

      this.networkRequests = [];
      this.updateNetworkLog();
      this.addLog('info', 'Network requests cleared');
    } catch (error) {
      this.addLog('error', `Failed to clear requests: ${error}`);
    }
  }

  private async injectScript(): Promise<void> {
    if (!this.currentTab?.id) return;

    const scriptTextarea = document.getElementById('customScript') as HTMLTextAreaElement;
    const script = scriptTextarea?.value;

    if (!script) {
      this.addLog('warn', 'No script provided');
      return;
    }

    try {
      await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'injectScript',
        script: script
      });

      this.addLog('info', 'Custom script injected');
    } catch (error) {
      this.addLog('error', `Script injection failed: ${error}`);
    }
  }

  private async highlightElements(): Promise<void> {
    if (!this.currentTab?.id) return;

    const selectorInput = document.getElementById('elementSelector') as HTMLInputElement;
    const selector = selectorInput?.value;

    if (!selector) {
      this.addLog('warn', 'No selector provided');
      return;
    }

    try {
      await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'highlightElements',
        selector: selector
      });

      this.addLog('info', `Elements highlighted: ${selector}`);
    } catch (error) {
      this.addLog('error', `Element highlighting failed: ${error}`);
    }
  }

  private async clickElement(): Promise<void> {
    if (!this.currentTab?.id) return;

    const selectorInput = document.getElementById('elementSelector') as HTMLInputElement;
    const selector = selectorInput?.value;

    if (!selector) {
      this.addLog('warn', 'No selector provided');
      return;
    }

    try {
      await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'clickElement',
        selector: selector
      });

      this.addLog('info', `Element clicked: ${selector}`);
    } catch (error) {
      this.addLog('error', `Element click failed: ${error}`);
    }
  }

  private async fillForm(): Promise<void> {
    if (!this.currentTab?.id) return;

    const formDataTextarea = document.getElementById('formData') as HTMLTextAreaElement;
    const formDataText = formDataTextarea?.value;

    if (!formDataText) {
      this.addLog('warn', 'No form data provided');
      return;
    }

    try {
      const formData = JSON.parse(formDataText);
      
      await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'fillForm',
        data: formData
      });

      this.addLog('info', 'Form filled successfully');
    } catch (error) {
      this.addLog('error', `Form filling failed: ${error}`);
    }
  }

  private clearLogs(): void {
    this.logs = [];
    this.updateActivityLog();
    this.addLog('info', 'Logs cleared');
  }

  private exportLogs(): void {
    const logsText = this.logs.join('\n');
    this.downloadData(logsText, 'extension-logs.txt');
    this.addLog('info', 'Logs exported');
  }

  private async loadSettings(): Promise<void> {
    const settings = await chrome.storage.sync.get(['autoIntercept', 'autoInject']);
    
    const autoInterceptCheckbox = document.getElementById('autoIntercept') as HTMLInputElement;
    const autoInjectCheckbox = document.getElementById('autoInject') as HTMLInputElement;
    
    if (autoInterceptCheckbox) autoInterceptCheckbox.checked = settings.autoIntercept || false;
    if (autoInjectCheckbox) autoInjectCheckbox.checked = settings.autoInject || false;
  }

  private async saveSetting(key: string, value: boolean): Promise<void> {
    await chrome.storage.sync.set({ [key]: value });
    this.addLog('info', `Setting saved: ${key} = ${value}`);
  }

  private async updateStats(): Promise<void> {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'getNetworkRequests'
      });

      const requestCount = response?.requests?.length || 0;
      const scriptCount = this.currentTab ? await this.getScriptCount() : 0;

      const requestCountEl = document.getElementById('requestCount');
      const scriptCountEl = document.getElementById('scriptCount');

      if (requestCountEl) requestCountEl.textContent = requestCount.toString();
      if (scriptCountEl) scriptCountEl.textContent = scriptCount.toString();

    } catch (error) {
      console.warn('Failed to update stats:', error);
    }
  }

  private async getScriptCount(): Promise<number> {
    if (!this.currentTab?.id) return 0;

    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: this.currentTab.id },
        func: () => document.scripts.length
      });

      return results[0]?.result || 0;
    } catch {
      return 0;
    }
  }

  private handleBackgroundMessage(message: any): void {
    switch (message.type) {
      case 'networkRequest':
        this.networkRequests.push(message.data);
        this.updateNetworkLog();
        this.updateStats();
        break;
        
      case 'pageAnalysis':
        this.addLog('info', `Page analyzed: ${message.data.formCount} forms, ${message.data.inputCount} inputs`);
        break;
        
      default:
        console.log('Unknown message from background:', message);
    }
  }

  private updateNetworkLog(): void {
    const networkLog = document.getElementById('networkLog');
    if (!networkLog) return;

    networkLog.innerHTML = '';
    
    this.networkRequests.slice(-10).forEach(request => {
      const entry = document.createElement('div');
      entry.className = 'log-entry info';
      entry.textContent = `${request.method} ${request.url}`;
      networkLog.appendChild(entry);
    });

    if (this.networkRequests.length === 0) {
      const entry = document.createElement('div');
      entry.className = 'log-entry info';
      entry.textContent = 'No requests captured yet...';
      networkLog.appendChild(entry);
    }
  }

  private updateActivityLog(): void {
    const activityLog = document.getElementById('activityLog');
    if (!activityLog) return;

    activityLog.innerHTML = '';
    
    this.logs.slice(-20).forEach(log => {
      const entry = document.createElement('div');
      entry.className = `log-entry ${this.getLogLevel(log)}`;
      entry.textContent = log;
      activityLog.appendChild(entry);
    });
  }

  private addLog(level: 'info' | 'warn' | 'error', message: string): void {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
    
    this.logs.push(logEntry);
    this.updateActivityLog();
    
    // Scroll to bottom
    const activityLog = document.getElementById('activityLog');
    if (activityLog) {
      activityLog.scrollTop = activityLog.scrollHeight;
    }
  }

  private getLogLevel(log: string): string {
    if (log.includes('[ERROR]')) return 'error';
    if (log.includes('[WARN]')) return 'warn';
    return 'info';
  }

  private updateButton(buttonId: string, className: string): void {
    const button = document.getElementById(buttonId);
    if (button) {
      button.className = className ? `btn ${className}` : 'btn';
    }
  }

  private downloadData(data: any, filename: string): void {
    const content = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    
    URL.revokeObjectURL(url);
  }
}

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});
