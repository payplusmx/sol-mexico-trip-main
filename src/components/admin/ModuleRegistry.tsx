import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Package, MapPin, Users, Calendar, FileText, Settings, Activity, Globe, Shield } from 'lucide-react';

interface Module {
  id: string;
  module_key: string;
  module_name: string;
  description: string | null;
  is_active: boolean;
  settings: any;
  permissions: any;
  display_order: number;
}

const moduleIcons: Record<string, any> = {
  packages: Package,
  destinations: MapPin,
  models: Users,
  bookings: Calendar,
  pages: FileText,
  users: Shield,
  localization: Globe,
  settings: Settings,
  audit: Activity,
};

export const ModuleRegistry = () => {
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadModules();
  }, []);

  const loadModules = async () => {
    try {
      const { data, error } = await supabase
        .from('module_registry')
        .select('*')
        .order('display_order');

      if (error) throw error;
      setModules(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading modules',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleModule = async (moduleId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('module_registry')
        .update({ is_active: !isActive })
        .eq('id', moduleId);

      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        p_action_type: 'UPDATE',
        p_module_name: 'module_registry',
        p_entity_type: 'module',
        p_entity_id: moduleId,
        p_changes: { is_active: !isActive }
      });

      toast({
        title: 'Module updated',
        description: `Module ${!isActive ? 'activated' : 'deactivated'} successfully`,
      });

      loadModules();
    } catch (error: any) {
      toast({
        title: 'Error updating module',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="w-5 h-5" />
          Module Registry
        </CardTitle>
        <p className="text-sm text-muted-foreground">Control which modules are active on the site</p>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8">Loading modules...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map((module) => {
              const Icon = moduleIcons[module.module_key] || Package;
              return (
                <Card key={module.id} className={!module.is_active ? 'opacity-50' : ''}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Icon className="w-5 h-5 text-primary" />
                        <div>
                          <h3 className="font-semibold">{module.module_name}</h3>
                          <p className="text-xs text-muted-foreground">{module.module_key}</p>
                        </div>
                      </div>
                      <Switch
                        checked={module.is_active}
                        onCheckedChange={() => toggleModule(module.id, module.is_active)}
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">{module.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
