import React, { useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import {
  DollarSign,
  Lock,
  Image,
  Film,
  FileText,
  Send,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

interface PaidMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (content: string, price: number, mediaFile?: File) => void;
  isLoading?: boolean;
  minPrice?:  number;
  maxPrice?: number;
  currency?: string;
}

const QUICK_PRICES = [5, 10, 25, 50, 100];

export function PaidMessageModal({
  isOpen,
  onClose,
  onSend,
  isLoading,
  minPrice = 1,
  maxPrice = 500,
  currency = 'USD',
}: PaidMessageModalProps) {
  const [content, setContent] = useState('');
  const [price, setPrice] = useState(10);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setMediaFile(file);
      
      // Create preview
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setMediaPreview(e.target?.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        setMediaPreview(null);
      }
    }
  };

  const removeMedia = () => {
    setMediaFile(null);
    setMediaPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSend = () => {
    if (!content.trim() && !mediaFile) return;
    onSend(content.trim(), price, mediaFile || undefined);
  };

  const resetState = () => {
    setContent('');
    setPrice(10);
    setMediaFile(null);
    setMediaPreview(null);
    setShowPreview(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const formatCurrency = (amount:  number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getMediaIcon = () => {
    if (! mediaFile) return null;
    if (mediaFile.type.startsWith('image/')) return <Image className="w-5 h-5" />;
    if (mediaFile.type.startsWith('video/')) return <Film className="w-5 h-5" />;
    return <FileText className="w-5 h-5" />;
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 flex items-center justify-center">
              <Lock className="w-6 h-6 text-white" />
            </div>
            <div>
              <DialogTitle className="text-xl flex items-center gap-2">
                Create Paid Content
                <Sparkles className="w-5 h-5 text-yellow-500" />
              </DialogTitle>
              <DialogDescription className="text-sm">
                Set a price for your exclusive content
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Price selection */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Set your price</Label>
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-500" />
                <span className="text-2xl font-bold bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent">
                  {formatCurrency(price)}
                </span>
              </div>
            </div>

            {/* Quick price buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              {QUICK_PRICES.map((p) => (
                <button
                  key={p}
                  onClick={() => setPrice(p)}
                  className={cn(
                    'px-4 py-2 rounded-full text-sm font-medium transition-all',
                    price === p
                      ? 'bg-gradient-to-r from-pink-500 to-cyan-500 text-white'
                      : 'bg-muted hover:bg-muted/80 text-foreground'
                  )}
                >
                  {formatCurrency(p)}
                </button>
              ))}
            </div>

            {/* Price slider */}
            <div className="px-2">
              <Slider
                value={[price]}
                onValueChange={(values) => setPrice(values[0])}
                min={minPrice}
                max={maxPrice}
                step={1}
                className="py-4"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{formatCurrency(minPrice)}</span>
                <span>{formatCurrency(maxPrice)}</span>
              </div>
            </div>

            {/* Custom price input */}
            <div className="flex items-center gap-2">
              <Label className="text-sm text-muted-foreground">Custom: </Label>
              <div className="relative flex-1 max-w-[120px]">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="number"
                  value={price}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || minPrice;
                    setPrice(Math.min(Math.max(val, minPrice), maxPrice));
                  }}
                  min={minPrice}
                  max={maxPrice}
                  className="pl-8"
                />
              </div>
            </div>
          </div>

          {/* Content input */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">
              Message or description (optional)
            </Label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Add a teaser message to entice your audience..."
              rows={3}
              className="resize-none"
            />
          </div>

          {/* Media attachment */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Attach media</Label>

            {mediaFile ? (
              <div className="relative rounded-lg overflow-hidden bg-muted">
                {/* Media preview */}
                {mediaPreview && mediaFile.type.startsWith('image/') && (
                  <div className="relative">
                    <img
                      src={showPreview ? mediaPreview : mediaPreview}
                      alt="Preview"
                      className={cn(
                        'w-full h-48 object-cover transition-all',
                        ! showPreview && 'blur-xl'
                      )}
                    />
                    {! showPreview && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <Lock className="w-8 h-8 text-white" />
                      </div>
                    )}
                  </div>
                )}

                {mediaPreview && mediaFile.type.startsWith('video/') && (
                  <div className="relative">
                    <video
                      src={showPreview ? mediaPreview : undefined}
                      className={cn(
                        'w-full h-48 object-cover',
                        !showPreview && 'blur-xl'
                      )}
                    />
                    {!showPreview && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <Lock className="w-8 h-8 text-white" />
                      </div>
                    )}
                  </div>
                )}

                {! mediaPreview && (
                  <div className="h-24 flex items-center justify-center gap-3">
                    {getMediaIcon()}
                    <span className="text-sm text-muted-foreground">
                      {mediaFile.name}
                    </span>
                  </div>
                )}

                {/* Actions */}
                <div className="absolute top-2 right-2 flex items-center gap-2">
                  {mediaPreview && (
                    <Button
                      variant="secondary"
                      size="icon"
                      className="w-8 h-8 bg-black/50 hover:bg-black/70"
                      onClick={() => setShowPreview(! showPreview)}
                    >
                      {showPreview ? (
                        <EyeOff className="w-4 h-4 text-white" />
                      ) : (
                        <Eye className="w-4 h-4 text-white" />
                      )}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="icon"
                    className="w-8 h-8 bg-black/50 hover:bg-black/70"
                    onClick={removeMedia}
                  >
                    <X className="w-4 h-4 text-white" />
                  </Button>
                </div>

                {/* File size */}
                <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/50 rounded text-xs text-white">
                  {(mediaFile.size / 1024 / 1024).toFixed(2)} MB
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?. click()}
                className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center cursor-pointer hover:border-pink-500/50 hover:bg-pink-500/5 transition-all"
              >
                <div className="flex items-center justify-center gap-4 text-muted-foreground">
                  <Image className="w-8 h-8" />
                  <Film className="w-8 h-8" />
                  <FileText className="w-8 h-8" />
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  Click to upload photo, video, or file
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Max 100MB per file
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*,. pdf,. doc,.docx"
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>

          {/* Preview of what buyer sees */}
          <div className="p-4 bg-muted/50 rounded-lg border border-border">
            <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
              <Eye className="w-3 h-3" />
              Preview (what buyer sees before unlocking)
            </p>
            <div className="bg-background rounded-lg p-3">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <Lock className="w-4 h-4" />
                <span className="text-sm">Paid content</span>
              </div>
              {content && (
                <p className="text-sm mb-2 line-clamp-2">{content}</p>
              )}
              <Button size="sm" className="w-full bg-gradient-to-r from-pink-500 to-cyan-500">
                <DollarSign className="w-4 h-4 mr-1" />
                Unlock for {formatCurrency(price)}
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={(! content.trim() && !mediaFile) || isLoading}
            className="bg-gradient-to-r from-pink-500 to-cyan-500 hover:opacity-90"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Send for {formatCurrency(price)}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
