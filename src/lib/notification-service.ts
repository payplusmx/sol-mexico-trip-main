// src/lib/notification-service.ts
import { supabase } from "@/integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

export interface Notification {
  id: string;
  user_id: string;
  type:  string;
  title: string;
  message: string;
  data?:  any;
  read: boolean;
  read_at?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  created_at: string;
}

class NotificationService {
  private channel: RealtimeChannel | null = null;
  private currentUserId: string | null = null;
  private notificationAudio: HTMLAudioElement | null = null;

  public onNotification: ((notification:  Notification) => void) | null = null;
  public onNotificationUpdate: ((notification: Notification) => void) | null = null;

  constructor() {
    // Initialize notification sound
    if (typeof window !== 'undefined') {
      this.notificationAudio = new Audio();
      // Create a simple beep sound using data URI
      const beep = this.createBeepSound();
      this.notificationAudio.src = beep;
      this.notificationAudio.volume = 0.5;
    }
  }

  private createBeepSound(): string {
    // Simple 440Hz beep
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const duration = 0.3;
    const frequency = 440;
    const sampleRate = audioContext.sampleRate;
    const numSamples = duration * sampleRate;
    const buffer = audioContext.createBuffer(1, numSamples, sampleRate);
    const channelData = buffer.getChannelData(0);

    for (let i = 0; i < numSamples; i++) {
      channelData[i] = Math.sin(2 * Math.PI * frequency * i / sampleRate) * 0.3;
    }

    // Convert to WAV blob
    const wavBlob = this.bufferToWave(buffer, numSamples);
    return URL.createObjectURL(wavBlob);
  }

  private bufferToWave(abuffer: AudioBuffer, len: number): Blob {
    const numOfChan = abuffer.numberOfChannels;
    const length = len * numOfChan * 2 + 44;
    const buffer = new ArrayBuffer(length);
    const view = new DataView(buffer);
    let pos = 0;

    const setUint16 = (data: number) => {
      view.setUint16(pos, data, true);
      pos += 2;
    };
    const setUint32 = (data: number) => {
      view.setUint32(pos, data, true);
      pos += 4;
    };

    setUint32(0x46464952);
    setUint32(length - 8);
    setUint32(0x45564157);
    setUint32(0x20746d66);
    setUint32(16);
    setUint16(1);
    setUint16(numOfChan);
    setUint32(abuffer.sampleRate);
    setUint32(abuffer.sampleRate * 2 * numOfChan);
    setUint16(numOfChan * 2);
    setUint16(16);
    setUint32(0x61746164);
    setUint32(length - pos - 4);

    const channels = [];
    for (let i = 0; i < abuffer.numberOfChannels; i++) {
      channels.push(abuffer.getChannelData(i));
    }

    let offset = 0;
    while (pos < length) {
      for (let i = 0; i < numOfChan; i++) {
        const sample = Math.max(-1, Math.min(1, channels[i][offset]));
        view.setInt16(pos, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        pos += 2;
      }
      offset++;
    }

    return new Blob([buffer], { type: "audio/wav" });
  }

  async initialize(userId: string) {
    if (this.currentUserId === userId && this.channel) {
      console.log('[notifications] ✅ Already subscribed');
      return;
    }

    this.currentUserId = userId;

    if (this.channel) {
      await this.unsubscribe();
    }

    console.log('[notifications] 📡 Subscribing to realtime notifications for:', userId);

    this.channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          console.log('[notifications] 🔔 New notification:', payload.new);
          const notification = payload.new as Notification;
          this.onNotification?.(notification);
          this.playNotificationSound();
          this.showBrowserNotification(notification);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          console.log('[notifications] 🔄 Notification updated:', payload.new);
          this.onNotificationUpdate?.(payload.new as Notification);
        }
      )
      .subscribe((status) => {
        console.log('[notifications] Subscription status:', status);
      });
  }

  async unsubscribe() {
    if (this.channel) {
      console.log('[notifications] 🔕 Unsubscribing from notifications');
      await this.channel.unsubscribe();
      this.channel = null;
    }
    this.currentUserId = null;
  }

  async getNotifications(userId: string, limit = 50): Promise<Notification[]> {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('[notifications] Failed to fetch:', error);
      return [];
    }

    return data as Notification[];
  }

  async getUnreadCount(userId: string): Promise<number> {
    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('read', false);

    if (error) {
      console.error('[notifications] Failed to get unread count:', error);
      return 0;
    }

    return count || 0;
  }

  async markAsRead(notificationId: string): Promise<boolean> {
    const { error } = await supabase
      . from('notifications')
      .update({ 
        read: true, 
        read_at: new Date().toISOString() 
      })
      .eq('id', notificationId);

    if (error) {
      console.error('[notifications] Failed to mark as read:', error);
      return false;
    }

    console.log('[notifications] ✅ Marked as read:', notificationId);
    return true;
  }

  async markAllAsRead(userId: string): Promise<boolean> {
    const { error } = await supabase
      .from('notifications')
      .update({ 
        read: true, 
        read_at:  new Date().toISOString() 
      })
      .eq('user_id', userId)
      .eq('read', false);

    if (error) {
      console.error('[notifications] Failed to mark all as read:', error);
      return false;
    }

    console.log('[notifications] ✅ Marked all as read');
    return true;
  }

  async deleteNotification(notificationId: string): Promise<boolean> {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId);

    if (error) {
      console.error('[notifications] Failed to delete:', error);
      return false;
    }

    console.log('[notifications] 🗑️ Deleted notification:', notificationId);
    return true;
  }

  async createNotification(
    userId: string,
    type: string,
    title: string,
    message: string,
    data?: any,
    priority: 'low' | 'normal' | 'high' | 'urgent' = 'normal'
  ): Promise<Notification | null> {
    const { data: notification, error } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        type,
        title,
        message,
        data,
        priority,
        read: false
      })
      .select()
      .single();

    if (error) {
      console.error('[notifications] Failed to create:', error);
      return null;
    }

    return notification as Notification;
  }

  private playNotificationSound() {
    if (this.notificationAudio) {
      this.notificationAudio.currentTime = 0;
      this.notificationAudio.play().catch(() => {
        console.log('[notifications] 🔇 Sound autoplay blocked');
      });
    }
  }

  private async showBrowserNotification(notification:  Notification) {
    if (! ('Notification' in window)) {
      return;
    }

    if (Notification.permission === 'granted') {
      new Notification(notification.title, {
        body: notification.message,
        icon: '/logo.png',
        badge: '/logo.png',
        tag: notification.id,
        requireInteraction: notification.priority === 'urgent'
      });
    } else if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        this.showBrowserNotification(notification);
      }
    }
  }

  async requestNotificationPermission(): Promise<boolean> {
    if (! ('Notification' in window)) {
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }

    return false;
  }
}

export const notificationService = new NotificationService();
export default notificationService;