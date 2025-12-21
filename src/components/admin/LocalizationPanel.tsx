import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Globe, Plus, Edit, Trash2, Languages } from 'lucide-react';

interface LocalizationString {
  id: string;
  string_key: string;
  locale: string;
  translation: string;
  category: string | null;
}

export const LocalizationPanel = () => {
  const [strings, setStrings] = useState<LocalizationString[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedString, setSelectedString] = useState<LocalizationString | null>(null);
  const [formData, setFormData] = useState({
    string_key: '',
    locale_en: '',
    locale_es: '',
    category: ''
  });

  useEffect(() => {
    loadStrings();
  }, []);

  const loadStrings = async () => {
    try {
      const { data, error } = await supabase
        .from('localization_strings')
        .select('*')
        .order('string_key');

      if (error) throw error;
      setStrings(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading translations',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const saveString = async () => {
    try {
      // Insert or update English
      const { error: enError } = await supabase
        .from('localization_strings')
        .upsert({
          string_key: formData.string_key,
          locale: 'en',
          translation: formData.locale_en,
          category: formData.category,
          updated_by: (await supabase.auth.getUser()).data.user?.id
        });

      if (enError) throw enError;

      // Insert or update Spanish
      const { error: esError } = await supabase
        .from('localization_strings')
        .upsert({
          string_key: formData.string_key,
          locale: 'es',
          translation: formData.locale_es,
          category: formData.category,
          updated_by: (await supabase.auth.getUser()).data.user?.id
        });

      if (esError) throw esError;

      await supabase.rpc('log_admin_action', {
        p_action_type: selectedString ? 'UPDATE' : 'CREATE',
        p_module_name: 'localization',
        p_entity_type: 'translation',
        p_changes: formData
      });

      toast({
        title: 'Translation saved',
        description: 'Translation string has been saved successfully',
      });

      loadStrings();
      setDialogOpen(false);
      setFormData({ string_key: '', locale_en: '', locale_es: '', category: '' });
    } catch (error: any) {
      toast({
        title: 'Error saving translation',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const deleteString = async (key: string) => {
    if (!confirm('Delete this translation?')) return;

    try {
      const { error } = await supabase
        .from('localization_strings')
        .delete()
        .eq('string_key', key);

      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        p_action_type: 'DELETE',
        p_module_name: 'localization',
        p_entity_type: 'translation',
        p_changes: { string_key: key }
      });

      toast({
        title: 'Translation deleted',
      });

      loadStrings();
    } catch (error: any) {
      toast({
        title: 'Error deleting translation',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const groupedStrings = strings.reduce((acc, str) => {
    if (!acc[str.string_key]) {
      acc[str.string_key] = {};
    }
    acc[str.string_key][str.locale] = str.translation;
    return acc;
  }, {} as Record<string, Record<string, string>>);

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Languages className="w-5 h-5" />
              Localization Panel
            </CardTitle>
            <p className="text-sm text-muted-foreground">Manage translations for English and Spanish</p>
          </div>
          <Button
            onClick={() => {
              setSelectedString(null);
              setFormData({ string_key: '', locale_en: '', locale_es: '', category: '' });
              setDialogOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Translation
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Loading translations...</div>
          ) : (
            <div className="space-y-4">
              {Object.entries(groupedStrings).map(([key, translations]) => (
                <div key={key} className="border border-border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <p className="font-mono text-sm font-semibold">{key}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setFormData({
                            string_key: key,
                            locale_en: translations.en || '',
                            locale_es: translations.es || '',
                            category: strings.find(s => s.string_key === key)?.category || ''
                          });
                          setDialogOpen(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => deleteString(key)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div>
                      <span className="text-xs text-muted-foreground">English:</span>
                      <p className="text-sm">{translations.en || '-'}</p>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground">Spanish:</span>
                      <p className="text-sm">{translations.es || '-'}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {selectedString ? 'Edit Translation' : 'Add Translation'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Translation Key</Label>
              <Input
                value={formData.string_key}
                onChange={(e) => setFormData({ ...formData, string_key: e.target.value })}
                placeholder="e.g.homepage.hero.title"
              />
            </div>
            <div>
              <Label>Category (optional)</Label>
              <Input
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="e.g.homepage, navigation"
              />
            </div>
            <div>
              <Label>English Translation</Label>
              <Textarea
                value={formData.locale_en}
                onChange={(e) => setFormData({ ...formData, locale_en: e.target.value })}
                placeholder="English text"
              />
            </div>
            <div>
              <Label>Spanish Translation</Label>
              <Textarea
                value={formData.locale_es}
                onChange={(e) => setFormData({ ...formData, locale_es: e.target.value })}
                placeholder="Texto en espaÃ±ol"
              />
            </div>
            <Button onClick={saveString} className="w-full">
              Save Translation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

