import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';
import { Loader2, Save } from 'lucide-react';

interface ContactSetting {
  id: string;
  setting_key: string;
  value_en: string | null;
  value_es: string | null;
  category: string;
  display_order: number;
  is_visible: boolean;
}

export const ContactSettings = () => {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<Record<string, { en: string; es: string }>>({});

  const { data: contactSettings, isLoading } = useQuery({
    queryKey: ['contact-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('contact_settings')
        .select('*')
        .order('category', { ascending: true })
        .order('display_order', { ascending: true });

      if (error) throw error;
      
      // Initialize state with fetched data
      const initialSettings: Record<string, { en: string; es: string }> = {};
      data.forEach((setting: ContactSetting) => {
        initialSettings[setting.setting_key] = {
          en: setting.value_en || '',
          es: setting.value_es || '',
        };
      });
      setSettings(initialSettings);
      
      return data as ContactSetting[];
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: ContactSetting[]) => {
      const promises = updates.map((setting) =>
        supabase
          .from('contact_settings')
          .update({
            value_en: setting.value_en,
            value_es: setting.value_es,
          })
          .eq('id', setting.id)
      );
      
      const results = await Promise.all(promises);
      const errors = results.filter(r => r.error);
      if (errors.length > 0) throw errors[0].error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contact-settings'] });
      toast({
        title: 'Settings updated',
        description: 'Contact settings have been saved successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update settings: ${error.message}`,
        variant: 'destructive',
      });
    },
  });

  const handleSave = () => {
    if (!contactSettings) return;

    const updates = contactSettings.map((setting) => ({
      ...setting,
      value_en: settings[setting.setting_key]?.en || null,
      value_es: settings[setting.setting_key]?.es || null,
    }));

    updateMutation.mutate(updates);
  };

  const handleChange = (key: string, lang: 'en' | 'es', value: string) => {
    setSettings((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [lang]: value,
      },
    }));
  };

  if (isLoading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const groupedSettings = contactSettings?.reduce((acc, setting) => {
    if (!acc[setting.category]) {
      acc[setting.category] = [];
    }
    acc[setting.category].push(setting);
    return acc;
  }, {} as Record<string, ContactSetting[]>);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Contact Settings</h2>
          <p className="text-muted-foreground">Manage contact information displayed on the website</p>
        </div>
        <Button onClick={handleSave} disabled={updateMutation.isPending}>
          {updateMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      {Object.entries(groupedSettings || {}).map(([category, categorySettings]) => (
        <Card key={category}>
          <CardHeader>
            <CardTitle className="capitalize">{category}</CardTitle>
            <CardDescription>
              {category === 'contact' && 'Email, phone, and WhatsApp information'}
              {category === 'hours' && 'Business hours information'}
              {category === 'location' && 'Location and availability details'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {categorySettings.map((setting) => (
              <div key={setting.id} className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor={`${setting.setting_key}-en`}>
                    {setting.setting_key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} (English)
                  </Label>
                  <Input
                    id={`${setting.setting_key}-en`}
                    value={settings[setting.setting_key]?.en || ''}
                    onChange={(e) => handleChange(setting.setting_key, 'en', e.target.value)}
                    placeholder="English value"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${setting.setting_key}-es`}>
                    {setting.setting_key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} (Español)
                  </Label>
                  <Input
                    id={`${setting.setting_key}-es`}
                    value={settings[setting.setting_key]?.es || ''}
                    onChange={(e) => handleChange(setting.setting_key, 'es', e.target.value)}
                    placeholder="Valor en español"
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
