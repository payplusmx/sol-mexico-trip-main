import { useCallback } from "react";

/**
 * Analytics event data interface
 */
interface AnalyticsEvent {
  [key: string]: string | number | boolean | object | undefined;
}

/**
 * useAnalytics Hook
 * 
 * Provides event tracking capabilities for analytics. 
 * Integrates with services like Google Analytics, Mixpanel, or custom analytics. 
 * 
 * Enterprise-grade analytics tracking for production applications.
 */
export const useAnalytics = () => {
  const trackEvent = useCallback((eventName: string, data?: AnalyticsEvent) => {
    try {
      // Google Analytics
      if (typeof window !== "undefined" && (window as any).gtag) {
        (window as any).gtag("event", eventName, data);
      }

      // Mixpanel
      if (typeof window !== "undefined" && (window as any).mixpanel) {
        (window as any).mixpanel.track(eventName, data);
      }

      // Custom analytics service
      if (typeof window !== "undefined" && (window as any).__analyticsQueue) {
        (window as any).__analyticsQueue.push({
          type: "event",
          name: eventName,
          data,
          timestamp: new Date().toISOString(),
        });
      }

      // Console log in development
      if (process.env.NODE_ENV === "development") {
        console.log(`[Analytics] ${eventName}`, data);
      }
    } catch (error) {
      console.error("Failed to track analytics event:", error);
    }
  }, []);

  const trackPageView = useCallback((pageName: string, properties?: AnalyticsEvent) => {
    trackEvent("page_view", {
      page_name: pageName,
      ... properties,
    });
  }, [trackEvent]);

  const trackError = useCallback(
    (errorName: string, error: Error, context?: AnalyticsEvent) => {
      trackEvent("error", {
        error_name: errorName,
        error_message: error.message,
        error_stack: error.stack,
        ... context,
      });
    },
    [trackEvent]
  );

  return {
    trackEvent,
    trackPageView,
    trackError,
  };
};