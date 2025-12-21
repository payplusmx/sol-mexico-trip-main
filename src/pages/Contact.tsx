import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Language } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';

interface ContactProps {
  language: Language;
}

interface ContactSetting {
  id: string;
  setting_key: string;
  value_en: string | null;
  value_es: string | null;
  category: string;
  display_order: number;
  is_visible: boolean;
}

export const Contact = ({ language }: ContactProps) => {
  const isSpanish = language === 'es';
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  });

  const { data:  settings = [], isLoading:  settingsLoading } = useQuery<ContactSetting[]>({
    queryKey: ['contact-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        . from('contact_settings')
        .select('*')
        .eq('is_visible', true)
        .order('category')
        .order('display_order');

      if (error) throw error;
      return data || [];
    },
  });

  const getSetting = (key:  string): string => {
    if (! Array.isArray(settings)) return '';
    const setting = settings.find(s => s.setting_key === key);
    if (!setting) return '';
    return (isSpanish ? setting.value_es :  setting.value_en) || '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Insert contact submission to database
      const { error } = await supabase
        .from('contact_submissions')
        .insert({
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim() || null,
          message:  formData.message.trim(),
        });

      if (error) throw error;

      toast({
        title: isSpanish ? 'Â¡Mensaje enviado!' : 'Message sent!',
        description: isSpanish
          ? 'Nos pondremos en contacto contigo pronto'
          : 'We will get back to you soon',
      });
      setFormData({ name:  '', email: '', phone: '', message: '' });
    } catch (error) {
      console.error('Contact form error:', error);
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: isSpanish
          ? 'No se pudo enviar el mensaje.IntÃ©ntalo de nuevo.'
          :  'Could not send message.Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
              {isSpanish ?  'ContÃ¡ctanos' : 'Contact Us'}
            </h1>
            <p className="text-lg text-muted-foreground">
              {isSpanish
                ? 'Estamos aquÃ­ para ayudarte a planificar tu viaje perfecto'
                :  'We are here to help you plan your perfect trip'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle>{isSpanish ?  'EnvÃ­anos un mensaje' : 'Send us a message'}</CardTitle>
                <CardDescription>
                  {isSpanish
                    ? 'Completa el formulario y te responderemos pronto'
                    : 'Fill out the form and we will get back to you soon'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">
                      {isSpanish ? 'Nombre' : 'Name'}
                    </Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      placeholder={isSpanish ? 'Tu nombre' : 'Your name'}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">
                      {isSpanish ?  'Correo ElectrÃ³nico' :  'Email'}
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      placeholder={isSpanish ? 'tu@email.com' :  'your@email.com'}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">
                      {isSpanish ? 'TelÃ©fono' :  'Phone'}
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+52 123 456 7890"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">
                      {isSpanish ? 'Mensaje' : 'Message'}
                    </Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      required
                      rows={5}
                      placeholder={isSpanish ? 'Tu mensaje.. .' : 'Your message...'}
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading
                      ? (isSpanish ? 'Enviando...' :  'Sending.. .')
                      :  (isSpanish ? 'Enviar Mensaje' :  'Send Message')}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{isSpanish ? 'InformaciÃ³n de Contacto' : 'Contact Information'}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h3 className="font-semibold mb-1">{isSpanish ? 'Correo' : 'Email'}</h3>
                    <p className="text-muted-foreground">{getSetting('email') || 'info@orgazum911.com'}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">{isSpanish ? 'TelÃ©fono' : 'Phone'}</h3>
                    <p className="text-muted-foreground">{getSetting('phone') || '+52 (55) 1234-5678'}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">{isSpanish ? 'WhatsApp' :  'WhatsApp'}</h3>
                    <p className="text-muted-foreground">{getSetting('whatsapp') || '+52 (55) 9876-5432'}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">{isSpanish ? 'Horario' : 'Hours'}</h3>
                    <p className="text-muted-foreground">
                      {getSetting('hours_weekday_en') || (isSpanish ? 'Lunes - Viernes: 9:00 - 18:00' : 'Monday - Friday:  9:00 AM - 6:00 PM')}
                    </p>
                    <p className="text-muted-foreground">
                      {getSetting('hours_weekend_en') || (isSpanish ? 'SÃ¡bado: 10:00 - 14:00' : 'Saturday:  10:00 AM - 2:00 PM')}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{isSpanish ? 'UbicaciÃ³n' : 'Location'}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    {getSetting('location_line1') || 'Online Platform'}<br />
                    {getSetting('location_line2') || 'Available Worldwide'}<br />
                    {getSetting('location_line3') || '24/7 Support'}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
