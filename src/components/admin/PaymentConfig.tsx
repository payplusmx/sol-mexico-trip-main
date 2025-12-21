import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface PaymentConfigProps {
  open: boolean;
  onClose: () => void;
  language: Language;
}

export const PaymentConfig = ({ open, onClose, language }: PaymentConfigProps) => {
  const isSpanish = language === 'es';
  const [configs, setConfigs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    provider: 'stripe' as 'stripe' | 'paypal',
    is_active: false,
    test_mode: true,
    publishable_key: '',
    webhook_secret: '',
  });

  useEffect(() => {
    if (open) {
      loadConfigs();
    }
  }, [open]);

  const loadConfigs = async () => {
    try {
      const { data, error } = await supabase
        .from('payment_config')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setConfigs(data || []);
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        provider: formData.provider,
        is_active: formData.is_active,
        test_mode: formData.test_mode,
        config_data: {
          publishable_key: formData.publishable_key,
          webhook_secret: formData.webhook_secret,
        },
      };

      const { error } = await supabase.from('payment_config').insert(payload);
      if (error) throw error;

      toast({
        title: isSpanish ? 'Guardado' : 'Saved',
        description: isSpanish ? 'ConfiguraciÃ³n guardada.Recuerda aÃ±adir las claves secretas en Supabase.' : 'Config saved.Remember to add secret keys in Supabase.',
      });

      setFormData({
        provider: 'stripe',
        is_active: false,
        test_mode: true,
        publishable_key: '',
        webhook_secret: '',
      });
      loadConfigs();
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

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    try {
      await supabase
        .from('payment_config')
        .update({ is_active: false })
        .neq('id', id);

      const { error } = await supabase
        .from('payment_config')
        .update({ is_active: !currentActive })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: isSpanish ? 'Actualizado' : 'Updated',
      });
      loadConfigs();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('payment_config')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: isSpanish ? 'Eliminado' : 'Deleted',
      });
      loadConfigs();
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isSpanish ? 'ConfiguraciÃ³n de Pagos' : 'Payment Configuration'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mb-6 p-4 border rounded-lg">
          <div>
            <Label>{isSpanish ? 'Proveedor' : 'Provider'}</Label>
            <Select value={formData.provider} onValueChange={(value: 'stripe' | 'paypal') => setFormData({ ...formData, provider: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="stripe">Stripe</SelectItem>
                <SelectItem value="paypal">PayPal</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              checked={formData.test_mode}
              onCheckedChange={(checked) => setFormData({ ...formData, test_mode: checked })}
            />
            <Label>{isSpanish ? 'Modo de prueba' : 'Test mode'}</Label>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              checked={formData.is_active}
              onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
            />
            <Label>{isSpanish ? 'Activo' : 'Active'}</Label>
          </div>

          <div>
            <Label>{isSpanish ? 'Clave pÃºblica' : 'Publishable key'}</Label>
            <Input
              value={formData.publishable_key}
              onChange={(e) => setFormData({ ...formData, publishable_key: e.target.value })}
              placeholder={formData.provider === 'stripe' ? 'pk_test_...' : 'Your PayPal client ID'}
              required
            />
          </div>

          <div>
            <Label>{isSpanish ? 'Webhook secret' : 'Webhook secret'}</Label>
            <Input
              value={formData.webhook_secret}
              onChange={(e) => setFormData({ ...formData, webhook_secret: e.target.value })}
              placeholder={formData.provider === 'stripe' ? 'whsec_...' : 'Your PayPal secret'}
            />
            <p className="text-sm text-muted-foreground mt-1">
              {isSpanish 
                ? 'Las claves secretas deben aÃ±adirse en los secrets de Supabase'
                : 'Secret keys must be added in Supabase secrets'}
            </p>
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? (isSpanish ? 'Guardando...' : 'Saving...') : (isSpanish ? 'Guardar ConfiguraciÃ³n' : 'Save Configuration')}
          </Button>
        </form>

        <div className="space-y-3">
          <h3 className="font-semibold">{isSpanish ? 'Configuraciones existentes' : 'Existing configurations'}</h3>
          {configs.map(config => (
            <div key={config.id} className="flex items-start justify-between p-4 border rounded-lg">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <p className="font-semibold capitalize">{config.provider}</p>
                  {config.is_active && (
                    <span className="text-xs bg-green-500 text-white px-2 py-1 rounded">
                      {isSpanish ? 'Activo' : 'Active'}
                    </span>
                  )}
                  {config.test_mode && (
                    <span className="text-xs bg-yellow-500 text-white px-2 py-1 rounded">
                      {isSpanish ? 'Prueba' : 'Test'}
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {isSpanish ? 'Clave pÃºblica: ' : 'Publishable key: '}
                  {config.config_data?.publishable_key?.substring(0, 20)}...
                </p>
              </div>
              <div className="flex gap-2">
                <Switch
                  checked={config.is_active}
                  onCheckedChange={() => handleToggleActive(config.id, config.is_active)}
                />
                <Button variant="destructive" size="sm" onClick={() => handleDelete(config.id)}>
                  {isSpanish ? 'Eliminar' : 'Delete'}
                </Button>
              </div>
            </div>
          ))}
          {configs.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              {isSpanish ? 'No hay configuraciones de pago' : 'No payment configurations'}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
