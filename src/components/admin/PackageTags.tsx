import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Language } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface PackageTagsProps {
  open: boolean;
  onClose: () => void;
  packageId: string;
  language: Language;
}

export const PackageTags = ({ open, onClose, packageId, language }: PackageTagsProps) => {
  const isSpanish = language === 'es';
  const [allTags, setAllTags] = useState<any[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open, packageId]);

  const loadData = async () => {
    try {
      const [tagsRes, assignedRes] = await Promise.all([
        supabase.from('tags').select('*').order('name'),
        supabase.from('package_tags').select('tag_id').eq('package_id', packageId),
      ]);

      if (tagsRes.error) throw tagsRes.error;
      if (assignedRes.error) throw assignedRes.error;

      setAllTags(tagsRes.data || []);
      setSelectedTags(assignedRes.data?.map(t => t.tag_id) || []);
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
      await supabase.from('package_tags').delete().eq('package_id', packageId);

      if (selectedTags.length > 0) {
        const inserts = selectedTags.map(tagId => ({
          package_id: packageId,
          tag_id: tagId,
        }));

        const { error } = await supabase.from('package_tags').insert(inserts);
        if (error) throw error;
      }

      toast({
        title: isSpanish ? 'Guardado' : 'Saved',
        description: isSpanish ? 'Etiquetas actualizadas' : 'Tags updated',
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

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId)
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isSpanish ? 'Asignar Etiquetas al Paquete' : 'Assign Tags to Package'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {allTags.map(tag => (
            <div key={tag.id} className="flex items-center space-x-3 p-3 border border-border rounded-lg">
              <Checkbox
                checked={selectedTags.includes(tag.id)}
                onCheckedChange={() => toggleTag(tag.id)}
              />
              <p className="font-semibold text-foreground">{tag.name}</p>
            </div>
          ))}

          {allTags.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              {isSpanish ? 'No hay etiquetas disponibles' : 'No tags available'}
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