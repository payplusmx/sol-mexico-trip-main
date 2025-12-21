import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Package, MapPin, Star, FileText, Calendar, Tag, Home, Download, Eye, EyeOff, Image as ImageIcon, ListChecks, TagsIcon, CalendarDays, DollarSign, CreditCard, Users, CheckCircle, XCircle, Crown, Settings, Activity, Globe, Shield, Search, FolderTree, UserCircle, Heart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Language } from '@/lib/i18n';
import { packages, destinations, extras, tags, listings, pages, bookings } from '@/services/api';
import { toast } from '@/hooks/use-toast';
import { mexicanStates } from '@/data/mexicanStates';
import { PackageForm } from '@/components/admin/PackageForm';
import { TagForm } from '@/components/admin/TagForm';
import { ExtraForm } from '@/components/admin/ExtraForm';
import { EnhancedPageForm } from '@/components/admin/EnhancedPageForm';
import { ListingForm } from '@/components/admin/ListingForm';
import { PackageGallery } from '@/components/admin/PackageGallery';
import { PackageExtras } from '@/components/admin/PackageExtras';
import { PackageTags } from '@/components/admin/PackageTags';
import { AvailabilityCalendar } from '@/components/admin/AvailabilityCalendar';
import { PricingTiers } from '@/components/admin/PricingTiers';
import { PaymentConfig } from '@/components/admin/PaymentConfig';
import { ModelMediaManager } from '@/components/admin/ModelMediaManager';
import { SEOEditor } from '@/components/admin/SEOEditor';
import { ModelForm } from '@/components/admin/ModelForm';

import { AuditLogs } from '@/components/admin/AuditLogs';
import { SystemSettings } from '@/components/admin/SystemSettings';
import { UserManagement } from '@/components/admin/UserManagement';
import { LocalizationPanel } from '@/components/admin/LocalizationPanel';
import { ModuleRegistry } from '@/components/admin/ModuleRegistry';
import { SEOMetadataPanel } from '@/components/admin/SEOMetadataPanel';
import { CategoryManager } from '@/components/admin/CategoryManager';
import { FooterBanners } from '@/components/admin/FooterBanners';
import { ContactSettings } from '@/components/admin/ContactSettings';
import { ContentSettings } from '@/components/admin/ContentSettings';
import { AuditSystem } from '@/components/admin/AuditSystem';
import { DestinationForm } from '@/components/admin/DestinationForm';
import { ClientManagement } from '@/components/admin/ClientManagement';
import { modelsAPI, creatorsAPI } from '@/lib/api';
import { supabase } from '@/integrations/supabase/client';

interface AdminProps {
  language: Language;
}

export const Admin = ({ language }: AdminProps) => {
  const isSpanish = language === 'es';
  
  const [packagesData, setPackagesData] = useState<any[]>([]);
  const [destinationsData, setDestinationsData] = useState<any[]>([]);
  const [extrasData, setExtrasData] = useState<any[]>([]);
  const [tagsData, setTagsData] = useState<any[]>([]);
  const [pagesData, setPagesData] = useState<any[]>([]);
  const [listingsData, setListingsData] = useState<any[]>([]);
  const [bookingsData, setBookingsData] = useState<any[]>([]);
  const [modelsData, setModelsData] = useState<any[]>([]);
  const [creatorsData, setCreatorsData] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(false);

  // Form modals
  const [packageFormOpen, setPackageFormOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<any>(null);
  
  const [tagFormOpen, setTagFormOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState<any>(null);

  const [extraFormOpen, setExtraFormOpen] = useState(false);
  const [selectedExtra, setSelectedExtra] = useState<any>(null);

  const [pageFormOpen, setPageFormOpen] = useState(false);
  const [selectedPage, setSelectedPage] = useState<any>(null);

  const [listingFormOpen, setListingFormOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<any>(null);

  const [destinationFormOpen, setDestinationFormOpen] = useState(false);
  const [selectedDestination, setSelectedDestination] = useState<any>(null);

  const [modelFormOpen, setModelFormOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<any>(null);
  const [modelMediaOpen, setModelMediaOpen] = useState(false);
  const [selectedModelIdForMedia, setSelectedModelIdForMedia] = useState<string | null>(null);

  const [creatorFormOpen, setCreatorFormOpen] = useState(false);
  const [selectedCreator, setSelectedCreator] = useState<any>(null);

  const [seoEditorOpen, setSeoEditorOpen] = useState(false);
  const [seoEntityType, setSeoEntityType] = useState<'package' | 'model' | 'listing' | 'page' | 'destination'>('package');
  const [seoEntityId, setSeoEntityId] = useState<string>('');
  const [bannersOpen, setBannersOpen] = useState(false);

  const [galleryOpen, setGalleryOpen] = useState(false);
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [availabilityOpen, setAvailabilityOpen] = useState(false);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [paymentConfigOpen, setPaymentConfigOpen] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [mdls, dests, pkgs, bkgs, creators] = await Promise.all([
        modelsAPI.getAll(),
        supabase.from('destinations').select('*'). order('state', { ascending: true }),
        supabase.from('packages').select('*'). order('created_at', { ascending: false }),
        supabase.from('bookings').select('*, profiles(full_name), packages(title)').order('created_at', { ascending: false }),
        creatorsAPI.getAll(),
      ]);

      setModelsData(mdls || []);
      setDestinationsData(dests.data || []);
      setPackagesData(pkgs.data || []);
      setBookingsData(bkgs.data || []);
      setCreatorsData(creators || []);
      
      setExtrasData([]);
      setTagsData([]);
      setPagesData([]);
      setListingsData([]);
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleVisibility = async (id: string, currentVisible: boolean, resource: string) => {
    try {
      if (resource === 'packages') {
        await packages.toggleVisibility(id, ! currentVisible);
      } else if (resource === 'pages') {
        await pages.toggleVisibility(id, !currentVisible);
      } else if (resource === 'listings') {
        await listings.toggleVisibility(id, !currentVisible);
      }
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDeletePackage = async (id: string) => {
    if (! confirm(isSpanish ? 'Â¿Eliminar este paquete?' : 'Delete this package? ')) return;
    
    try {
      await packages.delete(id);
      toast({
        title: isSpanish ? 'Eliminado' : 'Deleted',
        description: isSpanish ?  'Paquete eliminado' : 'Package deleted',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDeleteTag = async (id: string) => {
    if (!confirm(isSpanish ? 'Â¿Eliminar esta etiqueta?' : 'Delete this tag?')) return;
    
    try {
      await tags.delete(id);
      toast({
        title: isSpanish ? 'Eliminado' : 'Deleted',
        description: isSpanish ? 'Etiqueta eliminada' : 'Tag deleted',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDeleteExtra = async (id: string) => {
    if (!confirm(isSpanish ? 'Â¿Eliminar este servicio?' : 'Delete this service?')) return;
    
    try {
      await extras.delete(id);
      toast({
        title: isSpanish ?  'Eliminado' : 'Deleted',
        description: isSpanish ? 'Servicio eliminado' : 'Service deleted',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDeletePage = async (id: string) => {
    if (!confirm(isSpanish ?  'Â¿Eliminar esta pÃ¡gina?' : 'Delete this page?')) return;
    
    try {
      await pages.delete(id);
      toast({
        title: isSpanish ?  'Eliminado' : 'Deleted',
        description: isSpanish ? 'PÃ¡gina eliminada' : 'Page deleted',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDeleteListing = async (id: string) => {
    if (! confirm(isSpanish ? 'Â¿Eliminar esta propiedad?' : 'Delete this listing?')) return;
    
    try {
      await listings.delete(id);
      toast({
        title: isSpanish ? 'Eliminado' : 'Deleted',
        description: isSpanish ? 'Propiedad eliminada' : 'Listing deleted',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ?  'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDeleteDestination = async (id: string) => {
    if (!confirm(isSpanish ? 'Â¿Eliminar este destino?' : 'Delete this destination?')) return;
    
    try {
      const { error } = await supabase
        .from('destinations')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast({
        title: isSpanish ? 'Eliminado' : 'Deleted',
        description: isSpanish ? 'Destino eliminado' : 'Destination deleted',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const populateAllStates = async () => {
    if (! confirm(isSpanish ? 'Â¿Crear destinos para todos los 32 estados de MÃ©xico?' : 'Create destinations for all 32 Mexican states? ')) return;
    
    try {
      setLoading(true);
      const destinationsToCreate = mexicanStates.map(stateData => ({
        name: stateData.state,
        state: stateData.state,
        description: `${isSpanish ? 'Explora' : 'Explore'} ${stateData.state}`,
      }));

      const { error } = await supabase
        . from('destinations')
        .insert(destinationsToCreate);

      if (error) throw error;
      
      toast({
        title: isSpanish ? 'Ã‰xito' : 'Success',
        description: isSpanish ? 'Todos los estados agregados' : 'All states added',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteModel = async (id: string) => {
    if (!confirm(isSpanish ? 'Â¿Eliminar este modelo?' : 'Delete this model?')) return;
    
    try {
      await modelsAPI.delete(id);
      toast({
        title: isSpanish ?  'Eliminado' : 'Deleted',
        description: isSpanish ? 'Modelo eliminado' : 'Model deleted',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleToggleModelActive = async (id: string, isActive: boolean) => {
    try {
      await modelsAPI.toggleActive(id, ! isActive);
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleToggleModelVerified = async (id: string, isVerified: boolean) => {
    try {
      await modelsAPI.toggleVerified(id, ! isVerified);
      toast({
        title: isSpanish ?  'Actualizado' : 'Updated',
        description: isSpanish ?  'Estado de verificaciÃ³n actualizado' : 'Verification status updated',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ?  'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleToggleModelVIP = async (id: string, isVip: boolean) => {
    try {
      await modelsAPI.toggleVIP(id, !isVip);
      toast({
        title: isSpanish ? 'Actualizado' : 'Updated',
        description: isSpanish ? 'Estado VIP actualizado' : 'VIP status updated',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  // Creator handlers
  const handleDeleteCreator = async (id: string) => {
    if (! confirm(isSpanish ? 'Â¿Eliminar esta creadora?' : 'Delete this creator?')) return;
    
    try {
      await creatorsAPI.delete(id);
      toast({
        title: isSpanish ? 'Eliminado' : 'Deleted',
        description: isSpanish ? 'Creadora eliminada' : 'Creator deleted',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleToggleCreatorActive = async (id: string, isActive: boolean) => {
    try {
      await creatorsAPI.toggleActive(id, !isActive);
      toast({
        title: isSpanish ? 'Actualizado' : 'Updated',
        description: isSpanish ? 'Estado actualizado' : 'Status updated',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleToggleCreatorVerified = async (id: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'verified' ? 'pending' : 'verified';
      await creatorsAPI.toggleVerified(id, newStatus);
      toast({
        title: isSpanish ? 'Actualizado' : 'Updated',
        description: isSpanish ? 'Estado de verificaciÃ³n actualizado' : 'Verification status updated',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const exportBookingsCSV = () => {
    const headers = ['ID', 'Guest', 'Package', 'Start Date', 'End Date', 'Travelers', 'Price', 'Status', 'Payment'];
    const rows = bookingsData.map(b => [
      b.id,
      b.profiles?. full_name || 'N/A',
      b.packages?.title || 'N/A',
      b.start_date,
      b.end_date,
      b.traveler_count,
      b.total_price,
      b.status,
      b.payment_status,
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };
    return (
    <div className="min-h-screen py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">
              {isSpanish ? 'Panel de AdministraciÃ³n' : 'Admin Panel'}
            </h1>
            <p className="text-muted-foreground">
              {isSpanish ?  'Gestiona todo el contenido del sitio' : 'Manage all site content'}
            </p>
          </div>
          <Button onClick={() => setPaymentConfigOpen(true)} variant="outline" className="gap-2">
            <CreditCard className="w-4 h-4" />
            {isSpanish ?  'Configurar Pagos' : 'Payment Config'}
          </Button>
        </div>

        <Tabs defaultValue="packages" className="space-y-6">
          <TabsList className="bg-card flex-wrap">
            <TabsTrigger value="packages" className="gap-2">
              <Package className="w-4 h-4" />
              {isSpanish ?  'Paquetes' : 'Packages'}
            </TabsTrigger>
            <TabsTrigger value="destinations" className="gap-2">
              <MapPin className="w-4 h-4" />
              {isSpanish ?  'Destinos' : 'Destinations'}
            </TabsTrigger>
            <TabsTrigger value="extras" className="gap-2">
              <Star className="w-4 h-4" />
              {isSpanish ? 'Extras' : 'Extras'}
            </TabsTrigger>
            <TabsTrigger value="tags" className="gap-2">
              <Tag className="w-4 h-4" />
              {isSpanish ?  'Etiquetas' : 'Tags'}
            </TabsTrigger>
            <TabsTrigger value="listings" className="gap-2">
              <Home className="w-4 h-4" />
              {isSpanish ? 'Propiedades' : 'Listings'}
            </TabsTrigger>
            <TabsTrigger value="pages" className="gap-2">
              <FileText className="w-4 h-4" />
              {isSpanish ?  'PÃ¡ginas' : 'Pages'}
            </TabsTrigger>
            <TabsTrigger value="bookings" className="gap-2">
              <Calendar className="w-4 h-4" />
              {isSpanish ? 'Reservas' : 'Bookings'}
            </TabsTrigger>
            <TabsTrigger value="clients" className="gap-2">
              <UserCircle className="w-4 h-4" />
              {isSpanish ?  'Clientes' : 'Clients'}
            </TabsTrigger>
            <TabsTrigger value="models" className="gap-2">
              <Users className="w-4 h-4" />
              {isSpanish ? 'Modelos' : 'Models'}
            </TabsTrigger>
            <TabsTrigger value="creators" className="gap-2 bg-gradient-to-r from-pink-100 to-cyan-100">
              <Heart className="w-4 h-4 text-pink-500" />
              <span className="bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent font-semibold">
                Creators
              </span>
            </TabsTrigger>
            <TabsTrigger value="system" className="gap-2">
              <Settings className="w-4 h-4" />
              System
            </TabsTrigger>
            <TabsTrigger value="users-mgmt" className="gap-2">
              <Shield className="w-4 h-4" />
              Users
            </TabsTrigger>
            <TabsTrigger value="localization" className="gap-2">
              <Globe className="w-4 h-4" />
              i18n
            </TabsTrigger>
            <TabsTrigger value="modules" className="gap-2">
              <Package className="w-4 h-4" />
              Modules
            </TabsTrigger>
            <TabsTrigger value="audit" className="gap-2">
              <Activity className="w-4 h-4" />
              Audit
            </TabsTrigger>
            <TabsTrigger value="site-audit" className="gap-2">
              <Shield className="w-4 h-4" />
              Site Audit
            </TabsTrigger>
            <TabsTrigger value="seo" className="gap-2">
              <Search className="w-4 h-4" />
              SEO
            </TabsTrigger>
            <TabsTrigger value="categories" className="gap-2">
              <FolderTree className="w-4 h-4" />
              Categories
            </TabsTrigger>
            <TabsTrigger value="banners" className="gap-2">
              <ImageIcon className="w-4 h-4" />
              Banners
            </TabsTrigger>
            <TabsTrigger value="contact" className="gap-2">
              <Settings className="w-4 h-4" />
              Contact
            </TabsTrigger>
            <TabsTrigger value="content" className="gap-2">
              <FileText className="w-4 h-4" />
              Content
            </TabsTrigger>
          </TabsList>

          {/* PACKAGES TAB */}
          <TabsContent value="packages">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{isSpanish ?  'Gestionar Paquetes' : 'Manage Packages'}</CardTitle>
                <Button className="gap-2" onClick={() => { setSelectedPackage(null); setPackageFormOpen(true); }}>
                  <Plus className="w-4 h-4" />
                  {isSpanish ?  'AÃ±adir Paquete' : 'Add Package'}
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {packagesData.map((pkg) => (
                    <div key={pkg.id} className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground">{pkg.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {pkg.destinations?.name} â€¢ ${pkg.price} â€¢ {pkg.duration} {isSpanish ? 'dÃ­as' : 'days'}
                        </p>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <Button variant="outline" size="sm" onClick={() => handleToggleVisibility(pkg.id, pkg.visible, 'packages')} title={pkg.visible ?  'Visible' : 'Hidden'}>
                          {pkg.visible ?  <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => { setSelectedPackageId(pkg.id); setGalleryOpen(true); }} title="Gallery">
                          <ImageIcon className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => { setSelectedPackageId(pkg.id); setAvailabilityOpen(true); }} title="Availability">
                          <CalendarDays className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => { setSelectedPackageId(pkg.id); setPricingOpen(true); }} title="Pricing">
                          <DollarSign className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => { setSelectedPackageId(pkg.id); setExtrasOpen(true); }} title="Extras">
                          <ListChecks className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => { setSelectedPackageId(pkg.id); setTagsOpen(true); }} title="Tags">
                          <TagsIcon className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => { setSelectedPackage(pkg); setPackageFormOpen(true); }}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDeletePackage(pkg.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* DESTINATIONS TAB */}
          <TabsContent value="destinations">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{isSpanish ? 'Gestionar Destinos' : 'Manage Destinations'}</CardTitle>
                <div className="flex gap-2">
                  <Button className="gap-2" onClick={() => { setSelectedDestination(null); setDestinationFormOpen(true); }}>
                    <Plus className="w-4 h-4" />
                    {isSpanish ? 'AÃ±adir Destino' : 'Add Destination'}
                  </Button>
                  <Button onClick={populateAllStates} variant="outline" className="gap-2">
                    <MapPin className="w-4 h-4" />
                    {isSpanish ? 'Poblar 32 Estados' : 'Populate 32 States'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {destinationsData.map((dest) => (
                    <div key={dest.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div>
                        <h3 className="font-semibold text-foreground">{dest.name}</h3>
                        <p className="text-sm text-muted-foreground">{dest.state}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => { setSeoEntityType('destination'); setSeoEntityId(dest.id); setSeoEditorOpen(true); }}>
                          <Search className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => { setSelectedDestination(dest); setDestinationFormOpen(true); }}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDeleteDestination(dest.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* EXTRAS TAB */}
          <TabsContent value="extras">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{isSpanish ? 'Gestionar Servicios Extra' : 'Manage Extra Services'}</CardTitle>
                <Button className="gap-2" onClick={() => { setSelectedExtra(null); setExtraFormOpen(true); }}>
                  <Plus className="w-4 h-4" />
                  {isSpanish ? 'AÃ±adir Servicio' : 'Add Service'}
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {extrasData.map((extra) => (
                    <div key={extra.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div>
                        <h3 className="font-semibold text-foreground">{extra.name}</h3>
                        <p className="text-sm text-muted-foreground">{extra.category} â€¢ ${extra.price}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => { setSelectedExtra(extra); setExtraFormOpen(true); }}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDeleteExtra(extra.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAGS TAB */}
          <TabsContent value="tags">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{isSpanish ? 'Gestionar Etiquetas' : 'Manage Tags'}</CardTitle>
                <Button className="gap-2" onClick={() => { setSelectedTag(null); setTagFormOpen(true); }}>
                  <Plus className="w-4 h-4" />
                  {isSpanish ?  'AÃ±adir Etiqueta' : 'Add Tag'}
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {tagsData.map((tag) => (
                    <div key={tag.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div>
                        <h3 className="font-semibold text-foreground">{tag.name}</h3>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => { setSelectedTag(tag); setTagFormOpen(true); }}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDeleteTag(tag.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* LISTINGS TAB */}
          <TabsContent value="listings">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{isSpanish ? 'Propiedades Estilo Airbnb' : 'Airbnb-style Listings'}</CardTitle>
                <Button className="gap-2" onClick={() => { setSelectedListing(null); setListingFormOpen(true); }}>
                  <Plus className="w-4 h-4" />
                  {isSpanish ? 'AÃ±adir Propiedad' : 'Add Listing'}
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {listingsData.map((listing) => (
                    <div key={listing.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div>
                        <h3 className="font-semibold text-foreground">{listing.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {listing.destinations?.name} â€¢ ${listing.price_per_night}/night â€¢ {listing.max_guests} guests
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleToggleVisibility(listing.id, listing.visible, 'listings')}>
                          {listing.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => { setSelectedListing(listing); setListingFormOpen(true); }}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDeleteListing(listing.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* PAGES TAB */}
          <TabsContent value="pages">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{isSpanish ?  'GestiÃ³n de PÃ¡ginas (CMS)' : 'Page Management (CMS)'}</CardTitle>
                <Button className="gap-2" onClick={() => { setSelectedPage(null); setPageFormOpen(true); }}>
                  <Plus className="w-4 h-4" />
                  {isSpanish ?  'AÃ±adir PÃ¡gina' : 'Add Page'}
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {pagesData.map((page) => (
                    <div key={page.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div>
                        <h3 className="font-semibold text-foreground">{page.title}</h3>
                        <p className="text-sm text-muted-foreground">/{page.slug}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleToggleVisibility(page.id, page.visible, 'pages')}>
                          {page.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => { setSelectedPage(page); setPageFormOpen(true); }}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDeletePage(page.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* BOOKINGS TAB */}
          <TabsContent value="bookings">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{isSpanish ? 'Todas las Reservas' : 'All Bookings'}</CardTitle>
                <Button onClick={exportBookingsCSV} variant="outline" className="gap-2">
                  <Download className="w-4 h-4" />
                  {isSpanish ?  'Exportar CSV' : 'Export CSV'}
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {bookingsData.map((booking) => (
                    <div key={booking.id} className="p-4 border border-border rounded-lg">
                      <div className="flex justify-between">
                        <div>
                          <h3 className="font-semibold text-foreground">{booking.packages?.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            {booking.profiles?.full_name} â€¢ {booking.start_date} - {booking.end_date}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">${booking.total_price}</p>
                          <p className="text-sm text-muted-foreground">{booking.status}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* CLIENTS TAB */}
          <TabsContent value="clients">
            <ClientManagement language={language} />
          </TabsContent>

          {/* MODELS TAB */}
          <TabsContent value="models">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{isSpanish ? 'Gestionar Modelos' : 'Manage Models'}</CardTitle>
                <Button className="gap-2" onClick={() => { setSelectedModel(null); setModelFormOpen(true); }}>
                  <Plus className="w-4 h-4" />
                  {isSpanish ? 'AÃ±adir Modelo' : 'Add Model'}
                </Button>
              </CardHeader>
              <CardContent>
                {loading ?  (
                  <p className="text-muted-foreground text-center py-4">{isSpanish ? 'Cargando.. .' : 'Loading...'}</p>
                ) : modelsData.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">{isSpanish ? 'No hay modelos.AÃ±ade uno nuevo.' : 'No models.Add a new one.'}</p>
                ) : (
                  <div className="space-y-3">
                    {modelsData.map((model) => (
                      <div key={model.id} className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-foreground">{model.stage_name}</h3>
                            {model.is_verified && <CheckCircle className="w-4 h-4 text-green-500" />}
                            {model.is_vip && <Crown className="w-4 h-4 text-yellow-500" />}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {model.city}, {model.state} â€¢ {model.hourly_rate ?  `$${model.hourly_rate}/hr` : 'No rate set'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {model.is_active ? (isSpanish ? 'Activo' : 'Active') : (isSpanish ?  'Inactivo' : 'Inactive')}
                          </p>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          <Button variant="outline" size="sm" onClick={() => handleToggleModelActive(model.id, model.is_active)} title={model.is_active ? 'Deactivate' : 'Activate'}>
                            {model.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleToggleModelVerified(model.id, model.is_verified)} title={model.is_verified ?  'Unverify' : 'Verify'}>
                            <CheckCircle className={`w-4 h-4 ${model.is_verified ? 'text-green-500' : ''}`} />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleToggleModelVIP(model.id, model.is_vip)} title={model.is_vip ? 'Remove VIP' : 'Make VIP'}>
                            <Crown className={`w-4 h-4 ${model.is_vip ? 'text-yellow-500' : ''}`} />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => { setSelectedModelIdForMedia(model.id); setModelMediaOpen(true); }} title="Manage Media">
                            <ImageIcon className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => { setSeoEntityType('model'); setSeoEntityId(model.id); setSeoEditorOpen(true); }} title="SEO">
                            <Search className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => { setSelectedModel(model); setModelFormOpen(true); }}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDeleteModel(model.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* CREATORS TAB - OrgazumFans */}
          <TabsContent value="creators">
            <Card className="border-pink-200">
              <CardHeader className="flex flex-row items-center justify-between bg-gradient-to-r from-pink-50 to-cyan-50">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-pink-500" />
                    <span className="bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent">
                      {isSpanish ?  'Gestionar Creadoras - OrgazumFans' : 'Manage Creators - OrgazumFans'}
                    </span>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {creatorsData.length} {isSpanish ?  'creadoras registradas' : 'creators registered'}
                  </p>
                </div>
                <Button 
                  className="gap-2 bg-gradient-to-r from-pink-500 to-cyan-500 hover:from-pink-600 hover:to-cyan-600" 
                  onClick={() => { setSelectedCreator(null); setCreatorFormOpen(true); }}
                >
                  <Plus className="w-4 h-4" />
                  {isSpanish ? 'Nueva Creadora' : 'New Creator'}
                </Button>
              </CardHeader>
              <CardContent className="pt-6">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500 mx-auto"></div>
                    <p className="text-muted-foreground mt-2">{isSpanish ? 'Cargando...' : 'Loading...'}</p>
                  </div>
                ) : creatorsData.length === 0 ?  (
                  <div className="text-center py-8">
                    <Heart className="w-12 h-12 text-pink-300 mx-auto mb-3" />
                    <p className="text-muted-foreground">{isSpanish ? 'No hay creadoras.AÃ±ade una nueva.' : 'No creators.Add a new one.'}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {creatorsData.map((creator) => (
                      <div key={creator.id} className="flex items-center justify-between p-4 border border-pink-100 rounded-lg hover:bg-gradient-to-r hover:from-pink-50/50 hover:to-cyan-50/50 transition-colors">
                        <div className="flex items-center gap-4">
                          <Avatar className="w-12 h-12 border-2 border-pink-300">
                            <AvatarImage src={creator.profile_image_url} />
                            <AvatarFallback className="bg-gradient-to-r from-pink-200 to-cyan-200">
                              {creator.username?.[0]?.toUpperCase() || '? '}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-foreground">@{creator.username}</h3>
                              {creator.verification_status === 'verified' && (
                                <Badge className="bg-cyan-500 text-white text-xs">
                                  <CheckCircle className="w-3 h-3 mr-1" /> Verified
                                </Badge>
                              )}
                              <Badge variant="outline" className="border-pink-300 text-pink-600 text-xs">
                                {creator.category}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{creator.display_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {creator.location} â€¢ {creator.total_subscribers?. toLocaleString() || 0} subscribers â€¢ {creator.price}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleCreatorActive(creator.id, creator.is_active)}
                            title={creator.is_active ? 'Deactivate' : 'Activate'}
                            className="border-pink-200"
                          >
                            {creator.is_active ? <Eye className="w-4 h-4 text-green-500" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleCreatorVerified(creator.id, creator.verification_status)}
                            title={creator.verification_status === 'verified' ? 'Unverify' : 'Verify'}
                            className="border-pink-200"
                          >
                            <CheckCircle className={`w-4 h-4 ${creator.verification_status === 'verified' ? 'text-cyan-500' : 'text-gray-400'}`} />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => { setSelectedCreator(creator); setCreatorFormOpen(true); }}
                            className="border-pink-200"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleDeleteCreator(creator.id)}
                            className="border-pink-200 hover:bg-red-50 hover:border-red-300"
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* SYSTEM SETTINGS TAB */}
          <TabsContent value="system">
            <SystemSettings />
          </TabsContent>

          {/* USER MANAGEMENT TAB */}
          <TabsContent value="users-mgmt">
            <UserManagement />
          </TabsContent>

          {/* LOCALIZATION TAB */}
          <TabsContent value="localization">
            <LocalizationPanel />
          </TabsContent>

          {/* MODULE REGISTRY TAB */}
          <TabsContent value="modules">
            <ModuleRegistry />
          </TabsContent>

          {/* AUDIT LOGS TAB */}
          <TabsContent value="audit">
            <AuditLogs />
          </TabsContent>

          {/* SITE AUDIT TAB */}
          <TabsContent value="site-audit">
            <AuditSystem />
          </TabsContent>

          {/* SEO METADATA TAB */}
          <TabsContent value="seo">
            <SEOMetadataPanel />
          </TabsContent>

          {/* CATEGORIES TAB */}
          <TabsContent value="categories">
            <CategoryManager />
          </TabsContent>

          {/* BANNERS TAB */}
          <TabsContent value="banners">
            <Card>
              <CardHeader>
                <CardTitle>{isSpanish ?  'Gestionar Banners del Footer' : 'Manage Footer Banners'}</CardTitle>
              </CardHeader>
              <CardContent>
                <Button onClick={() => setBannersOpen(true)} className="gap-2">
                  <Plus className="w-4 h-4" />
                  {isSpanish ? 'Gestionar Banners' : 'Manage Banners'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* CONTACT TAB */}
          <TabsContent value="contact">
            <ContactSettings />
          </TabsContent>

          {/* CONTENT TAB */}
          <TabsContent value="content">
            <ContentSettings />
          </TabsContent>
        </Tabs>
      </div>
            {/* Form Modals */}
      <PackageForm
        open={packageFormOpen}
        onClose={() => setPackageFormOpen(false)}
        onSuccess={loadData}
        language={language}
        packageData={selectedPackage}
      />

      <TagForm
        open={tagFormOpen}
        onClose={() => setTagFormOpen(false)}
        onSuccess={loadData}
        language={language}
        tagData={selectedTag}
      />

      <ExtraForm
        open={extraFormOpen}
        onClose={() => setExtraFormOpen(false)}
        onSuccess={loadData}
        language={language}
        extraData={selectedExtra}
      />

      <ListingForm
        open={listingFormOpen}
        onClose={() => setListingFormOpen(false)}
        onSuccess={loadData}
        language={language}
        listingData={selectedListing}
      />

      <ModelForm
        open={modelFormOpen}
        onClose={() => setModelFormOpen(false)}
        onSuccess={loadData}
        language={language}
        modelData={selectedModel}
      />

      

      <DestinationForm
        open={destinationFormOpen}
        onClose={() => setDestinationFormOpen(false)}
        onSuccess={loadData}
        language={language}
        destinationData={selectedDestination}
      />

      <EnhancedPageForm
        open={pageFormOpen}
        onClose={() => setPageFormOpen(false)}
        onSuccess={loadData}
        language={language}
        pageData={selectedPage}
      />

      <ModelMediaManager
        open={modelMediaOpen}
        onClose={() => {
          setModelMediaOpen(false);
          setSelectedModelIdForMedia(null);
        }}
        modelId={selectedModelIdForMedia || ''}
        language={language}
      />

      {/* Package Management Modals */}
      {selectedPackageId && (
        <>
          <PackageGallery
            open={galleryOpen}
            onClose={() => setGalleryOpen(false)}
            packageId={selectedPackageId}
            language={language}
          />
          <PackageExtras
            open={extrasOpen}
            onClose={() => setExtrasOpen(false)}
            packageId={selectedPackageId}
            language={language}
          />
          <PackageTags
            open={tagsOpen}
            onClose={() => setTagsOpen(false)}
            packageId={selectedPackageId}
            language={language}
          />
          <AvailabilityCalendar
            open={availabilityOpen}
            onClose={() => setAvailabilityOpen(false)}
            packageId={selectedPackageId}
            language={language}
          />
          <PricingTiers
            open={pricingOpen}
            onClose={() => setPricingOpen(false)}
            packageId={selectedPackageId}
            language={language}
          />
        </>
      )}

      <PaymentConfig
        open={paymentConfigOpen}
        onClose={() => setPaymentConfigOpen(false)}
        language={language}
      />

      {seoEditorOpen && seoEntityId && (
        <Dialog open={seoEditorOpen} onOpenChange={setSeoEditorOpen}>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{isSpanish ?  'Editor SEO' : 'SEO Editor'}</DialogTitle>
            </DialogHeader>
            <SEOEditor
              entityType={seoEntityType}
              entityId={seoEntityId}
              language={language}
              onSave={() => {
                setSeoEditorOpen(false);
                loadData();
              }}
            />
          </DialogContent>
        </Dialog>
      )}

      <FooterBanners
        open={bannersOpen}
        onClose={() => setBannersOpen(false)}
        language={language}
      />
    </div>
  );
};
