import { useEffect, useState } from 'react';
import { notificationService, type Notification } from '@/lib/notification-service';
import { supabase } from '@/integrations/supabase/client';

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let userId: string | null = null;

    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      userId = user.id;

      // Subscribe to realtime
      await notificationService.initialize(userId);

      // Load initial data
      const data = await notificationService.getNotifications(userId);
      setNotifications(data);

      const count = await notificationService.getUnreadCount(userId);
      setUnreadCount(count);

      setLoading(false);

      // Handle new notifications
      notificationService.onNotification = (notification) => {
        setNotifications(prev => [notification, ...prev]);
        setUnreadCount(prev => prev + 1);
      };

      // Handle updates
      notificationService.onNotificationUpdate = (notification) => {
        setNotifications(prev =>
          prev.map(n => (n.id === notification.id ? notification : n))
        );
        if (notification.read) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
      };

      // Request browser permission
      await notificationService.requestNotificationPermission();
    };

    init();

    return () => {
      notificationService.unsubscribe();
    };
  }, []);

  const markAsRead = async (id: string) => {
    await notificationService.markAsRead(id);
  };

  const markAllAsRead = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await notificationService.markAllAsRead(user.id);
    }
  };

  const deleteNotification = async (id: string) => {
    await notificationService.deleteNotification(id);
    setNotifications(prev => prev. filter(n => n.id !== id));
  };

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification
  };
}