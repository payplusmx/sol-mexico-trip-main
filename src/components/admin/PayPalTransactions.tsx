import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Receipt, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface PayPalTransactionsProps {
  open: boolean;
  onClose: () => void;
  language: Language;
}

export const PayPalTransactions = ({ open, onClose, language }: PayPalTransactionsProps) => {
  const isSpanish = language === 'es';
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (open) {
      loadTransactions();
    }
  }, [open]);

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('paypal_transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setTransactions(data || []);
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

  const filteredTransactions = transactions.filter(tx =>
    tx.payer_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.transaction_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.module_type?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: any; label: { en: string; es: string } }> = {
      COMPLETED: { variant: 'default', label: { en: 'Completed', es: 'Completado' } },
      PENDING: { variant: 'secondary', label: { en: 'Pending', es: 'Pendiente' } },
      FAILED: { variant: 'destructive', label: { en: 'Failed', es: 'Fallido' } },
    };

    const config = statusMap[status] || statusMap.PENDING;
    return (
      <Badge variant={config.variant}>
        {isSpanish ? config.label.es : config.label.en}
      </Badge>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="w-5 h-5" />
            {isSpanish ? 'Transacciones PayPal' : 'PayPal Transactions'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={isSpanish ? 'Buscar por email, ID o módulo...' : 'Search by email, ID or module...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-md"
            />
          </div>

          {loading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              {isSpanish ? 'No hay transacciones' : 'No transactions found'}
            </p>
          ) : (
            <div className="border border-border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{isSpanish ? 'Fecha' : 'Date'}</TableHead>
                    <TableHead>{isSpanish ? 'ID Transacción' : 'Transaction ID'}</TableHead>
                    <TableHead>{isSpanish ? 'Email' : 'Email'}</TableHead>
                    <TableHead>{isSpanish ? 'Módulo' : 'Module'}</TableHead>
                    <TableHead>{isSpanish ? 'Monto' : 'Amount'}</TableHead>
                    <TableHead>{isSpanish ? 'Estado' : 'Status'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell className="text-sm">
                        {new Date(tx.created_at).toLocaleDateString(isSpanish ? 'es-ES' : 'en-US')}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {tx.transaction_id.substring(0, 12)}...
                      </TableCell>
                      <TableCell className="text-sm">{tx.payer_email}</TableCell>
                      <TableCell className="text-sm capitalize">
                        {tx.module_type.replace(/_/g, ' ')}
                      </TableCell>
                      <TableCell className="font-semibold">
                        {tx.amount} {tx.currency}
                      </TableCell>
                      <TableCell>{getStatusBadge(tx.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
