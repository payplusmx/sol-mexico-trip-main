import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Settings, Palette, Globe, Shield, Save } from 'lucide-react';

interface SystemSetting {
  id: string;
  setting_key: string;
  setting_value: any;
  category: string;
  description: string | null;
}

export const SystemSettings = () => {
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .order('category');

      if (error) throw error;
      setSettings(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading settings',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (key: string, value: any) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('system_settings')
        .update({ 
          setting_value: value,
          updated_by: (await supabase.auth.getUser()).data.user?.id 
        })
        .eq('setting_key', key);

      if (error) throw error;

      // Log the action
      await supabase.rpc('log_admin_action', {
        p_action_type: 'UPDATE',
        p_module_name: 'settings',
        p_entity_type: 'system_setting',
        p_changes: { setting_key: key, new_value: value }
      });

      toast({
        title: 'Setting updated',
        description: `${key} has been updated successfully`,
      });

      loadSettings();
    } catch (error: any) {
      toast({
        title: 'Error updating setting',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const getSettingsByCategory = (category: string) => {
    return settings.filter(s => s.category === category);
  };

  const renderSettingInput = (setting: SystemSetting) => {
    const value = setting.setting_value;
    
    if (typeof value === 'boolean') {
      return (
        <div className="flex items-center justify-between">
          <div>
            <Label>{setting.setting_key}</Label>
            <p className="text-sm text-muted-foreground">{setting.description}</p>
          </div>
          <Switch
            checked={value}
            onCheckedChange={(checked) => updateSetting(setting.setting_key, checked)}
          />
        </div>
      );
    }

    return (
      <div className="space-y-2">
        <Label>{setting.setting_key}</Label>
        <p className="text-sm text-muted-foreground">{setting.description}</p>
        <div className="flex gap-2">
          <Input
            defaultValue={typeof value === 'string' ? value.replace(/^"|"$/g, '') : value}
            onBlur={(e) => updateSetting(setting.setting_key, `"${e.target.value}"`)}
          />
          <Button size="sm" variant="outline">
            <Save className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="w-5 h-5" />
          System Settings
        </CardTitle>
        <p className="text-sm text-muted-foreground">Configure site-wide settings and behavior</p>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8">Loading settings...</div>
        ) : (
          <Tabs defaultValue="general">
            <TabsList>
              <TabsTrigger value="general" className="gap-2">
                <Settings className="w-4 h-4" />
                General
              </TabsTrigger>
              <TabsTrigger value="appearance" className="gap-2">
                <Palette className="w-4 h-4" />
                Appearance
              </TabsTrigger>
              <TabsTrigger value="localization" className="gap-2">
                <Globe className="w-4 h-4" />
                Localization
              </TabsTrigger>
              <TabsTrigger value="auth" className="gap-2">
                <Shield className="w-4 h-4" />
                Authentication
              </TabsTrigger>
            </TabsList>

            <TabsContent value="general" className="space-y-4 mt-4">
              {getSettingsByCategory('general').map((setting) => (
                <div key={setting.id}>
                  {renderSettingInput(setting)}
                </div>
              ))}
            </TabsContent>

            <TabsContent value="appearance" className="space-y-4 mt-4">
              {getSettingsByCategory('appearance').map((setting) => (
                <div key={setting.id}>
                  {renderSettingInput(setting)}
                </div>
              ))}
            </TabsContent>

            <TabsContent value="localization" className="space-y-4 mt-4">
              {getSettingsByCategory('localization').map((setting) => (
                <div key={setting.id}>
                  {renderSettingInput(setting)}
                </div>
              ))}
            </TabsContent>

            <TabsContent value="auth" className="space-y-4 mt-4">
              {getSettingsByCategory('auth').map((setting) => (
                <div key={setting.id}>
                  {renderSettingInput(setting)}
                </div>
              ))}
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
};
