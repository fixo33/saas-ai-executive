/**
 * Global type extensions for monitoring and development tools
 */

declare global {
  interface Window {
    // Document polling metrics for development monitoring
    __documentPollingMetrics?: {
      pollCount: number;
      startTime: number;
      lastPollTime: number | null;
    };

    // Development tools for accessing polling state
    __getDocumentPollingMetrics?: () => {
      totalPolls: number;
      durationMs: number;
      averagePollIntervalMs: number;
      isActive: boolean;
    } | null;
  }
}

// Initialize development helper function
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  window.__getDocumentPollingMetrics = () => {
    const metrics = window.__documentPollingMetrics;
    if (!metrics) return null;

    const now = Date.now();
    const durationMs = now - metrics.startTime;
    const averagePollIntervalMs = metrics.pollCount > 0 ? durationMs / metrics.pollCount : 0;

    return {
      totalPolls: metrics.pollCount,
      durationMs,
      averagePollIntervalMs,
      isActive: metrics.lastPollTime && (now - metrics.lastPollTime) < 5000, // Active if poll within last 5 seconds
    };
  };
}

export {};