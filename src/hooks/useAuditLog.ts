import { useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

/**
 * Audit log entry interface
 */
interface AuditLogEntry {
  action: string;
  resource_type?:  string;
  resource_id?:  string;
  changes?: Record<string, any>;
  details?: Record<string, any>;
  status?: "success" | "failure";
}

/**
 * useAuditLog Hook
 * 
 * Provides audit logging capabilities for tracking user actions and system events.
 * Integrates with Supabase for persistence. 
 * 
 * Enterprise-grade audit logging for compliance and debugging.
 */
export const useAuditLog = () => {
  const { user } = useAuth();

  const logAudit = useCallback(
    async (action: string, data?: Record<string, any>) => {
      try {
        if (!user?. id) {
          console.warn("Cannot log audit:  user not authenticated");
          return;
        }

        const auditEntry: AuditLogEntry & { user_id: string; ip_address?: string } = {
          user_id: user.id,
          action,
          details: data,
          timestamp: new Date().toISOString(),
        };

        // Try to get IP address
        try {
          const ipResponse = await fetch("https://api.ipify.org? format=json");
          const ipData = await ipResponse.json();
          auditEntry.ip_address = ipData. ip;
        } catch {
          // IP address is optional
        }

        // Send to Supabase
        const { error } = await supabase. from("audit_logs").insert([auditEntry]);

        if (error) {
          console.error("Failed to log audit:", error);
        }

        // Console log in development
        if (process.env.NODE_ENV === "development") {
          console.log(`[Audit] ${action}`, data);
        }
      } catch (error) {
        console.error("Error in audit logging:", error);
      }
    },
    [user?. id]
  );

  return {
    logAudit,
  };
};