import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface PackageExtrasProps {
  open: boolean;
  onClose: () => void;
  packageId: string;
  language: Language;
}

export const PackageExtras = ({ open, onClose, packageId, language }: PackageExtrasProps) => {
  const isSpanish = language === 'es';
  const [allExtras, setAllExtras] = useState<any[]>([]);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open, packageId]);

  const loadData = async () => {
    try {
      const [extrasRes, assignedRes] = await Promise.all([
        supabase.from('extras').select('*').order('name'),
        supabase.from('package_extras').select('extra_id').eq('package_id', packageId),
      ]);

      if (extrasRes.error) throw extrasRes.error;
      if (assignedRes.error) throw assignedRes.error;

      setAllExtras(extrasRes.data || []);
      setSelectedExtras(assignedRes.data?.map(e => e.extra_id) || []);
    } catch (error: any) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await supabase.from('package_extras').delete().eq('package_id', packageId);

      if (selectedExtras.length > 0) {
        const inserts = selectedExtras.map(extraId => ({
          package_id: packageId,
          extra_id: extraId,
        }));

        const { error } = await supabase.from('package_extras').insert(inserts);
        if (error) throw error;
      }

      toast({
        title: isSpanish ? 'Guardado' : 'Saved',
        description: isSpanish ? 'Extras actualizados' : 'Extras updated',
      });
      onClose();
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

  const toggleExtra = (extraId: string) => {
    setSelectedExtras(prev =>
      prev.includes(extraId)
        ? prev.filter(id => id !== extraId)
        : [...prev, extraId]
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isSpanish ? 'Asignar Extras al Paquete' : 'Assign Extras to Package'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {allExtras.map(extra => (
            <div key={extra.id} className="flex items-center space-x-3 p-3 border border-border rounded-lg">
              <Checkbox
                checked={selectedExtras.includes(extra.id)}
                onCheckedChange={() => toggleExtra(extra.id)}
              />
              <div className="flex-1">
                <p className="font-semibold text-foreground">{extra.name}</p>
                <p className="text-sm text-muted-foreground">{extra.category} • ${extra.price}</p>
              </div>
            </div>
          ))}

          {allExtras.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              {isSpanish ? 'No hay extras disponibles' : 'No extras available'}
            </p>
          )}
        </div>

        <div className="flex gap-2 justify-end mt-4">
          <Button variant="outline" onClick={onClose}>
            {isSpanish ? 'Cancelar' : 'Cancel'}
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? (isSpanish ? 'Guardando...' : 'Saving...') : (isSpanish ? 'Guardar' : 'Save')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};