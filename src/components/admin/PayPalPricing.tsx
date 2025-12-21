import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { DollarSign, Edit, Trash2 } from 'lucide-react';

interface PayPalPricingProps {
  open: boolean;
  onClose: () => void;
  language: Language;
}

export const PayPalPricing = ({ open, onClose, language }: PayPalPricingProps) => {
  const isSpanish = language === 'es';
  const [pricing, setPricing] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);

  useEffect(() => {
    if (open) {
      loadPricing();
    }
  }, [open]);

  const loadPricing = async () => {
    try {
      const { data, error } = await supabase
        .from('paypal_pricing')
        .select('*')
        .order('module_type');

      if (error) throw error;
      setPricing(data || []);
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleUpdate = async (id: string, updates: any) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('paypal_pricing')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      toast({
        title: isSpanish ? 'Actualizado' : 'Updated',
        description: isSpanish ? 'Precio actualizado' : 'Price updated',
      });

      loadPricing();
      setEditItem(null);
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

  const handleToggleActive = async (id: string, isActive: boolean) => {
    await handleUpdate(id, { is_active: !isActive });
  };

  const moduleTypeLabels: Record<string, { en: string; es: string }> = {
    model_vip_upgrade: { en: 'Model VIP Upgrade', es: 'Upgrade VIP Modelo' },
    model_verification: { en: 'Model Verification', es: 'Verificación Modelo' },
    booking_deposit: { en: 'Booking Deposit', es: 'Depósito Reserva' },
    event_ticket: { en: 'Event Ticket', es: 'Boleto Evento' },
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            {isSpanish ? 'Precios PayPal' : 'PayPal Pricing'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {pricing.map((item) => (
            <div key={item.id} className="p-4 border border-border rounded-lg space-y-3">
              {editItem?.id === item.id ? (
                <div className="space-y-3">
                  <div>
                    <Label>{isSpanish ? 'Precio' : 'Price'}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={editItem.price}
                      onChange={(e) => setEditItem({ ...editItem, price: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>{isSpanish ? 'Moneda' : 'Currency'}</Label>
                    <Input
                      value={editItem.currency}
                      onChange={(e) => setEditItem({ ...editItem, currency: e.target.value.toUpperCase() })}
                      maxLength={3}
                    />
                  </div>
                  <div>
                    <Label>{isSpanish ? 'Descripción (Inglés)' : 'Description (English)'}</Label>
                    <Input
                      value={editItem.description_en || ''}
                      onChange={(e) => setEditItem({ ...editItem, description_en: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>{isSpanish ? 'Descripción (Español)' : 'Description (Spanish)'}</Label>
                    <Input
                      value={editItem.description_es || ''}
                      onChange={(e) => setEditItem({ ...editItem, description_es: e.target.value })}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleUpdate(item.id, {
                        price: parseFloat(editItem.price),
                        currency: editItem.currency,
                        description_en: editItem.description_en,
                        description_es: editItem.description_es,
                      })}
                      disabled={loading}
                    >
                      {isSpanish ? 'Guardar' : 'Save'}
                    </Button>
                    <Button variant="outline" onClick={() => setEditItem(null)}>
                      {isSpanish ? 'Cancelar' : 'Cancel'}
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">
                        {isSpanish 
                          ? moduleTypeLabels[item.module_type]?.es || item.module_type
                          : moduleTypeLabels[item.module_type]?.en || item.module_type
                        }
                      </h3>
                      <p className="text-2xl font-bold text-primary mt-1">
                        {item.price} {item.currency}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {isSpanish ? item.description_es : item.description_en}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={item.is_active}
                        onCheckedChange={() => handleToggleActive(item.id, item.is_active)}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditItem(item)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  {item.is_active && (
                    <span className="inline-block text-xs bg-green-500 text-white px-2 py-1 rounded">
                      {isSpanish ? 'Activo' : 'Active'}
                    </span>
                  )}
                </>
              )}
            </div>
          ))}

          {pricing.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              {isSpanish ? 'No hay precios configurados' : 'No pricing configured'}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
