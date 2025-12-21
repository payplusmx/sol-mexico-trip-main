import React, { useState, useRef, useCallback, useEffect } from 'react';
import { cn } from '@/lib/utils';
import {
  Send,
  Smile,
  Paperclip,
  Image,
  Mic,
  MicOff,
  X,
  DollarSign,
  Lock,
  Reply,
  Camera,
  Film,
  FileText,
  Loader2,
  Square,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Message } from '@/hooks/chat';
import { supabase } from '@/integrations/supabase/client';

interface MessageInputProps {
  onSend: (content: string, options?:  SendOptions) => void;
  onTyping?: () => void;
  onStopTyping?: () => void;
  replyingTo?: Message | null;
  onCancelReply?: () => void;
  disabled?: boolean;
  placeholder?: string;
  onOpenPaidModal?: () => void;
  className?: string;
}

interface SendOptions {
  type?: 'text' | 'image' | 'video' | 'audio' | 'file' | 'voice_note';
  media_url?: string;
  media_type?: string;
  media_size?: number;
  media_duration?: number;
  media_thumbnail_url?: string;
  reply_to_id?: string;
  is_paid?: boolean;
  price?: number;
}

const EMOJI_LIST = [
  'ðŸ˜€', 'ðŸ˜‚', 'ðŸ¥°', 'ðŸ˜', 'ðŸ˜˜', 'ðŸ˜œ', 'ðŸ˜Ž', 'ðŸ¥³',
  'ðŸ˜¢', 'ðŸ˜¡', 'ðŸ¤”', 'ðŸ¤—', 'ðŸ™„', 'ðŸ˜´', 'ðŸ¤®', 'ðŸ’€',
  'â¤ï¸', 'ðŸ”¥', 'ðŸ’¯', 'ðŸ‘', 'ðŸ‘Ž', 'ðŸ™Œ', 'ðŸ‘', 'ðŸ’ª',
  'ðŸŽ‰', 'ðŸŽŠ', 'ðŸ’•', 'âœ¨', 'ðŸŒŸ', 'ðŸ’–', 'ðŸ’—', 'ðŸ’˜',
];

export function MessageInput({
  onSend,
  onTyping,
  onStopTyping,
  replyingTo,
  onCancelReply,
  disabled,
  placeholder = 'Type a message...',
  onOpenPaidModal,
  className,
}: MessageInputProps) {
  const [message, setMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioPlayerRef = useRef<HTMLAudioElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        150
      )}px`;
    }
  }, [message]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setMessage(e.target.value);
      onTyping?.();
    },
    [onTyping]
  );

  const handleBlur = useCallback(() => {
    onStopTyping?.();
  }, [onStopTyping]);

  const uploadFile = async (file: File): Promise<string | null> => {
    try {
      const { data:  { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      // Simple upload without progress (Supabase JS client doesn't support onUploadProgress)
      const { error:  uploadError } = await supabase.storage
        .from('chat-media')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('chat-media')
        .getPublicUrl(fileName);

      return data.publicUrl;
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Failed to upload file.Please try again.');
      return null;
    }
  };

  const generateVideoThumbnail = (videoUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.src = videoUrl;
      video.currentTime = 1;
      
      video.onloadeddata = () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(video, 0, 0);
        
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
    });
  };

  const handleSend = useCallback(async () => {
    if (!message.trim() && attachments.length === 0) return;

    setIsUploading(true);

    try {
      const options: SendOptions = {};

      if (replyingTo) {
        options.reply_to_id = replyingTo.id;
      }

      if (attachments.length > 0) {
        const file = attachments[0];
        const mediaUrl = await uploadFile(file);

        if (mediaUrl) {
          options.media_url = mediaUrl;
          options.media_size = file.size;

          if (file.type.startsWith('image/')) {
            options.type = 'image';
            options.media_type = 'image';
          } else if (file.type.startsWith('video/')) {
            options.type = 'video';
            options.media_type = 'video';
            
            const videoUrl = URL.createObjectURL(file);
            const thumbnail = await generateVideoThumbnail(videoUrl);
            options.media_thumbnail_url = thumbnail;
          } else {
            options.type = 'file';
            options.media_type = 'file';
          }
        }
      }

      onSend(message.trim(), options);
      setMessage('');
      setAttachments([]);
      onCancelReply?.();
      onStopTyping?.();

      textareaRef.current?.focus();
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsUploading(false);
    }
  }, [message, attachments, replyingTo, onSend, onCancelReply, onStopTyping]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && ! e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  const handleEmojiSelect = useCallback((emoji: string) => {
    setMessage((prev) => prev + emoji);
    setShowEmojiPicker(false);
    textareaRef.current?.focus();
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      
      for (const file of files) {
        if (file.type.startsWith('video/') && file.size > 50 * 1024 * 1024) {
          alert('Video file too large (max 50MB)');
          continue;
        }
        if (file.size > 10 * 1024 * 1024 && ! file.type.startsWith('video/')) {
          alert('File too large (max 10MB)');
          continue;
        }
      }
      
      setAttachments((prev) => [...prev, ...files]);
    },
    []
  );

  const removeAttachment = useCallback((index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(blob);
        setRecordedAudio(audioUrl);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Failed to start recording:', err);
      alert('Failed to access microphone.Please check permissions.');
    }
  }, []);

  const handleStopRecording = useCallback(() => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    setIsRecording(false);
  }, []);

  const handleCancelRecording = useCallback(() => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stream
        .getTracks()
        .forEach((track) => track.stop());
      mediaRecorderRef.current = null;
    }
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    setIsRecording(false);
    setRecordingTime(0);
    audioChunksRef.current = [];
  }, []);

  const handleSendVoiceNote = useCallback(async () => {
    if (!recordedAudio) return;

    try {
      setIsUploading(true);
      
      const response = await fetch(recordedAudio);
      const blob = await response.blob();
      const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const fileName = `voice-notes/${user.id}/${Date.now()}-${file.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('chat-media')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data:  urlData } = supabase.storage
        .from('chat-media')
        .getPublicUrl(fileName);

      await onSend('', {
        type: 'voice_note',
        media_url: urlData.publicUrl,
        media_type: 'audio/webm',
        media_duration: recordingTime,
      });

      setRecordedAudio(null);
      setRecordingTime(0);
      
    } catch (error) {
      console.error('Failed to send voice note:', error);
      alert('Failed to send voice note.Please try again.');
    } finally {
      setIsUploading(false);
    }
  }, [recordedAudio, recordingTime, onSend]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={cn('border-t bg-background p-4', className)}>
      {replyingTo && (
        <div className="mb-3 flex items-center gap-2 rounded-lg bg-muted p-3">
          <Reply className="h-4 w-4 text-muted-foreground" />
          <div className="flex-1 text-sm">
            <p className="font-medium">Replying to {replyingTo.sender_id}</p>
            <p className="text-muted-foreground line-clamp-1">
              {replyingTo.encrypted_content}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onCancelReply}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {attachments.length > 0 && (
        <div className="mb-3 flex gap-2 overflow-x-auto pb-2">
          {attachments.map((file, index) => (
            <div
              key={index}
              className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-muted group"
            >
              {file.type.startsWith('image/') ? (
                <img
                  src={URL.createObjectURL(file)}
                  alt={file.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <FileText className="h-8 w-8 text-muted-foreground" />
                </div>
              )}
              <Button
                variant="destructive"
                size="icon"
                className="absolute right-1 top-1 h-6 w-6 opacity-0 group-hover: opacity-100 transition-opacity"
                onClick={() => removeAttachment(index)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {isRecording && (
        <div className="mb-3 flex items-center gap-3 rounded-lg bg-red-50 dark:bg-red-950 p-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500 animate-pulse">
            <Mic className="h-4 w-4 text-white" />
          </div>
          <span className="flex-1 font-medium text-red-600 dark:text-red-400">
            Recording...  {formatTime(recordingTime)}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCancelRecording}
            className="text-red-600 hover:text-red-700 dark:text-red-400"
          >
            <X className="w-4 h-4 mr-1" />
            Cancel
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleStopRecording}
            className="bg-red-500 hover:bg-red-600"
          >
            <Square className="w-4 h-4 mr-1" />
            Stop
          </Button>
        </div>
      )}

      {recordedAudio && ! isRecording && (
        <div className="mb-3 flex items-center gap-2 rounded-lg bg-blue-50 dark:bg-blue-950 p-3">
          <audio ref={audioPlayerRef} src={recordedAudio} controls className="flex-1" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setRecordedAudio(null);
              setRecordingTime(0);
              if (audioPlayerRef.current) {
                audioPlayerRef.current.src = '';
              }
            }}
            className="text-gray-600 hover:text-gray-900 dark:text-gray-400"
          >
            <Trash2 className="w-4 h-4 mr-1" />
            Delete
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleSendVoiceNote}
            disabled={isUploading}
            className="bg-gradient-to-r from-pink-500 to-cyan-500 text-white"
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 mr-1 animate-spin" />
            ) : (
              <Send className="w-4 h-4 mr-1" />
            )}
            Send
          </Button>
        </div>
      )}

      {isUploading && (
        <div className="mb-3">
          <div className="h-1 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-pink-500 to-cyan-500 animate-pulse w-full" />
          </div>
          <p className="text-xs text-muted-foreground mt-1">Uploading...</p>
        </div>
      )}

      <div className="flex items-end gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              disabled={disabled || isRecording || isUploading}
            >
              <Paperclip className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
              <Image className="mr-2 h-4 w-4 text-pink-500" />
              Photo
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => fileInputRef.current?. click()}>
              <Film className="mr-2 h-4 w-4 text-cyan-500" />
              Video
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => fileInputRef.current?. click()}>
              <FileText className="mr-2 h-4 w-4 text-purple-500" />
              File
            </DropdownMenuItem>
            {onOpenPaidModal && (
              <DropdownMenuItem onClick={onOpenPaidModal}>
                <Lock className="mr-2 h-4 w-4 text-yellow-500" />
                Paid Content
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,. pdf,. doc,.docx"
          className="hidden"
          onChange={handleFileSelect}
        />

        <div className="relative flex-1">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            placeholder={placeholder}
            disabled={disabled || isRecording || isUploading}
            className="max-h-[150px] min-h-[44px] resize-none pr-10"
            rows={1}
          />

          <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="absolute bottom-1 right-1 h-8 w-8"
                disabled={disabled || isRecording}
              >
                <Smile className="h-5 w-5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64" align="end">
              <div className="grid grid-cols-8 gap-2">
                {EMOJI_LIST.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleEmojiSelect(emoji)}
                    className="rounded p-2 text-2xl hover:bg-muted transition-colors"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {! message.trim() && attachments.length === 0 && ! isRecording && ! recordedAudio && (
          <Button
            variant="ghost"
            size="icon"
            onClick={startRecording}
            disabled={disabled || isUploading}
          >
            <Mic className="h-5 w-5" />
          </Button>
        )}

        {(message.trim() || attachments.length > 0) && !isRecording && !recordedAudio && (
          <Button
            onClick={handleSend}
            disabled={disabled || isUploading || (! message.trim() && attachments.length === 0)}
            className="bg-gradient-to-r from-pink-500 to-cyan-500 hover:opacity-90"
          >
            {isUploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
