import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { 
  Users, 
  Search, 
  Download, 
  Mail, 
  Phone, 
  Calendar, 
  DollarSign, 
  FileText,
  Eye,
  Crown,
  TrendingUp,
  Filter,
  X
} from 'lucide-react';
import { Language } from '@/lib/i18n';

interface ClientManagementProps {
  language?: Language;
}

interface Client {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  total_bookings: number;
  total_spent: number;
  last_booking_date: string | null;
  status: 'active' | 'inactive' | 'vip';
}

interface Booking {
  id: string;
  start_date: string;
  end_date: string;
  total_price: number;
  status: string;
  payment_status: string;
  packages: {
    title: string;
  };
}

interface Document {
  id: string;
  file_name: string;
  file_url: string;
  created_at: string;
}

export const ClientManagement = ({ language = 'en' }: ClientManagementProps) => {
  const isSpanish = language === 'es';
  
  const [clients, setClients] = useState<Client[]>([]);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'vip'>('all');
  
  // Detail Dialog
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientBookings, setClientBookings] = useState<Booking[]>([]);
  const [clientDocuments, setClientDocuments] = useState<Document[]>([]);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    filterClients();
  }, [searchTerm, filterStatus, clients]);

  const loadClients = async () => {
    try {
      setLoading(true);
      
      // Fetch profiles with user data
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profileError) throw profileError;

      // Fetch bookings to calculate metrics
      const { data: bookings, error: bookingError } = await supabase
        .from('bookings')
        .select('user_id, total_price, created_at, status');

      if (bookingError) throw bookingError;

      // Process client data
      const clientData: Client[] = profiles.map(profile => {
        const userBookings = bookings?.filter(b => b.user_id === profile.user_id) || [];
        const totalSpent = userBookings.reduce((sum, b) => sum + (b.total_price || 0), 0);
        const totalBookings = userBookings.length;
        const lastBooking = userBookings.length > 0 
          ? userBookings.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0]
          : null;

        // Determine status
        let status: 'active' | 'inactive' | 'vip' = 'inactive';
        if (totalSpent > 10000) {
          status = 'vip';
        } else if (totalBookings > 0 && lastBooking) {
          const daysSinceLastBooking = Math.floor(
            (new Date().getTime() - new Date(lastBooking.created_at).getTime()) / (1000 * 60 * 60 * 24)
          );
          status = daysSinceLastBooking < 180 ? 'active' : 'inactive';
        }

        return {
          id: profile.id,
          user_id: profile.user_id,
          email: '', // We'll need to get this from auth if needed
          full_name: profile.full_name,
          phone: profile.phone,
          avatar_url: profile.avatar_url,
          created_at: profile.created_at || new Date().toISOString(),
          total_bookings: totalBookings,
          total_spent: totalSpent,
          last_booking_date: lastBooking?.created_at || null,
          status
        };
      });

      setClients(clientData);
      setFilteredClients(clientData);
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

  const filterClients = () => {
    let filtered = [...clients];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(client => 
        client.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.phone?.includes(searchTerm)
      );
    }

    // Status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(client => client.status === filterStatus);
    }

    setFilteredClients(filtered);
  };

  const loadClientDetails = async (client: Client) => {
    setSelectedClient(client);
    setDetailDialogOpen(true);
    setDetailLoading(true);

    try {
      // Load bookings
      const { data: bookings, error: bookingError } = await supabase
        .from('bookings')
        .select('*, packages(title)')
        .eq('user_id', client.user_id)
        .order('created_at', { ascending: false });

      if (bookingError) throw bookingError;
      setClientBookings(bookings || []);

      // Load documents
      const { data: documents, error: docError } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', client.user_id)
        .order('created_at', { ascending: false });

      if (docError) throw docError;
      setClientDocuments(documents || []);
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const exportClientsCSV = () => {
    const headers = ['Name', 'Phone', 'Total Bookings', 'Total Spent', 'Status', 'Last Booking', 'Member Since'];
    const rows = filteredClients.map(c => [
      c.full_name || 'N/A',
      c.phone || 'N/A',
      c.total_bookings,
      c.total_spent,
      c.status,
      c.last_booking_date ? new Date(c.last_booking_date).toLocaleDateString() : 'Never',
      new Date(c.created_at).toLocaleDateString()
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clients-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();

    toast({
      title: isSpanish ? 'âœ“ Exportado' : 'âœ“ Exported',
      description: isSpanish ? 'CSV descargado exitosamente' : 'CSV downloaded successfully',
    });
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      vip: 'bg-yellow-500 text-white',
      active: 'bg-green-500 text-white',
      inactive: 'bg-gray-400 text-white'
    };

    const labels = {
      vip: isSpanish ? 'VIP' : 'VIP',
      active: isSpanish ? 'Activo' : 'Active',
      inactive: isSpanish ? 'Inactivo' : 'Inactive'
    };

    return (
      <Badge className={colors[status as keyof typeof colors]}>
        {status === 'vip' && <Crown className="w-3 h-3 mr-1" />}
        {labels[status as keyof typeof labels]}
      </Badge>
    );
  };

  const totalStats = {
    totalClients: clients.length,
    activeClients: clients.filter(c => c.status === 'active').length,
    vipClients: clients.filter(c => c.status === 'vip').length,
    totalRevenue: clients.reduce((sum, c) => sum + c.total_spent, 0),
    avgLifetimeValue: clients.length > 0 
      ? clients.reduce((sum, c) => sum + c.total_spent, 0) / clients.length 
      : 0
  };

  return (
    <> 
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  {isSpanish ? 'Total Clientes' : 'Total Clients'}
                </p>
                <p className="text-2xl font-bold">{totalStats.totalClients}</p>
              </div>
              <Users className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  {isSpanish ? 'Clientes Activos' : 'Active Clients'}
                </p>
                <p className="text-2xl font-bold text-green-600">{totalStats.activeClients}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  {isSpanish ? 'Clientes VIP' : 'VIP Clients'}
                </p>
                <p className="text-2xl font-bold text-yellow-600">{totalStats.vipClients}</p>
              </div>
              <Crown className="w-8 h-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  {isSpanish ? 'Ingresos Totales' : 'Total Revenue'}
                </p>
                <p className="text-2xl font-bold">${totalStats.totalRevenue.toLocaleString()}</p>
              </div>
              <DollarSign className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  {isSpanish ? 'Valor Promedio' : 'Avg.LTV'}
                </p>
                <p className="text-2xl font-bold">${totalStats.avgLifetimeValue.toFixed(0)}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Client Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              {isSpanish ? 'GestiÃ³n de Clientes' : 'Client Management'}
            </CardTitle>
            
            <div className="flex flex-col sm:flex-row gap-2">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder={isSpanish ? 'Buscar clientes...' : 'Search clients...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              {/* Filter */}
              <div className="flex gap-2">
                <Button
                  variant={filterStatus === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilterStatus('all')}
                >
                  {isSpanish ? 'Todos' : 'All'}
                </Button>
                <Button
                  variant={filterStatus === 'active' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilterStatus('active')}
                >
                  {isSpanish ? 'Activos' : 'Active'}
                </Button>
                <Button
                  variant={filterStatus === 'vip' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilterStatus('vip')}
                >
                  VIP
                </Button>
              </div>

              {/* Export */}
              <Button onClick={exportClientsCSV} variant="outline" size="sm" className="gap-2">
                <Download className="w-4 h-4" />
                {isSpanish ? 'Exportar' : 'Export'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              {isSpanish ? 'Cargando...' : 'Loading...'}
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {isSpanish ? 'No se encontraron clientes' : 'No clients found'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{isSpanish ? 'Cliente' : 'Client'}</TableHead>
                    <TableHead>{isSpanish ? 'Contacto' : 'Contact'}</TableHead>
                    <TableHead>{isSpanish ? 'Reservas' : 'Bookings'}</TableHead>
                    <TableHead>{isSpanish ? 'Gastado' : 'Spent'}</TableHead>
                    <TableHead>{isSpanish ? 'Ãšltima Reserva' : 'Last Booking'}</TableHead>
                    <TableHead>{isSpanish ? 'Estado' : 'Status'}</TableHead>
                    <TableHead>{isSpanish ? 'Acciones' : 'Actions'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {client.avatar_url ? (
                            <img src={client.avatar_url} alt={client.full_name || ''} className="w-8 h-8 rounded-full" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <Users className="w-4 h-4 text-primary" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{client.full_name || isSpanish ? 'Sin nombre' : 'No name'}</p>
                            <p className="text-xs text-muted-foreground">
                              {isSpanish ? 'Desde' : 'Since'} {new Date(client.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {client.phone && (
                            <div className="flex items-center gap-1 text-sm">
                              <Phone className="w-3 h-3" />
                              {client.phone}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          {client.total_bookings}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 font-semibold">
                          <DollarSign className="w-4 h-4" />
                          {client.total_spent.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        {client.last_booking_date 
                          ? new Date(client.last_booking_date).toLocaleDateString()
                          : isSpanish ? 'Nunca' : 'Never'
                        }
                      </TableCell>
                      <TableCell>{getStatusBadge(client.status)}</TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => loadClientDetails(client)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Client Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{selectedClient?.full_name || (isSpanish ? 'Detalles del Cliente' : 'Client Details')}</span>
              {selectedClient && getStatusBadge(selectedClient.status)}
            </DialogTitle>
          </DialogHeader>

          {selectedClient && (
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="overview">{isSpanish ? 'Resumen' : 'Overview'}</TabsTrigger>
                <TabsTrigger value="bookings">{isSpanish ? 'Reservas' : 'Bookings'}</TabsTrigger>
                <TabsTrigger value="documents">{isSpanish ? 'Documentos' : 'Documents'}</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">{isSpanish ? 'TelÃ©fono' : 'Phone'}</p>
                      <p className="font-medium">{selectedClient.phone || 'N/A'}</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">{isSpanish ? 'Total Reservas' : 'Total Bookings'}</p>
                      <p className="font-medium">{selectedClient.total_bookings}</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">{isSpanish ? 'Valor Total' : 'Lifetime Value'}</p>
                      <p className="font-medium">${selectedClient.total_spent.toLocaleString()}</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">{isSpanish ? 'Miembro Desde' : 'Member Since'}</p>
                      <p className="font-medium">{new Date(selectedClient.created_at).toLocaleDateString()}</p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="bookings">
                {detailLoading ? (
                  <p className="text-center py-4">{isSpanish ? 'Cargando...' : 'Loading...'}</p>
                ) : clientBookings.length === 0 ? (
                  <p className="text-center py-4 text-muted-foreground">
                    {isSpanish ? 'No hay reservas' : 'No bookings'}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {clientBookings.map((booking) => (
                      <Card key={booking.id}>
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-semibold">{booking.packages?.title}</h4>
                              <p className="text-sm text-muted-foreground">
                                {booking.start_date} - {booking.end_date}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold">${booking.total_price.toLocaleString()}</p>
                              <Badge variant={booking.status === 'confirmed' ? 'default' : 'secondary'}>
                                {booking.status}
                              </Badge>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="documents">
                {detailLoading ? (
                  <p className="text-center py-4">{isSpanish ? 'Cargando...' : 'Loading...'}</p>
                ) : clientDocuments.length === 0 ? (
                  <p className="text-center py-4 text-muted-foreground">
                    {isSpanish ? 'No hay documentos' : 'No documents'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {clientDocuments.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          <div>
                            <p className="text-sm font-medium">{doc.file_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(doc.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(doc.file_url, '_blank')}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

