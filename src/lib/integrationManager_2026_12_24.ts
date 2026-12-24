export interface ExternalFeedConfig {
  endpoint: string;
  timeoutMs: number;
  retryAttempts: number;
  headers?: Record<string, string>;
}

export interface IntegrationState<T> {
  data: T | null;
  isConnected: boolean;
  lastSyncedAt: string | null;
  error: string | null;
}

export class IntegrationManager<T> {
  private state: IntegrationState<T>;
  private config: ExternalFeedConfig;
  private intervalId: NodeJS.Timeout | null = null;

  constructor(config: ExternalFeedConfig) {
    this.config = config;
    this.state = {
      data: null,
      isConnected: false,
      lastSyncedAt: null,
      error: null,
    };
  }

  public async fetchExternalData(): Promise<T> {
    let attempts = 0;
    while (attempts < this.config.retryAttempts) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);

        const response = await fetch(this.config.endpoint, {
          headers: this.config.headers,
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const payload: T = await response.json();
        this.state.data = payload;
        this.state.isConnected = true;
        this.state.lastSyncedAt = new Date().toISOString();
        this.state.error = null;
        return payload;
      } catch (err: any) {
        attempts++;
        this.state.error = err.message || 'Unknown network error';
        if (attempts >= this.config.retryAttempts) {
          this.state.isConnected = false;
          throw new Error(`Failed to fetch after ${attempts} attempts: ${this.state.error}`);
        }
      }
    }
    throw new Error('Unexpected execution flow in fetchExternalData');
  }

  public startPolling(intervalMs: number, onUpdate?: (data: T) => void): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    this.intervalId = setInterval(async () => {
      try {
        const data = await this.fetchExternalData();
        if (onUpdate) {
          onUpdate(data);
        }
      } catch {
        // Error is handled inside fetchExternalData state updates
      }
    }, intervalMs);
  }

  public stopPolling(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public getState(): Readonly<IntegrationState<T>> {
    return Object.freeze({ ...this.state });
  }
}
