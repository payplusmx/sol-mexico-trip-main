import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { creatorService } from '@/services/orgazumfans/creatorService';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, CheckCircle, AlertCircle, Upload, User, MapPin, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const creatorSignupSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, and underscores allowed'),
  displayName: z.string().min(2).max(100),
  bio: z.string().max(500).optional(),
  location: z.string().max(100).optional(),
  age: z.number().min(18, 'Must be 18 or older'),
  profileImage: z.instanceof(File).optional(),
  coverImage: z.instanceof(File).optional(),
});

type CreatorSignupFormData = z.infer<typeof creatorSignupSchema>;

export const CreatorSignup: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ profile: number; cover: number }>({ profile: 0, cover: 0 });

  const {
    register,
    handleSubmit,
    formState:  { errors },
    watch,
  } = useForm<CreatorSignupFormData>({
    resolver: zodResolver(creatorSignupSchema),
    defaultValues:  {
      displayName: '',
      username: '',
      bio:  '',
      location: '',
      age: 18,
    },
  });

  const uploadImageToSupabase = async (file: File, bucket: string = 'creator-images', folder: string = 'profiles'): Promise<string> => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${folder}/${user?.id}-${Date.now()}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert:  false
        });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (err) {
      console.error('Upload error:', err);
      throw new Error('Failed to upload image');
    }
  };

  const onSubmit = async (data: CreatorSignupFormData) => {
    if (! user?.id) {
      setError('You must be logged in to become a creator');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Upload images if provided
      let profileImageUrl = '';
      let coverImageUrl = '';

      if (data.profileImage) {
        setUploadProgress(prev => ({ ...prev, profile: 50 }));
        profileImageUrl = await uploadImageToSupabase(data.profileImage, 'creator-images', 'profiles');
        setUploadProgress(prev => ({ ...prev, profile: 100 }));
      }

      if (data.coverImage) {
        setUploadProgress(prev => ({ ...prev, cover: 50 }));
        coverImageUrl = await uploadImageToSupabase(data.coverImage, 'creator-images', 'covers');
        setUploadProgress(prev => ({ ...prev, cover: 100 }));
      }

      // Update user role to creator in profiles table
      const { error: roleError } = await supabase
        .from('profiles')
        .update({ role: 'creator' })
        .eq('id', user.id);

      if (roleError) {
        console.error('Role update error:', roleError);
        throw new Error('Failed to update user role');
      }

      // Create creator profile
      await creatorService.createCreatorProfile({
        userId: user.id,
        username: data.username,
        displayName: data.displayName,
        bio: data.bio || '',
        profileImage: profileImageUrl,
        coverImage: coverImageUrl,
        age: data.age,
        location: data.location || '',
        payoutMethod: 'stripe',
      });

      setSuccess(true);

      // Redirect after 2 seconds
      setTimeout(() => {
        navigate('/orgazumfans/dashboard');
      }, 2000);
    } catch (err) {
      console.error('Creator signup error:', err);
      setError(err instanceof Error ? err.message : 'Failed to create creator profile');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 via-white to-cyan-50 p-4">
        <Card className="w-full max-w-2xl border-pink-200/50 shadow-xl">
          <CardContent className="pt-12 pb-8">
            <div className="flex flex-col items-center gap-6 text-center">
              <div className="w-20 h-20 bg-gradient-to-r from-pink-400 to-cyan-400 rounded-full flex items-center justify-center">
                <CheckCircle className="w-12 h-12 text-white" />
              </div>
              <div className="space-y-2">
                <h3 className="text-3xl font-bold bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent">
                  Welcome to OrgazumFans!
                </h3>
                <p className="text-gray-600 text-lg">
                  Your creator profile has been created successfully.</p>
              </div>
              <div className="bg-gradient-to-r from-pink-50 to-cyan-50 rounded-lg p-6 w-full">
                <p className="text-sm text-gray-700 mb-4">
                  Next steps to start earning:
                </p>
                <ul className="text-left space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    Verify your identity (ID verification)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    Set up your payment method
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    Upload your first content
                  </li>
                </ul>
              </div>
              <Button 
                className="mt-4 bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 text-white px-8 py-6 text-lg"
                onClick={() => navigate('/orgazumfans/dashboard')}
              >
                Go to Creator Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 via-white to-cyan-50 p-4">
      <Card className="w-full max-w-2xl border-pink-200/50 shadow-xl">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-16 h-16 bg-gradient-to-r from-pink-400 to-cyan-400 rounded-full flex items-center justify-center mb-2">
            <User className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-3xl bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent">
            Become a Creator
          </CardTitle>
          <CardDescription className="text-base">
            Join OrgazumFans and start monetizing your exclusive content
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Username */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <User className="w-4 h-4 text-pink-400" />
                Username *
              </label>
              <Input
                {...register('username')}
                placeholder="your_username"
                disabled={loading}
                className="h-12 border-pink-200 focus:ring-2 focus:ring-pink-400"
              />
              {errors.username && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.username.message}
                </p>
              )}
              <p className="text-xs text-gray-500">This will be your unique creator handle (e.g., @your_username)</p>
            </div>

            {/* Display Name */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <User className="w-4 h-4 text-pink-400" />
                Display Name *
              </label>
              <Input
                {... register('displayName')}
                placeholder="Your Display Name"
                disabled={loading}
                className="h-12 border-pink-200 focus:ring-2 focus:ring-pink-400"
              />
              {errors.displayName && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.displayName.message}
                </p>
              )}
            </div>

            {/* Age */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4 text-pink-400" />
                Age *
              </label>
              <Input
                type="number"
                {...register('age', { valueAsNumber: true })}
                min="18"
                disabled={loading}
                className="h-12 border-pink-200 focus:ring-2 focus:ring-pink-400"
              />
              {errors.age && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.age.message}
                </p>
              )}
              <p className="text-xs text-gray-500">You must be 18 or older to create content</p>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <MapPin className="w-4 h-4 text-pink-400" />
                Location
              </label>
              <Input
                {...register('location')}
                placeholder="Your location (e.g., Los Angeles, CA)"
                disabled={loading}
                className="h-12 border-pink-200 focus:ring-2 focus:ring-pink-400"
              />
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Bio</label>
              <Textarea
                {...register('bio')}
                placeholder="Tell your fans about yourself...  What kind of content do you create?  What makes you unique?"
                rows={4}
                disabled={loading}
                className="border-pink-200 focus:ring-2 focus:ring-pink-400 resize-none"
              />
              {errors.bio && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.bio.message}
                </p>
              )}
              <p className="text-xs text-gray-500">
                {watch('bio')?.length || 0}/500 characters
              </p>
            </div>

            {/* Image Uploads */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Upload className="w-4 h-4 text-pink-400" />
                  Profile Picture
                </label>
                <Input
                  type="file"
                  accept="image/*"
                  {...register('profileImage')}
                  disabled={loading}
                  className="h-12 border-pink-200 focus:ring-2 focus: ring-pink-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100"
                />
                {uploadProgress.profile > 0 && uploadProgress.profile < 100 && (
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-pink-400 to-cyan-400 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress.profile}%` }}
                    />
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Upload className="w-4 h-4 text-cyan-400" />
                  Cover Image
                </label>
                <Input
                  type="file"
                  accept="image/*"
                  {...register('coverImage')}
                  disabled={loading}
                  className="h-12 border-pink-200 focus:ring-2 focus:ring-pink-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100"
                />
                {uploadProgress.cover > 0 && uploadProgress.cover < 100 && (
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-pink-400 to-cyan-400 h-2 rounded-full transition-all duration-300"
                      style={{ width:  `${uploadProgress.cover}%` }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <Button 
              type="submit" 
              className="w-full h-12 text-base font-semibold bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 text-white shadow-md transition-all" 
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Creating Profile...
                </>
              ) : (
                'Create Creator Profile'
              )}
            </Button>

            <p className="text-xs text-center text-gray-500">
              By creating a creator profile, you agree to our Terms of Service and Content Creator Agreement
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
