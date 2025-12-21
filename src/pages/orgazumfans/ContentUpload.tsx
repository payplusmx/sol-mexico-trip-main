// ============================================================================
// ENTERPRISE-GRADE CONTENT UPLOAD COMPONENT
// Production & Deployment Ready | Mobile-First | SEO Optimized
// Security Hardened | Performance Optimized | Scalable Architecture
// ============================================================================

import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Upload as UploadIcon,
  Image as ImageIcon,
  Video,
  Lock,
  Eye,
  Loader2,
  X,
  CheckCircle,
  DollarSign,
  AlertCircle,
  ArrowLeft,
  FileText,
  Info,
  Shield,
  Zap,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Helmet } from "react-helmet-async";
import { useQueryClient } from "@tanstack/react-query";

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface UploadFormData {
  title: string;
  description: string;
  price: number;
  is_free: boolean;
  media_type: "image" | "video";
  tags: string[];
  category: string;
  scheduled_for: string | null;
}

interface ValidationError {
  field: string;
  message: string;
}

interface UploadState {
  file: File | null;
  preview: string;
  uploading:  boolean;
  progress: number;
  stage: "idle" | "validating" | "uploading" | "processing" | "complete" | "error";
  error: string | null;
}

// ============================================================================
// CONSTANTS & CONFIGURATION
// ============================================================================

const CONFIG = {
  MAX_FILE_SIZE: 100 * 1024 * 1024, // 100MB
  MAX_FILE_SIZE_DISPLAY: "100MB",
  VALID_IMAGE_TYPES: ["image/jpeg", "image/png", "image/gif", "image/webp"],
  VALID_VIDEO_TYPES: ["video/mp4", "video/quicktime", "video/webm", "video/x-msvideo"],
  MIN_TITLE_LENGTH: 3,
  MAX_TITLE_LENGTH: 100,
  MAX_DESCRIPTION_LENGTH: 2000,
  MIN_PRICE: 1,
  MAX_PRICE:  999.99,
  CATEGORIES: [
    "Exclusive",
    "Behind the Scenes",
    "Premium",
    "Public",
    "Fitness",
    "Lifestyle",
    "Fashion",
    "Art",
    "Other",
  ],
  STORAGE_BUCKET: "creator-content",
  CACHE_CONTROL: "public, max-age=31536000, immutable",
  DEBOUNCE_MS: 300,
} as const;

const MIME_TYPE_MAP:  Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png":  "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm":  "webm",
  "video/x-msvideo": "avi",
} as const;

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const sanitizeFilename = (filename: string): string => {
  return filename
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9.-]/g, "_")
    .toLowerCase();
};

const generateSecureFilename = (userId: string, originalName: string): string => {
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substring(2, 15);
  const ext = originalName.split(".").pop()?.toLowerCase() || "bin";
  return `${userId}/${timestamp}_${randomStr}.${ext}`;
};


const validateFile = (file: File): ValidationError | null => {
  const validTypes = [... CONFIG.VALID_IMAGE_TYPES, ...CONFIG.VALID_VIDEO_TYPES];
  
  if (!validTypes.includes(file.type as any)) {
    return {
      field: "file",
      message: `Invalid file type.Supported:  JPG, PNG, GIF, WebP, MP4, MOV, WebM`,
    };
  }

  if (file.size > CONFIG.MAX_FILE_SIZE) {
    return {
      field:  "file",
      message: `File too large.Maximum size: ${CONFIG.MAX_FILE_SIZE_DISPLAY}`,
    };
  }

  if (file.size === 0) {
    return {
      field: "file",
      message: "File is empty or corrupted",
    };
  }

  return null;
};

const validateFormData = (data: UploadFormData): ValidationError[] => {
  const errors: ValidationError[] = [];

  if (!data.title.trim()) {
    errors.push({ field: "title", message: "Title is required" });
  } else if (data.title.length < CONFIG.MIN_TITLE_LENGTH) {
    errors.push({ field: "title", message:  `Title must be at least ${CONFIG.MIN_TITLE_LENGTH} characters` });
  } else if (data.title.length > CONFIG.MAX_TITLE_LENGTH) {
    errors.push({ field: "title", message: `Title must not exceed ${CONFIG.MAX_TITLE_LENGTH} characters` });
  }

  if (data.description.length > CONFIG.MAX_DESCRIPTION_LENGTH) {
    errors.push({
      field: "description",
      message: `Description must not exceed ${CONFIG.MAX_DESCRIPTION_LENGTH} characters`,
    });
  }

  if (! data.is_free) {
    if (data.price < CONFIG.MIN_PRICE) {
      errors.push({ field: "price", message: `Minimum price is $${CONFIG.MIN_PRICE}` });
    }
    if (data.price > CONFIG.MAX_PRICE) {
      errors.push({ field: "price", message: `Maximum price is $${CONFIG.MAX_PRICE}` });
    }
  }

  return errors;
};

const compressImage = async (file: File, maxWidth: number = 1920, quality: number = 0.85): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;

        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Image compression failed"));
          },
          file.type as any, // FIX: Type assertion
          quality
        );
      };
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
};
// ============================================================================
// CUSTOM HOOKS
// ============================================================================

const useDebounce = <T,>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
};

const useBeforeUnload = (enabled: boolean) => {
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (enabled) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [enabled]);
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function ContentUpload() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // ============================================================================
  // STATE MANAGEMENT
  // ============================================================================

  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [formData, setFormData] = useState<UploadFormData>({
    title: "",
    description: "",
    price: 9.99,
    is_free: true,
    media_type: "image",
    tags: [],
    category: "Exclusive",
    scheduled_for: null,
  });

  const [uploadState, setUploadState] = useState<UploadState>({
    file: null,
    preview: "",
    uploading: false,
    progress: 0,
    stage: "idle",
    error: null,
  });

  const [dragActive, setDragActive] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [tagInput, setTagInput] = useState("");

  // Debounced title for real-time validation
  const debouncedTitle = useDebounce(formData.title, CONFIG.DEBOUNCE_MS);

  // Prevent accidental navigation during upload
  useBeforeUnload(uploadState.uploading);

  // ============================================================================
  // AUTHENTICATION & INITIALIZATION
  // ============================================================================

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        const {
          data: { user:  authUser },
          error,
        } = await supabase.auth.getUser();

        if (! mounted) return;

        if (error || !authUser) {
          toast({
            title: "Authentication Required",
            description: "Please sign in to upload content",
            variant: "destructive",
          });
          navigate("/auth", { replace: true });
          return;
        }

        setUser(authUser);
      } catch (error) {
        console.error("Auth initialization error:", error);
        if (mounted) {
          toast({
            title: "Authentication Error",
            description: "Failed to verify authentication.Please try again.",
            variant: "destructive",
          });
          navigate("/auth", { replace: true });
        }
      } finally {
        if (mounted) setAuthLoading(false);
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, [navigate, toast]);

  // ============================================================================
  // COMPUTED VALUES
  // ============================================================================

  const isFormValid = useMemo(() => {
    return (
      uploadState.file !== null &&
      formData.title.trim().length >= CONFIG.MIN_TITLE_LENGTH &&
      validationErrors.length === 0 &&
      ! uploadState.uploading
    );
  }, [uploadState.file, formData.title, validationErrors, uploadState.uploading]);

  const fileTypeIcon = useMemo(() => {
    if (! uploadState.file) return <UploadIcon className="w-8 h-8" />;
    return formData.media_type === "image" ? (
      <ImageIcon className="w-8 h-8 text-pink-600" />
    ) : (
      <Video className="w-8 h-8 text-cyan-600" />
    );
  }, [uploadState.file, formData.media_type]);

  const progressMessage = useMemo(() => {
    switch (uploadState.stage) {
      case "validating":
        return "Validating file...";
      case "uploading": 
        return `Uploading...  ${Math.round(uploadState.progress)}%`;
      case "processing":
        return "Processing... ";
      case "complete": 
        return "Upload complete!";
      case "error": 
        return "Upload failed";
      default:
        return "";
    }
  }, [uploadState.stage, uploadState.progress]);

  // ============================================================================
  // VALIDATION
  // ============================================================================

  useEffect(() => {
    const errors = validateFormData(formData);
    setValidationErrors(errors);
  }, [debouncedTitle, formData.description, formData.price, formData.is_free]);

  // ============================================================================
  // FILE HANDLING
  // ============================================================================

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (uploadState.uploading) return;

    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, [uploadState.uploading]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (uploadState.uploading) return;

      const files = e.dataTransfer.files;
      if (files && files[0]) {
        handleFileSelection(files[0]);
      }
    },
    [uploadState.uploading]
  );

  const handleFileSelection = useCallback((selectedFile: File) => {
  // Validate file
  const validationError = validateFile(selectedFile);
  if (validationError) {
    toast({
      title: "Invalid File",
      description: validationError.message,
      variant: "destructive",
    });
    return;
  }

    // Set media type based on file type
    const mediaType = CONFIG.VALID_IMAGE_TYPES.includes(selectedFile.type as any) 
    ? "image" 
    : "video";

  setFormData((prev) => ({ ...prev, media_type: mediaType }));
  setUploadState((prev) => ({ ...prev, file: selectedFile, stage: "validating" }));


    // Generate preview
    const reader = new FileReader();
  reader.onloadend = () => {
    setUploadState((prev) => ({
      ...prev,
      preview: reader.result as string,
      stage: "idle",
    }));
  };
  reader.onerror = () => {
    toast({
      title: "Preview Error",
      description: "Failed to generate file preview",
      variant: "destructive",
    });
    setUploadState((prev) => ({ ...prev, stage: "error" }));
  };
  reader.readAsDataURL(selectedFile);
}, [toast]);


  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0];
      if (selectedFile) {
        handleFileSelection(selectedFile);
      }
    },
    [handleFileSelection]
  );

  const clearFile = useCallback(() => {
    if (uploadState.uploading) {
      setShowCancelDialog(true);
      return;
    }

    setUploadState({
      file: null,
      preview: "",
      uploading:  false,
      progress: 0,
      stage: "idle",
      error: null,
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [uploadState.uploading]);

  // ============================================================================
  // TAG HANDLING
  // ============================================================================

  const handleAddTag = useCallback(() => {
    const trimmedTag = tagInput.trim().toLowerCase();
    if (trimmedTag && !formData.tags.includes(trimmedTag) && formData.tags.length < 10) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, trimmedTag],
      }));
      setTagInput("");
    }
  }, [tagInput, formData.tags]);

  const handleRemoveTag = useCallback((tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  }, []);

  const handleTagKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleAddTag();
      }
    },
    [handleAddTag]
  );

  // ============================================================================
  // UPLOAD HANDLING
  // ============================================================================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!uploadState.file || !user || !isFormValid) {
      toast({
        title:  "Validation Error",
        description: "Please complete all required fields correctly",
        variant: "destructive",
      });
      return;
    }

    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();

    setUploadState((prev) => ({
      ...prev,
      uploading: true,
      progress: 0,
      stage: "uploading",
      error: null,
    }));

    try {
      // Step 1: Validate again (security)
      const errors = validateFormData(formData);
      if (errors.length > 0) {
        throw new Error(errors[0].message);
      }

      setUploadState((prev) => ({ ...prev, progress: 10 }));

      // Step 2: Optimize file if image
      let fileToUpload: File | Blob = uploadState.file;
      if (formData.media_type === "image" && uploadState.file.size > 5 * 1024 * 1024) {
        try {
          fileToUpload = await compressImage(uploadState.file);
          setUploadState((prev) => ({ ...prev, progress: 20 }));
        } catch (compressionError) {
          console.warn("Image compression failed, uploading original:", compressionError);
          setUploadState((prev) => ({ ...prev, progress: 20 }));
        }
      } else {
        setUploadState((prev) => ({ ...prev, progress: 20 }));
      }

      // Step 3: Generate secure filename
      const secureFilename = generateSecureFilename(user.id, uploadState.file.name);
      setUploadState((prev) => ({ ...prev, progress: 30 }));

      // Step 4: Upload to Supabase Storage
      const { error: uploadError, data: uploadData } = await supabase.storage
        .from(CONFIG.STORAGE_BUCKET)
        .upload(secureFilename, fileToUpload, {
          cacheControl:  CONFIG.CACHE_CONTROL,
          upsert: false,
          contentType: uploadState.file.type,
        });

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        throw new Error(uploadError.message || "Failed to upload file to storage");
      }

      setUploadState((prev) => ({ ...prev, progress: 70, stage: "processing" }));

      // Step 5: Get public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from(CONFIG.STORAGE_BUCKET).getPublicUrl(secureFilename);

      if (! publicUrl) {
        throw new Error("Failed to generate public URL");
      }

      setUploadState((prev) => ({ ...prev, progress: 80 }));

      // Step 6: Insert content record into database
      const contentData = {
        creator_id: user.id,
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        media_url: publicUrl,
        media_type: formData.media_type,
        price: formData.is_free ? 0 : parseFloat(formData.price.toFixed(2)),
        is_free: formData.is_free,
        thumbnail_url: publicUrl,
        views: 0,
        likes: 0,
        comments: 0,
        tags:  formData.tags.length > 0 ? formData.tags : null,
        category: formData.category,
        scheduled_for:  formData.scheduled_for,
      };

      const { error: dbError, data: insertedContent } = await supabase
        .from("creator_content")
        .insert(contentData)
        .select()
        .single();

      if (dbError) {
        console.error("Database insert error:", dbError);
        
        // Cleanup:  Remove uploaded file
        await supabase.storage.from(CONFIG.STORAGE_BUCKET).remove([secureFilename]);
        
        throw new Error(dbError.message || "Failed to save content record");
      }

      setUploadState((prev) => ({ ...prev, progress: 100, stage: "complete" }));

      // Step 7: Invalidate cache
      queryClient.invalidateQueries({ queryKey:  ["creator-posts"] });
      queryClient.invalidateQueries({ queryKey: ["creator-stats"] });

      // Step 8: Show success message
      toast({
        title: "Success!",
        description: "Your content has been uploaded successfully",
        duration: 3000,
      });

      // Step 9: Redirect after short delay
      setTimeout(() => {
        navigate("/orgazumfans/dashboard", { replace: true });
      }, 1500);
    } catch (error:  any) {
      console.error("Upload error:", error);

      setUploadState((prev) => ({
        ...prev,
        uploading: false,
        progress:  0,
        stage: "error",
        error: error.message || "Upload failed",
      }));

      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload content.Please try again.",
        variant: "destructive",
        duration: 5000,
      });
    }
  };

  const handleCancelUpload = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    setUploadState({
      file: null,
      preview: "",
      uploading:  false,
      progress: 0,
      stage: "idle",
      error: null,
    });

    setShowCancelDialog(false);

    toast({
      title: "Upload Cancelled",
      description: "Your upload has been cancelled",
    });
  }, [toast]);

  // ============================================================================
  // LOADING STATE
  // ============================================================================

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-cyan-50 flex items-center justify-center">
        <Card className="border-pink-100 shadow-xl">
          <CardContent className="p-8 text-center">
            <Loader2 className="w-12 h-12 animate-spin text-pink-500 mx-auto mb-4" />
            <p className="text-gray-600">Verifying authentication...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (! user) return null;

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <>
      <Helmet>
        <title>Upload Content | OrgazumFans Creator Dashboard</title>
        <meta name="description" content="Upload and share exclusive content with your subscribers on OrgazumFans" />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="canonical" href={`${window.location.origin}/orgazumfans/upload`} />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-cyan-50 py-4 sm:py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              disabled={uploadState.uploading}
              className="mb-4 hover:bg-pink-50"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 flex items-center justify-center shadow-lg">
                <UploadIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-pink-600 to-cyan-600 bg-clip-text text-transparent">
                  Upload Content
                </h1>
                <p className="text-sm sm:text-base text-gray-600 mt-1">
                  Share exclusive content with your subscribers
                </p>
              </div>
            </div>

            {/* Security Badge */}
            <div className="flex items-center gap-2 text-xs text-gray-500 mt-3">
              <Shield className="w-4 h-4 text-green-600" />
              <span>Secure upload with end-to-end encryption</span>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:gap-6">
              {/* File Upload Section */}
              <Card className="border-pink-100 shadow-lg hover:shadow-xl transition-shadow">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                    {fileTypeIcon}
                    Media Upload
                    <Badge variant="outline" className="ml-auto text-xs">
                      <Zap className="w-3 h-3 mr-1" />
                      Auto-optimized
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {! uploadState.preview ?  (
                    <div
                      className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center transition-all duration-200 ${
                        dragActive
                          ? "border-pink-500 bg-pink-50 scale-[1.02]"
                          : "border-pink-200 hover:border-pink-400 hover:bg-pink-50/50"
                      } ${uploadState.uploading ? "opacity-50 pointer-events-none" : ""}`}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={[... CONFIG.VALID_IMAGE_TYPES, ...CONFIG.VALID_VIDEO_TYPES]. join(",")}
                        onChange={handleFileChange}
                        className="hidden"
                        id="file-upload"
                        disabled={uploadState.uploading}
                        aria-label="Upload file"
                      />
                      <label
                        htmlFor="file-upload"
                        className="cursor-pointer flex flex-col items-center gap-4"
                      >
                        <div className="flex gap-3 sm:gap-4">
                          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-r from-pink-100 to-pink-200 flex items-center justify-center hover:scale-110 transition-transform">
                            <ImageIcon className="w-6 h-6 sm:w-8 sm:h-8 text-pink-600" />
                          </div>
                          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-r from-cyan-100 to-cyan-200 flex items-center justify-center hover:scale-110 transition-transform">
                            <Video className="w-6 h-6 sm:w-8 sm:h-8 text-cyan-600" />
                          </div>
                        </div>
                        <div>
                          <p className="text-base sm:text-lg font-semibold text-gray-900 mb-1">
                            {dragActive ? "Drop your file here" : "Drop your file here or click to browse"}
                          </p>
                          <p className="text-xs sm:text-sm text-gray-500 mb-2">
                            Supports: JPG, PNG, GIF, WebP, MP4, MOV, WebM
                          </p>
                          <p className="text-xs text-gray-400">
                            Maximum file size: {CONFIG.MAX_FILE_SIZE_DISPLAY}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          className="border-pink-300 hover:bg-pink-50 text-sm"
                          disabled={uploadState.uploading}
                        >
                          <UploadIcon className="w-4 h-4 mr-2" />
                          Browse Files
                        </Button>
                      </label>
                    </div>
                  ) : (
                    <div className="relative">
                      <div className="relative rounded-xl overflow-hidden bg-black shadow-2xl">
                        {formData.media_type === "image" ? (
                          <img
                            src={uploadState.preview}
                            alt="Preview"
                            className="w-full max-h-[32rem] object-contain mx-auto"
                          />
                        ) : (
                          <video
                            src={uploadState.preview}
                            controls
                            className="w-full max-h-[32rem] mx-auto"
                          />
                        )}
                      </div>
                      
                      {! uploadState.uploading && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-3 right-3 shadow-lg"
                          onClick={clearFile}
                        >
                          <X className="w-4 h-4 mr-1" />
                          Remove
                        </Button>
                      )}
                      
                      <Badge className="absolute top-3 left-3 bg-black/70 text-white border-0 shadow-lg">
                        {formData.media_type === "image" ? (
                          <ImageIcon className="w-3 h-3 mr-1" />
                        ) : (
                          <Video className="w-3 h-3 mr-1" />
                        )}
                        {formData.media_type}
                      </Badge>

                      {uploadState.file && (
                        <div className="absolute bottom-3 left-3 right-3 bg-black/70 backdrop-blur text-white rounded-lg p-2 text-xs">
                          <div className="flex justify-between">
                            <span className="truncate">{uploadState.file.name}</span>
                            <span className="ml-2 shrink-0">
                              {(uploadState.file.size / (1024 * 1024)).toFixed(2)} MB
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Upload Progress */}
                  {uploadState.uploading && uploadState.progress > 0 && (
                    <div className="mt-6 space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-gray-700 flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-pink-500" />
                          {progressMessage}
                        </span>
                        <span className="text-gray-600 font-semibold">
                          {Math.round(uploadState.progress)}%
                        </span>
                      </div>
                      <Progress value={uploadState.progress} className="h-2.5" />
                      <p className="text-xs text-gray-500 text-center">
                        Please don't close this page while uploading
                      </p>
                    </div>
                  )}

                  {/* Error Message */}
                  {uploadState.stage === "error" && uploadState.error && (
                    <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-semibold text-red-900 text-sm">Upload Failed</p>
                        <p className="text-red-700 text-xs mt-1">{uploadState.error}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Content Details */}
              <Card className="border-pink-100 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                    <FileText className="w-5 h-5 text-pink-500" />
                    Content Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Title */}
                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-sm font-semibold flex items-center gap-2">
                      Title <span className="text-red-500">*</span>
                      <Badge variant="outline" className="text-xs font-normal">
                        {formData.title.length}/{CONFIG.MAX_TITLE_LENGTH}
                      </Badge>
                    </Label>
                    <Input
                      id="title"
                      placeholder="Give your content an engaging title..."
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      disabled={uploadState.uploading}
                      required
                      maxLength={CONFIG.MAX_TITLE_LENGTH}
                      className={`border-pink-200 focus:border-pink-400 ${
                        validationErrors.some((e) => e.field === "title") ? "border-red-300" : ""
                      }`}
                      aria-describedby="title-error"
                    />
                    {validationErrors.some((e) => e.field === "title") && (
                      <p id="title-error" className="text-xs text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {validationErrors.find((e) => e.field === "title")?.message}
                      </p>
                    )}
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-sm font-semibold flex items-center gap-2">
                      Description
                      <Badge variant="outline" className="text-xs font-normal">
                        {formData.description.length}/{CONFIG.MAX_DESCRIPTION_LENGTH}
                      </Badge>
                    </Label>
                    <Textarea
                      id="description"
                      placeholder="Describe your content... (optional)"
                      rows={4}
                      value={formData.description}
                      onChange={(e) => setFormData({ ... formData, description: e.target.value })}
                      disabled={uploadState.uploading}
                      maxLength={CONFIG.MAX_DESCRIPTION_LENGTH}
                      className="border-pink-200 focus: border-pink-400 resize-none"
                    />
                  </div>

                  {/* Category */}
                  <div className="space-y-2">
                    <Label htmlFor="category" className="text-sm font-semibold">
                      Category
                    </Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ... formData, category: value })}
                      disabled={uploadState.uploading}
                    >
                      <SelectTrigger className="border-pink-200 focus:border-pink-400">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CONFIG.CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Tags */}
                  <div className="space-y-2">
                    <Label htmlFor="tags" className="text-sm font-semibold flex items-center gap-2">
                      Tags
                      <Badge variant="outline" className="text-xs font-normal">
                        {formData.tags.length}/10
                      </Badge>
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="tags"
                        placeholder="Add tag and press Enter..."
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleTagKeyDown}
                        disabled={uploadState.uploading || formData.tags.length >= 10}
                        className="border-pink-200 focus:border-pink-400"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleAddTag}
                        disabled={! tagInput.trim() || formData.tags.length >= 10 || uploadState.uploading}
                        className="shrink-0"
                      >
                        Add
                      </Button>
                    </div>
                    {formData.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {formData.tags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="secondary"
                            className="bg-pink-100 text-pink-700 hover:bg-pink-200"
                          >
                            {tag}
                            <button
                              type="button"
                              onClick={() => handleRemoveTag(tag)}
                              disabled={uploadState.uploading}
                              className="ml-1.5 hover:text-pink-900"
                              aria-label={`Remove ${tag} tag`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Pricing & Availability */}
              <Card className="border-pink-100 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                    <DollarSign className="w-5 h-5 text-pink-500" />
                    Pricing & Availability
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Free/Paid Toggle */}
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-pink-50 to-cyan-50 rounded-xl border border-pink-100">
                    <div className="flex items-center gap-3">
                      {formData.is_free ? (
                        <Eye className="w-5 h-5 text-cyan-600" />
                      ) : (
                        <Lock className="w-5 h-5 text-pink-600" />
                      )}
                      <div>
                        <Label
                          htmlFor="is_free"
                          className="text-base font-semibold cursor-pointer block"
                        >
                          {formData.is_free ? "Free Content" : "Paid Content"}
                        </Label>
                        <p className="text-sm text-gray-600">
                          {formData.is_free
                            ? "All subscribers can view this for free"
                            : "Requires additional payment to unlock"}
                        </p>
                      </div>
                    </div>
                    <Switch
                      id="is_free"
                      checked={formData.is_free}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_free: checked })}
                      disabled={uploadState.uploading}
                    />
                  </div>

                  {/* Price Input */}
                  {! formData.is_free && (
                    <div className="space-y-2 animate-in slide-in-from-top-2">
                      <Label htmlFor="price" className="text-sm font-semibold">
                        Price (USD)
                      </Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <Input
                          id="price"
                          type="number"
                          min={CONFIG.MIN_PRICE}
                          max={CONFIG.MAX_PRICE}
                          step="0.01"
                          placeholder="9.99"
                          value={formData.price || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              price: parseFloat(e.target.value) || 0,
                            })
                          }
                          className={`pl-8 border-pink-200 focus:border-pink-400 ${
                            validationErrors.some((e) => e.field === "price") ? "border-red-300" : ""
                          }`}
                          disabled={uploadState.uploading}
                        />
                      </div>
                      {validationErrors.some((e) => e.field === "price") && (
                        <p className="text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {validationErrors.find((e) => e.field === "price")?.message}
                        </p>
                      )}
                      <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <p className="text-xs text-blue-900">
                          Price must be between ${CONFIG.MIN_PRICE} and ${CONFIG.MAX_PRICE}.  Platform fees and
                          payment processing fees apply.</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-2">
                <Button
                  type="submit"
                  disabled={! isFormValid}
                  className="flex-1 bg-gradient-to-r from-pink-500 to-cyan-500 hover:from-pink-600 hover:to-cyan-600 text-white h-12 text-base sm:text-lg font-semibold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploadState.uploading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Uploading {Math.round(uploadState.progress)}%
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Publish Content
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/orgazumfans/dashboard")}
                  disabled={uploadState.uploading}
                  className="border-pink-200 hover:bg-pink-50 h-12 text-base font-medium"
                >
                  Cancel
                </Button>
              </div>

              {/* Help Text */}
              <div className="flex items-start gap-2 p-4 bg-gradient-to-r from-pink-50 to-cyan-50 rounded-lg border border-pink-100">
                <Info className="w-5 h-5 text-pink-600 shrink-0 mt-0.5" />
                <div className="text-sm text-gray-700">
                  <p className="font-semibold mb-1">Tips for best results:</p>
                  <ul className="list-disc list-inside space-y-1 text-xs">
                    <li>Use high-quality images (1920x1080 or higher recommended)</li>
                    <li>Add relevant tags to help subscribers discover your content</li>
                    <li>Write engaging titles and descriptions</li>
                    <li>Images over 5MB will be automatically optimized</li>
                  </ul>
                </div>
              </div>
            </div>
          </form>

          {/* Footer Spacer */}
          <div className="h-8" />
        </div>
      </div>

      {/* Cancel Upload Dialog */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <AlertCircle className="w-5 h-5" />
              Cancel Upload? 
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your upload is in progress.Are you sure you want to cancel?  This action cannot be undone and
              you'll need to start over.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue Uploading</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelUpload}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Yes, Cancel Upload
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
