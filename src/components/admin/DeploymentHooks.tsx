import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Webhook, Trash2, Plus, RefreshCw } from 'lucide-react';

interface DeploymentHooksProps {
  open: boolean;
  onClose: () => void;
  language: Language;
}

export const DeploymentHooks = ({ open, onClose, language }: DeploymentHooksProps) => {
  const isSpanish = language === 'es';
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [newWebhook, setNewWebhook] = useState({
    name: '',
    url: '',
    is_active: true,
    events: [] as string[],
  });

  useEffect(() => {
    if (open) {
      loadWebhooks();
    }
  }, [open]);

  const loadWebhooks = async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .eq('category', 'deployment_hooks')
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        const value = data.setting_value as any;
        setWebhooks(value?.webhooks || []);
      }
    } catch (error: any) {
      console.error('Error loading webhooks:', error);
    }
  };

  const saveWebhooks = async (updatedWebhooks: any[]) => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('system_settings')
        .upsert({
          setting_key: 'deployment_webhooks',
          category: 'deployment_hooks',
          setting_value: { webhooks: updatedWebhooks },
          description: 'Webhook endpoints for deployment notifications',
          updated_by: user?.id,
        });

      if (error) throw error;

      toast({
        title: isSpanish ? 'Guardado' : 'Saved',
        description: isSpanish ? 'Webhooks actualizados' : 'Webhooks updated',
      });

      setWebhooks(updatedWebhooks);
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

  const handleAddWebhook = async () => {
    if (!newWebhook.name || !newWebhook.url) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: isSpanish ? 'Nombre y URL requeridos' : 'Name and URL required',
        variant: 'destructive',
      });
      return;
    }

    const webhook = {
      id: crypto.randomUUID(),
      ...newWebhook,
      created_at: new Date().toISOString(),
    };

    await saveWebhooks([...webhooks, webhook]);
    
    setNewWebhook({
      name: '',
      url: '',
      is_active: true,
      events: [],
    });
  };

  const handleToggleActive = async (id: string) => {
    const updated = webhooks.map(wh =>
      wh.id === id ? { ...wh, is_active: !wh.is_active } : wh
    );
    await saveWebhooks(updated);
  };

  const handleDelete = async (id: string) => {
    if (!confirm(isSpanish ? '¿Eliminar webhook?' : 'Delete webhook?')) return;
    const updated = webhooks.filter(wh => wh.id !== id);
    await saveWebhooks(updated);
  };

  const triggerWebhook = async (webhook: any) => {
    try {
      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'manual_trigger',
          timestamp: new Date().toISOString(),
          source: 'admin_dashboard',
        }),
      });

      if (response.ok) {
        toast({
          title: isSpanish ? 'Webhook activado' : 'Webhook triggered',
          description: isSpanish ? 'Solicitud enviada' : 'Request sent',
        });
      } else {
        throw new Error(`HTTP ${response.status}`);
      }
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
          <DialogTitle className="flex items-center gap-2">
            <Webhook className="w-5 h-5" />
            {isSpanish ? 'Webhooks de Despliegue' : 'Deployment Hooks'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="p-4 border border-border rounded-lg space-y-3">
            <h3 className="font-semibold text-sm">
              {isSpanish ? 'Agregar Webhook' : 'Add Webhook'}
            </h3>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{isSpanish ? 'Nombre' : 'Name'}</Label>
                <Input
                  value={newWebhook.name}
                  onChange={(e) => setNewWebhook({ ...newWebhook, name: e.target.value })}
                  placeholder="CDN Purge"
                />
              </div>
              <div>
                <Label>URL</Label>
                <Input
                  type="url"
                  value={newWebhook.url}
                  onChange={(e) => setNewWebhook({ ...newWebhook, url: e.target.value })}
                  placeholder="https://api.example.com/webhook"
                />
              </div>
            </div>

            <Button onClick={handleAddWebhook} disabled={loading} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              {isSpanish ? 'Agregar' : 'Add'}
            </Button>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold">
              {isSpanish ? 'Webhooks Activos' : 'Active Webhooks'}
            </h3>

            {webhooks.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                {isSpanish ? 'No hay webhooks configurados' : 'No webhooks configured'}
              </p>
            ) : (
              webhooks.map((webhook) => (
                <div key={webhook.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                  <div className="flex-1">
                    <h4 className="font-semibold text-sm">{webhook.name}</h4>
                    <p className="text-xs text-muted-foreground truncate">{webhook.url}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {isSpanish ? 'Creado:' : 'Created:'} {new Date(webhook.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={webhook.is_active}
                      onCheckedChange={() => handleToggleActive(webhook.id)}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => triggerWebhook(webhook)}
                      disabled={!webhook.is_active}
                    >
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(webhook.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
