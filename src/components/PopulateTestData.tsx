import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';

export function PopulateTestData() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handlePopulate = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('populate-test-model');
      
      if (error) throw error;
      
      toast({
        title: 'Success!',
        description: 'Test model profiles have been created.Refresh the page to see them.',
      });
      
      // Refresh the page after 2 seconds
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to populate test data';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={handlePopulate} disabled={loading} variant="outline">
      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {loading ? 'Populating...' : 'Populate Test Models'}
    </Button>
  );
}

