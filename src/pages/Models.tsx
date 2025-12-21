import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Search,
  MapPin,
  Star,
  Video,
  CheckCircle,
  Loader2,
  AlertTriangle,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { mexicanStates } from '@/data/mexicanStates';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';

// ============================================================================
// TYPE DEFINITIONS (Enterprise TypeScript - No 'any' types)
// ============================================================================
interface ModelPhoto {
  photo_url: string;
  display_order: number;
  is_primary: boolean;
  alt_text: string | null;
}

interface ModelVideo {
  id: string;
  video_url: string;
}

interface Model {
  id: string;
  stage_name: string;
  city: string;
  state: string;
  age: number | null;
  bio: string | null;
  rating: number | null;
  total_reviews: number | null;
  hourly_rate: number | null;
  is_vip: boolean;
  is_verified: boolean;
  is_available: boolean;
  is_international: boolean;
  is_premium: boolean;
  nationality: string | null;
  created_at: string;
  profile_image_url: string | null;
  video_url: string | null;
  model_photos: ModelPhoto[];
  model_videos: ModelVideo[];
}

interface PageData {
  models: Model[];
  total: number;
  nextPage: number | undefined;
}

interface FilterState {
  searchTerm: string;
  selectedState: string;
  selectedCity: string;
  selectedCategory: string;
  showVIPOnly: boolean;
  sortOrder: string;
}

// ============================================================================
// ENTERPRISE ANALYTICS & LOGGING (Production-ready stubs)
// ============================================================================
const analyticsLog = (event: string, data?: Record<string, unknown>): void => {
  if (typeof window !== 'undefined') {
    console.info(`[Analytics] ${event}`, data);
    // Integration point:  Google Analytics, Segment, Mixpanel, Sentry, etc.
    // window.gtag?.('event', event, data);
    // window.analytics?.track(event, data);
  }
};

const errorLog = (error: Error, context?: Record<string, unknown>): void => {
  if (typeof window !== 'undefined') {
    console.error(`[Error]`, error, context);
    // Integration point: Sentry, Bugsnag, Datadog, etc.
    // Sentry.captureException(error, { extra: context });
  }
};

// ============================================================================
// FLAG HELPER (derive emoji from ISO code)
// ============================================================================
const isoToFlag = (code?: string | null): string => {
  if (!code || code.length !== 2) return '🇲🇽';
  const upper = code.toUpperCase();
  return String.fromCodePoint(upper.charCodeAt(0) + 127397, upper.charCodeAt(1) + 127397);
};

// ============================================================================
// CONSTANTS AND CONFIGURATION
// ============================================================================
const PAGE_SIZE = 24;
const CACHE_TIME_MS = 1000 * 60 * 5;
const GC_TIME_MS = 1000 * 60 * 30;
const DEBOUNCE_MS = 300;
const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=600&fit=crop';

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories', icon: '🗂️' },
  { value: 'available', label: 'Available Now', icon: '⚡' },
  { value: 'international', label: 'International', icon: '🌐' },
  { value: 'new', label: 'New Models', icon: '✨' },
  { value: 'premium', label: 'Premium', icon: '💎' },
  { value: 'top', label: 'Top Rated', icon: '🏆' },
  { value: 'vip', label: 'VIP Models', icon: '⭐' },
  { value: 'verified', label: 'Verified', icon: '✅' },
] as const;

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'rating_high', label: 'Highest Rating' },
  { value: 'rating_low', label: 'Lowest Rating' },
  { value: 'price_high', label: 'Highest Price' },
  { value: 'price_low', label: 'Lowest Price' },
  { value: 'reviews', label: 'Most Reviews' },
] as const;

// ============================================================================
// CUSTOM HOOKS (Enterprise-grade)
// ============================================================================
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = (): void => setIsOnline(true);
    const handleOffline = (): void => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

// ============================================================================
// LOCAL STORAGE HELPERS (Enterprise state persistence)
// ============================================================================
const STORAGE_KEY = 'models_filters_v2';

const saveFiltersToStorage = (filters: FilterState): void => {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch (e) {
      errorLog(e as Error, { context: 'saveFiltersToStorage' });
    }
  }
};

const loadFiltersFromStorage = (): Partial<FilterState> => {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (e) {
      errorLog(e as Error, { context: 'loadFiltersFromStorage' });
      return {};
    }
  }
  return {};
};

// ============================================================================
// SECURITY HELPERS (SQL Injection Protection)
// ============================================================================
const sanitizeSearchInput = (input: string): string =>
  input.trim().replace(/[%_\\]/g, '\\$&').slice(0, 100);

// ============================================================================
// ERROR BOUNDARY COMPONENT (Enterprise error handling)
// ============================================================================
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    errorLog(error, { componentStack: errorInfo.componentStack });
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-cyan-50 p-4">
          <Card className="max-w-md w-full border-pink-200">
            <CardContent className="p-6 text-center space-y-4">
              <AlertTriangle className="h-12 w-12 text-pink-500 mx-auto" />
              <h2 className="text-xl font-bold text-gray-900">Something went wrong</h2>
              <p className="text-gray-600 text-sm">
                {this.state.error?.message || 'An unexpected error occurred'}
              </p>
              <Button
                onClick={this.handleRetry}
                className="gap-2 bg-gradient-to-r from-pink-400 to-cyan-400 text-gray-900 font-semibold hover:from-pink-500 hover:to-cyan-500 border-0"
              >
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// SKELETON COMPONENTS (Enterprise loading states)
// ============================================================================
const SkeletonCard: React.FC = () => (
  <Card className="animate-pulse overflow-hidden border-pink-100">
    <div className="aspect-[3/4] bg-gradient-to-br from-pink-100 to-cyan-100" />
    <CardContent className="p-3 sm:p-4 space-y-3">
      <div className="h-5 bg-pink-100 rounded w-3/4" />
      <div className="h-4 bg-cyan-100 rounded w-1/2" />
      <div className="h-4 bg-pink-100 rounded w-2/3" />
      <div className="h-4 bg-cyan-100 rounded w-1/3" />
    </CardContent>
  </Card>
);

const SkeletonGrid: React.FC<{ count?: number }> = ({ count = 12 }) => (
  <div
    className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
    aria-busy="true"
    aria-label="Loading models"
  >
    {Array.from({ length: count }).map((_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
);

// ============================================================================
// OFFLINE BANNER COMPONENT
// ============================================================================
const OfflineBanner: React.FC = () => (
  <div className="bg-gradient-to-r from-yellow-400 to-orange-400 text-gray-900 text-center py-2 px-4 flex items-center justify-center gap-2">
    <WifiOff className="h-4 w-4" />
    <span className="text-sm font-medium">You're offline. Some features may be unavailable.</span>
  </div>
);

// ============================================================================
// MAIN COMPONENT
// ============================================================================
function ModelsPageContent(): JSX.Element {
  const isOnline = useOnlineStatus();

  const storedFilters = useMemo(() => loadFiltersFromStorage(), []);

  const [searchInput, setSearchInput] = useState<string>(storedFilters.searchTerm || '');
  const [selectedState, setSelectedState] = useState<string>(storedFilters.selectedState || 'all');
  const [selectedCity, setSelectedCity] = useState<string>(storedFilters.selectedCity || 'all');
  const [selectedCategory, setSelectedCategory] = useState<string>(storedFilters.selectedCategory || 'all');
  const [showVIPOnly, setShowVIPOnly] = useState<boolean>(storedFilters.showVIPOnly || false);
  const [sortOrder, setSortOrder] = useState<string>(storedFilters.sortOrder || 'newest');

  const searchTerm = useDebounce(searchInput, DEBOUNCE_MS);

  const mainContentRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsAnnouncerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveFiltersToStorage({
      searchTerm,
      selectedState,
      selectedCity,
      selectedCategory,
      showVIPOnly,
      sortOrder,
    });
  }, [searchTerm, selectedState, selectedCity, selectedCategory, showVIPOnly, sortOrder]);

  useEffect(() => {
    analyticsLog('page_view', { page: 'models' });
  }, []);

  useEffect(() => {
    analyticsLog('filter_change', {
      searchTerm,
      selectedState,
      selectedCity,
      selectedCategory,
      showVIPOnly,
      sortOrder,
    });
  }, [searchTerm, selectedState, selectedCity, selectedCategory, showVIPOnly, sortOrder]);

  const availableCities = useMemo(() => {
    if (selectedState === 'all') return [];
    const stateData = mexicanStates.find((s) => s.state === selectedState);
    return stateData?.cities?.slice(0, 15) || [];
  }, [selectedState]);

  useEffect(() => {
    if (selectedState === 'all') setSelectedCity('all');
  }, [selectedState]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedState, selectedCity, selectedCategory, showVIPOnly, sortOrder]);

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
  } = useInfiniteQuery<PageData, Error>({
    queryKey: ['models', searchTerm, selectedState, selectedCity, selectedCategory, showVIPOnly, sortOrder],
    queryFn: async ({ pageParam = 0 }): Promise<PageData> => {
      analyticsLog('fetch_models', {
        pageParam,
        filters: { searchTerm, selectedState, selectedCity, selectedCategory, showVIPOnly, sortOrder },
      });

      const sanitizedSearch = sanitizeSearchInput(searchTerm);

      let query = supabase
        .from('models')
        .select(
          `
          id,
          stage_name,
          city,
          state,
          age,
          bio,
          rating,
          total_reviews,
          hourly_rate,
          is_vip,
          is_verified,
          is_available,
          is_international,
          is_premium,
          nationality,
          created_at,
          profile_image_url,
          video_url,
          model_photos(photo_url, display_order, is_primary, alt_text),
          model_videos(id, video_url)
        `,
          { count: 'exact' }
        )
        .eq('is_active', true);

      if (selectedState !== 'all') query = query.eq('state', selectedState);
      if (selectedCity !== 'all') query = query.eq('city', selectedCity);
      if (showVIPOnly) query = query.eq('is_vip', true);
      if (sanitizedSearch) {
        query = query.or(
          `stage_name.ilike.%${sanitizedSearch}%,city.ilike.%${sanitizedSearch}%,state.ilike.%${sanitizedSearch}%`
        );
      }

      switch (selectedCategory) {
        case 'available':
          query = query.eq('is_available', true);
          break;
        case 'international':
          query = query.eq('is_international', true);
          break;
        case 'premium':
          query = query.eq('is_premium', true);
          break;
        case 'vip':
          query = query.eq('is_vip', true);
          break;
        case 'verified':
          query = query.eq('is_verified', true);
          break;
      }

      switch (sortOrder) {
        case 'oldest':
          query = query.order('created_at', { ascending: true });
          break;
        case 'rating_high':
          query = query.order('rating', { ascending: false, nullsFirst: false });
          break;
        case 'rating_low':
          query = query.order('rating', { ascending: true, nullsFirst: false });
          break;
        case 'price_high':
          query = query.order('hourly_rate', { ascending: false, nullsFirst: false });
          break;
        case 'price_low':
          query = query.order('hourly_rate', { ascending: true, nullsFirst: false });
          break;
        case 'reviews':
          query = query.order('total_reviews', { ascending: false, nullsFirst: false });
          break;
        case 'newest':
        default:
          query = query.order('is_vip', { ascending: false }).order('created_at', { ascending: false });
          break;
      }

      query = query.range(pageParam as number, (pageParam as number) + PAGE_SIZE - 1);

      const { data: models, count, error: queryError } = await query;

      if (queryError) {
        errorLog(queryError as unknown as Error, { context: 'fetchModels', pageParam });
        throw queryError;
      }

      analyticsLog('fetch_models_success', { pageParam, count: models?.length, total: count });

      return {
        models: (models as Model[]) ?? [],
        total: count ?? 0,
        nextPage: (models?.length ?? 0) === PAGE_SIZE ? (pageParam as number) + PAGE_SIZE : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 0,
    staleTime: CACHE_TIME_MS,
    gcTime: GC_TIME_MS,
    refetchOnWindowFocus: false,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    enabled: isOnline,
  });

  const allModels = useMemo(() => data?.pages.flatMap((page) => page.models) ?? [], [data]);
  const totalCount = data?.pages[0]?.total ?? 0;

  const filteredModels = useMemo(() => {
    let models = [...allModels];
    switch (selectedCategory) {
      case 'new': {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        models = models.filter((m) => new Date(m.created_at) > thirtyDaysAgo);
        break;
      }
      case 'top':
        models = models.filter((m) => (m.rating ?? 0) >= 4.5 && (m.total_reviews ?? 0) >= 3);
        break;
      default:
        break;
    }
    return models;
  }, [allModels, selectedCategory]);

  useEffect(() => {
    if (resultsAnnouncerRef.current && !isLoading) {
      resultsAnnouncerRef.current.textContent = `Showing ${filteredModels.length} models`;
    }
  }, [filteredModels.length, isLoading]);

  const getPrimaryPhoto = useCallback((model: Model): string => {
    const primaryPhoto = model.model_photos?.find((p) => p.is_primary);
    return primaryPhoto?.photo_url || model.profile_image_url || PLACEHOLDER_IMAGE;
  }, []);

  const getPhotoAlt = useCallback((model: Model): string => {
    const primaryPhoto = model.model_photos?.find((p) => p.is_primary);
    return (
      primaryPhoto?.alt_text ||
      `${model.stage_name} - Professional Travel Companion in ${model.city}, ${model.state}, Mexico`
    );
  }, []);

  const hasVideo = useCallback(
    (model: Model): boolean => !!(model.video_url || (model.model_videos && model.model_videos.length > 0)),
    []
  );

  const getNationalityFlag = useCallback((nationality: string | null): string => isoToFlag(nationality), []);

  const formatPrice = useCallback((price: number | null | undefined): string => {
    if (!price) return '';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(
      price
    );
  }, []);

  const handleImageError = useCallback((e: React.SyntheticEvent<HTMLImageElement>): void => {
    e.currentTarget.src = PLACEHOLDER_IMAGE;
  }, []);

  const getPageTitle = useCallback((): string => {
    let title = 'Travel Models in Mexico';
    if (selectedState !== 'all') {
      title = `Travel Models in ${selectedState}, Mexico`;
      if (selectedCity !== 'all') {
        title = `Travel Models in ${selectedCity}, ${selectedState}`;
      }
    }
    if (showVIPOnly) title = `VIP ${title}`;
    if (selectedCategory !== 'all') {
      const category = CATEGORY_OPTIONS.find((c) => c.value === selectedCategory);
      if (category) title = `${category.label} ${title}`;
    }
    return title;
  }, [selectedState, selectedCity, selectedCategory, showVIPOnly]);

  const getMetaDescription = useCallback((): string => {
    const count = filteredModels.length;
    let desc = `Discover ${count} verified travel companions and models across Mexico. Browse profiles, read reviews, and book your perfect travel companion.`;
    if (selectedState !== 'all') {
      desc = `Find ${count} verified travel models in ${selectedState}, Mexico. View photos, videos, ratings and availability.`;
      if (selectedCity !== 'all') {
        desc = `Browse ${count} travel companions in ${selectedCity}, ${selectedState}. Verified profiles with photos, videos and reviews.`;
      }
    }
    return desc;
  }, [filteredModels.length, selectedState, selectedCity]);

  const getCanonicalUrl = useCallback((): string => {
    const url = 'https://orgazum911travel.com/models';
    const params = new URLSearchParams();
    if (selectedState !== 'all') params.append('state', selectedState);
    if (selectedCity !== 'all') params.append('city', selectedCity);
    if (showVIPOnly) params.append('vip', 'true');
    if (selectedCategory !== 'all') params.append('category', selectedCategory);
    if (sortOrder !== 'newest') params.append('sort', sortOrder);
    const queryString = params.toString();
    return queryString ? `${url}?${queryString}` : url;
  }, [selectedState, selectedCity, showVIPOnly, selectedCategory, sortOrder]);

  const structuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: getPageTitle(),
      description: getMetaDescription(),
      numberOfItems: filteredModels.length,
      itemListElement: filteredModels.slice(0, 20).map((model, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Person',
          name: model.stage_name,
          image: getPrimaryPhoto(model),
          description: model.bio || `Professional travel companion in ${model.city}, ${model.state}`,
          address: {
            '@type': 'PostalAddress',
            addressLocality: model.city,
            addressRegion: model.state,
            addressCountry: model.nationality || 'MX',
          },
          ...(model.total_reviews ?? 0) > 0 && {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: model.rating,
              reviewCount: model.total_reviews,
              bestRating: 5,
              worstRating: 1,
            },
          },
        },
      })),
    }),
    [filteredModels, getPageTitle, getMetaDescription, getPrimaryPhoto]
  );

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>): void => {
    setSearchInput(e.target.value);
  }, []);

  const handleStateChange = useCallback((value: string): void => {
    setSelectedState(value);
    setSelectedCity('all');
    analyticsLog('state_filter', { state: value });
  }, []);

  const handleCityChange = useCallback((value: string): void => {
    setSelectedCity(value);
    analyticsLog('city_filter', { city: value });
  }, []);

  const handleCategoryChange = useCallback((value: string): void => {
    setSelectedCategory(value);
    analyticsLog('category_filter', { category: value });
  }, []);

  const handleVIPToggle = useCallback((): void => {
    setShowVIPOnly((prev) => !prev);
    analyticsLog('vip_toggle', { enabled: !showVIPOnly });
  }, [showVIPOnly]);

  const handleSortChange = useCallback((value: string): void => {
    setSortOrder(value);
    analyticsLog('sort_change', { sortOrder: value });
  }, []);

  const handleClearFilters = useCallback((): void => {
    setSearchInput('');
    setSelectedState('all');
    setSelectedCity('all');
    setSelectedCategory('all');
    setShowVIPOnly(false);
    setSortOrder('newest');
    analyticsLog('clear_filters');
  }, []);

  const handleLoadMore = useCallback((): void => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
      analyticsLog('load_more');
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleModelClick = useCallback((model: Model): void => {
    analyticsLog('model_click', { modelId: model.id, stageName: model.stage_name });
  }, []);

  const handleRetry = useCallback((): void => {
    refetch();
    analyticsLog('retry_fetch');
  }, [refetch]);

  const handleSkipToMain = useCallback((): void => {
    mainContentRef.current?.focus();
  }, []);

  const gradientBtnClass =
    'bg-gradient-to-r from-pink-300 to-cyan-300 text-gray-900 font-semibold hover:from-pink-400 hover:to-cyan-400 border-0 shadow-md hover:shadow-lg transition-all';

  return (
    <>
      <Helmet>
        <title>{getPageTitle()} | Orgazum911 Travel</title>
        <meta name="title" content={`${getPageTitle()} | Orgazum911 Travel`} />
        <meta name="description" content={getMetaDescription()} />
        <meta
          name="keywords"
          content="travel models mexico, verified escorts, travel companions, vip models, premium escorts, mexico city escorts, cancun models, playa del carmen escorts, guadalajara escorts, monterrey models"
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={getCanonicalUrl()} />
        <meta property="og:title" content={getPageTitle()} />
        <meta property="og:description" content={getMetaDescription()} />
        <meta
          property="og:image"
          content={filteredModels[0] ? getPrimaryPhoto(filteredModels[0]) : 'https://orgazum911travel.com/og-image.jpg'}
        />
        <meta property="og:locale" content="en_US" />
        <meta property="og:site_name" content="Orgazum911 Travel" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content={getCanonicalUrl()} />
        <meta name="twitter:title" content={getPageTitle()} />
        <meta name="twitter:description" content={getMetaDescription()} />
        <meta
          name="twitter:image"
          content={filteredModels[0] ? getPrimaryPhoto(filteredModels[0]) : 'https://orgazum911travel.com/og-image.jpg'}
        />
        <meta name="robots" content="index, follow" />
        <meta name="language" content="English" />
        <meta name="revisit-after" content="7 days" />
        <meta name="author" content="Orgazum911 Travel" />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
        <link rel="canonical" href={getCanonicalUrl()} />
      </Helmet>

      <a
        href="#main-content"
        onClick={handleSkipToMain}
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-gradient-to-r focus:from-pink-400 focus:to-cyan-400 focus:text-gray-900 focus:rounded-md focus:outline-none focus:font-semibold"
      >
        Skip to main content
      </a>

      <div ref={resultsAnnouncerRef} role="status" aria-live="polite" aria-atomic="true" className="sr-only" />

      {!isOnline && <OfflineBanner />}

      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-cyan-50">
        <header className="bg-gradient-to-r from-pink-200 via-pink-100 to-cyan-200 sticky top-0 z-40 shadow-sm">
          <div className="container mx-auto px-4 py-4 sm:py-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="text-center sm:text-left">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-1 sm:mb-2 text-gray-900">Travel Models</h1>
                <p className="text-sm sm:text-base text-gray-700">Discover verified travel companions across Mexico</p>
              </div>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          ref={mainContentRef}
          tabIndex={-1}
          className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 lg:py-8 outline-none"
        >
          <section className="mb-4 sm:mb-6 space-y-3 sm:space-y-4" aria-label="Search and filters">
            <div className="w-full relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-gray-400 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                ref={searchInputRef}
                type="search"
                placeholder="Search by name, city, or state..."
                value={searchInput}
                onChange={handleSearchChange}
                className="pl-9 sm:pl-10 h-10 sm:h-11 text-sm sm:text-base border-pink-200 focus:border-cyan-400 bg-white"
                aria-label="Search models by name, city, or state"
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
              <Select value={selectedState} onValueChange={handleStateChange}>
                <SelectTrigger className="h-10 sm:h-11 border-pink-200 bg-white" aria-label="Filter by state">
                  <MapPin className="h-4 w-4 mr-1 sm:mr-2 flex-shrink-0 text-pink-500" aria-hidden="true" />
                  <SelectValue placeholder="All States" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All States</SelectItem>
                  {mexicanStates.map((state) => (
                    <SelectItem key={state.state} value={state.state}>
                      {state.state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedCity} onValueChange={handleCityChange} disabled={availableCities.length === 0}>
                <SelectTrigger className="h-10 sm:h-11 border-pink-200 bg-white" aria-label="Filter by city">
                  <MapPin className="h-4 w-4 mr-1 sm:mr-2 flex-shrink-0 text-cyan-500" aria-hidden="true" />
                  <SelectValue placeholder="All Cities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Cities</SelectItem>
                  {availableCities.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortOrder} onValueChange={handleSortChange}>
                <SelectTrigger className="h-10 sm:h-11 border-pink-200 bg-white" aria-label="Sort models">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                onClick={handleVIPToggle}
                className={`h-10 sm:h-11 justify-center ${
                  showVIPOnly ? gradientBtnClass : 'border-pink-200 bg-white hover:bg-pink-50 text-gray-700'
                }`}
                aria-pressed={showVIPOnly}
                aria-label="Show VIP models only"
              >
                <Star className="h-4 w-4 mr-1 sm:mr-2" aria-hidden="true" />
                <span className="hidden sm:inline">VIP Only</span>
                <span className="sm:hidden">VIP</span>
              </Button>
            </div>

            <div
              className="overflow-x-auto -mx-3 sm:-mx-4 px-3 sm:px-4 pb-2 scrollbar-thin scrollbar-thumb-pink-200"
              role="group"
              aria-label="Category filters"
            >
              <div className="flex gap-2 min-w-min">
                {CATEGORY_OPTIONS.map((category) => (
                  <Button
                    key={category.value}
                    variant="outline"
                    size="sm"
                    onClick={() => handleCategoryChange(category.value)}
                    className={`whitespace-nowrap flex-shrink-0 flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm ${
                      selectedCategory === category.value
                        ? gradientBtnClass
                        : 'border-pink-200 bg-white hover:bg-pink-50 text-gray-700'
                    }`}
                    aria-pressed={selectedCategory === category.value}
                  >
                    <span className="text-sm sm:text-base" aria-hidden="true">
                      {category.icon}
                    </span>
                    <span>{category.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              {!isLoading && (
                <p className="text-xs sm:text-sm text-gray-600" role="status">
                  Showing {filteredModels.length} of {totalCount} {totalCount === 1 ? 'model' : 'models'}
                </p>
              )}
              {(searchInput ||
                selectedState !== 'all' ||
                selectedCity !== 'all' ||
                selectedCategory !== 'all' ||
                showVIPOnly ||
                sortOrder !== 'newest') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  className="text-gray-500 hover:text-gray-900 text-xs sm:text-sm"
                >
                  Clear all filters
                </Button>
              )}
            </div>
          </section>

          <section aria-label="Models gallery">
            {isLoading && <SkeletonGrid count={PAGE_SIZE} />}

            {isError && (
              <div className="text-center py-12 sm:py-16 lg:py-20" role="alert">
                <AlertTriangle className="h-12 w-12 text-pink-500 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-gray-900 mb-2">Error loading models</h2>
                <p className="text-gray-600 text-base sm:text-lg mb-4">
                  {(error as Error)?.message || 'Something went wrong. Please try again.'}
                </p>
                <Button onClick={handleRetry} className={`gap-2 ${gradientBtnClass}`}>
                  <RefreshCw className="h-4 w-4" />
                  Try Again
                </Button>
              </div>
            )}

            {!isLoading && !isError && filteredModels.length === 0 && (
              <div className="text-center py-12 sm:py-16 lg:py-20">
                <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-gray-900 mb-2">No models found</h2>
                <p className="text-gray-600 text-base sm:text-lg mb-4">
                  No models match your current filters. Try adjusting your search criteria.
                </p>
                <Button variant="outline" onClick={handleClearFilters} className="border-pink-200 hover:bg-pink-50">
                  Clear Filters
                </Button>
              </div>
            )}

            {!isLoading && !isError && filteredModels.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                {filteredModels.map((model, index) => (
                  <article key={model.id} itemScope itemType="https://schema.org/Person" className="group">
                    <Link
                      to={`/models/${model.id}`}
                      onClick={() => handleModelClick(model)}
                      className="block focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 rounded-lg transition-all"
                      aria-label={`View ${model.stage_name} profile - ${model.city}, ${model.state}`}
                    >
                      <Card className="overflow-hidden hover:shadow-xl transition-all duration-300 relative border-pink-100 hover:border-cyan-300 h-full bg-white">
                        <div className="aspect-[3/4] relative overflow-hidden bg-gradient-to-br from-pink-100 to-cyan-100">
                          <img
                            src={getPrimaryPhoto(model)}
                            alt={getPhotoAlt(model)}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading={index < 8 ? 'eager' : 'lazy'}
                            onError={handleImageError}
                            itemProp="image"
                          />

                          {model.is_vip && (
                            <div className="absolute top-0 right-0 z-20" aria-label="VIP Models">
                              <div className="relative">
                                <svg
                                  width="60"
                                  height="60"
                                  viewBox="0 0 80 80"
                                  className="drop-shadow-lg"
                                  aria-hidden="true"
                                >
                                  <defs>
                                    <linearGradient id={`vipGradient-${model.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                      <stop offset="0%" stopColor="#f9a8d4" />
                                      <stop offset="100%" stopColor="#67e8f9" />
                                    </linearGradient>
                                  </defs>
                                  <path d="M 80 0 L 80 80 L 0 0 Z" fill={`url(#vipGradient-${model.id})`} />
                                </svg>
                                <span className="absolute top-1.5 right-1 text-gray-900 text-[9px] sm:text-[10px] font-bold transform rotate-45">
                                  VIP
                                </span>
                              </div>
                            </div>
                          )}

                          <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 flex flex-col gap-1 sm:gap-1.5 z-10">
                            {hasVideo(model) && (
                              <Badge
                                className="bg-blue-600 text-white text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 shadow-lg flex items-center gap-0.5"
                                aria-label="Has video"
                              >
                                <Video className="h-2.5 w-2.5 sm:h-3 sm:w-3" aria-hidden="true" />
                                <span className="hidden sm:inline">VIDEO</span>
                              </Badge>
                            )}
                            {(model.total_reviews ?? 0) > 0 && (
                              <Badge
                                className="bg-green-600 text-white text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 shadow-lg"
                                aria-label={`${model.total_reviews} reviews`}
                              >
                                {model.total_reviews} <span className="hidden sm:inline">REVIEWS</span>
                              </Badge>
                            )}
                            {model.is_verified === true && (
                              <Badge
                                className="bg-blue-500 text-white text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 shadow-lg flex items-center gap-0.5"
                                aria-label="Verified model"
                              >
                                <CheckCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3" aria-hidden="true" />
                                <span className="hidden sm:inline">VERIFIED</span>
                              </Badge>
                            )}
                            {model.is_premium && (
                              <Badge
                                className="bg-purple-600 text-white text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 shadow-lg"
                                aria-label="Premium model"
                              >
                                💎 <span className="hidden sm:inline">PREMIUM</span>
                              </Badge>
                            )}
                            {model.is_available && (
                              <Badge
                                className="bg-emerald-500 text-white text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 shadow-lg"
                                aria-label="Available now"
                              >
                                ⚡ <span className="hidden sm:inline">AVAILABLE</span>
                              </Badge>
                            )}
                          </div>

                          <div className="absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 z-10">
                            <span
                              className="text-xl sm:text-2xl lg:text-3xl drop-shadow-lg"
                              aria-label={`Nationality: ${model.nationality || 'Mexico'}`}
                              title={model.nationality || 'Mexico'}
                            >
                              {getNationalityFlag(model.nationality)}
                            </span>
                          </div>

                          <div
                            className="absolute bottom-0 left-0 right-0 h-16 sm:h-20 lg:h-24 bg-gradient-to-t from-black/70 via-black/30 to-transparent"
                            aria-hidden="true"
                          />
                        </div>

                        <CardContent className="p-2 sm:p-3 lg:p-4">
                          <h2
                            className="font-bold text-sm sm:text-base lg:text-lg mb-0.5 sm:mb-1 line-clamp-1 text-gray-900"
                            itemProp="name"
                          >
                            {model.stage_name}
                          </h2>

                          <div
                            className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-xs lg:text-sm text-gray-600 mb-1 sm:mb-2"
                            itemProp="address"
                            itemScope
                            itemType="https://schema.org/PostalAddress"
                          >
                            <MapPin
                              className="h-2.5 w-2.5 sm:h-3 sm:w-3 lg:h-3.5 lg:w-3.5 flex-shrink-0 text-pink-500"
                              aria-hidden="true"
                            />
                            <span className="truncate" itemProp="addressLocality">
                              {model.city}
                            </span>
                            <span className="text-gray-400" aria-hidden="true">
                              •
                            </span>
                            <span className="truncate" itemProp="addressRegion">
                              {model.state}
                            </span>
                          </div>

                          {(model.rating ?? 0) > 0 && (
                            <div
                              className="flex items-center gap-1 text-[10px] sm:text-xs lg:text-sm mb-1 sm:mb-2"
                              itemProp="aggregateRating"
                              itemScope
                              itemType="https://schema.org/AggregateRating"
                            >
                              <Star
                                className="h-3 w-3 sm:h-3.5 sm:w-3.5 lg:h-4 lg:w-4 fill-pink-400 text-pink-400 flex-shrink-0"
                                aria-hidden="true"
                              />
                              <span className="font-semibold text-gray-900" itemProp="ratingValue">
                                {(model.rating ?? 0).toFixed(1)}
                              </span>
                              <span className="text-gray-500">
                                (<span itemProp="reviewCount">{model.total_reviews}</span>)
                              </span>
                              <meta itemProp="bestRating" content="5" />
                              <meta itemProp="worstRating" content="1" />
                            </div>
                          )}

                          <div className="flex items-center justify-between mt-1 sm:mt-2">
                            {model.age && (
                              <p className="text-[10px] sm:text-xs lg:text-sm text-gray-500">
                                Age: <span className="font-medium text-gray-700">{model.age}</span>
                              </p>
                            )}
                            {model.hourly_rate && (
                              <p className="text-[10px] sm:text-xs lg:text-sm font-semibold text-pink-600">
                                {formatPrice(model.hourly_rate)}/hr
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </article>
                ))}
              </div>
            )}

            {hasNextPage && !isLoading && !isError && (
              <div className="flex justify-center mt-6 sm:mt-8 lg:mt-10">
                <Button
                  size="lg"
                  onClick={handleLoadMore}
                  disabled={isFetchingNextPage}
                  className={`min-w-[180px] sm:min-w-[200px] gap-2 ${gradientBtnClass}`}
                  aria-label="Load more models"
                >
                  {isFetchingNextPage ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    <>Load More Models</>
                  )}
                </Button>
              </div>
            )}

            {isFetchingNextPage && (
              <div className="mt-6 sm:mt-8">
                <SkeletonGrid count={8} />
              </div>
            )}

            {!hasNextPage && filteredModels.length > 0 && !isLoading && (
              <div className="text-center mt-6 sm:mt-8 lg:mt-10">
                <p className="text-xs sm:text-sm text-gray-500">
                  You've reached the end • {filteredModels.length} {filteredModels.length === 1 ? 'model' : 'models'} shown
                </p>
              </div>
            )}
          </section>
        </main>

        <div className="h-8 sm:h-12 lg:h-16" aria-hidden="true" />
      </div>
    </>
  );
}

export default function Models(): JSX.Element {
  return (
    <ErrorBoundary>
      <ModelsPageContent />
    </ErrorBoundary>
  );
}

export {
  isoToFlag as countryFlags, // kept for compatibility
  analyticsLog,
  errorLog,
  CATEGORY_OPTIONS,
  SORT_OPTIONS,
  PAGE_SIZE,
  CACHE_TIME_MS,
  GC_TIME_MS,
  sanitizeSearchInput,
  type Model,
  type ModelPhoto,
  type ModelVideo,
  type FilterState,
  type PageData,
};

