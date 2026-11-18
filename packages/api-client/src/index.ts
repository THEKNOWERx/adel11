import type { ApiResponseEnvelope, SystemHealthStatus } from '@med-rescue/shared-types';

export interface ApiClientConfig {
  baseUrl: string;
  authToken?: () => Promise<string | null> | string | null;
  timeoutMs?: number;
}

export class MedRescueApiClient {
  private readonly baseUrl: string;
  private readonly getAuthToken?: () => Promise<string | null> | string | null;
  private readonly timeoutMs: number;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.getAuthToken = config.authToken;
    this.timeoutMs = config.timeoutMs ?? 10000;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponseEnvelope<T>> {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const headers = new Headers(options.headers);

    headers.set('Content-Type', 'application/json');
    headers.set('Accept', 'application/json');

    if (this.getAuthToken) {
      const token = await this.getAuthToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      const json = (await response.json()) as ApiResponseEnvelope<T>;
      return json;
    } catch (err: unknown) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      return {
        success: false,
        data: null,
        error: {
          code: isAbort ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
          message: isAbort ? 'Emergency service request timed out' : 'Unable to connect to MED-RESCUE servers',
        },
        timestamp: new Date().toISOString(),
        correlationId: `client-${Date.now()}`,
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Check backend health status
   */
  public async getHealth(): Promise<ApiResponseEnvelope<SystemHealthStatus>> {
    return this.request<SystemHealthStatus>('/health');
  }
}
