import { Language } from '@/lib/i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ServicesProps {
  language: Language;
}

export const Services = ({ language }: ServicesProps) => {
  const isSpanish = language === 'es';

  const services = [
    {
      icon: 'âœˆï¸',
      title: isSpanish ?  'Paquetes TurÃ­sticos' : 'Tour Packages',
      description: isSpanish
        ? 'Paquetes completos con alojamiento, transporte y actividades incluidas'
        : 'Complete packages with accommodation, transport, and activities included',
      link: '/services/tour-packages'
    },
    {
      icon: '🚖',
      title: isSpanish ?  'Transporte al Aeropuerto' : 'Airport Pickup',
      description: isSpanish
        ? 'Servicio de transporte privado desde y hacia el aeropuerto'
        : 'Private transportation service to and from the airport',
      link: '/services/airport-pickup'
    },
    {
      icon: 'ðŸ›¡ï¸',
      title: isSpanish ? 'Seguro de Viaje' : 'Travel Insurance',
      description: isSpanish
        ? 'Cobertura completa para viajes con asistencia 24/7'
        : 'Comprehensive travel coverage with 24/7 assistance',
      link: '/services/travel-insurance'
    },
    {
      icon: 'ðŸ‘¥',
      title: isSpanish ? 'GuÃ­as TurÃ­sticos' : 'Tour Guides',
      description: isSpanish
        ? 'GuÃ­as profesionales bilingÃ¼es con conocimiento profundo de la cultura local'
        : 'Professional bilingual guides with deep knowledge of local culture',
      link: '/services/tour-guides'
    },
    {
      icon: 'ðŸš—',
      title: isSpanish ?  'Renta de Autos' : 'Car Rentals',
      description: isSpanish
        ? 'Renta de vehÃ­culos para explorar MÃ©xico a tu propio ritmo'
        : 'Vehicle rentals to explore Mexico at your own pace',
      link: '/services/car-rentals'
    },
    {
      icon: 'ðŸŽ«',
      title: isSpanish ? 'Entradas a Atracciones' : 'Attraction Tickets',
      description: isSpanish
        ? 'Boletos para museos, parques arqueolÃ³gicos y atracciones populares'
        : 'Tickets for museums, archaeological parks, and popular attractions',
      link: '/services/attraction-tickets'
    },
    {
      icon: 'ðŸ¨',
      title: isSpanish ? 'Reservas de Hotel' : 'Hotel Bookings',
      description: isSpanish
        ?  'Acceso a los mejores hoteles y resorts de MÃ©xico a precios exclusivos'
        : 'Access to the best hotels and resorts in Mexico at exclusive prices',
      link: '/services/hotel-bookings'
    },
    {
      icon: 'ðŸ›¥ï¸',
      title: isSpanish ? 'Renta de Barcos' : 'Boat Rentals',
      description: isSpanish
        ? 'Yates y embarcaciones para tours privados por la costa mexicana'
        : 'Yachts and boats for private tours along the Mexican coast',
      link: '/services/boat-rentals'
    },
    {
      icon: 'ðŸš',
      title: isSpanish ? 'Transporte Privado' : 'Private Transportation',
      description: isSpanish
        ?  'Servicio de transporte privado y exclusivo para grupos'
        : 'Private and exclusive transportation service for groups',
      link: '/services/private-transportation'
    },
    {
      icon: 'ðŸ¡',
      title: isSpanish ?  'Listados Estilo Airbnb' : 'Airbnb-Style Listings',
      description: isSpanish
        ? 'Alojamientos Ãºnicos y propiedades de alquiler en toda MÃ©xico'
        : 'Unique accommodations and rental properties throughout Mexico',
      link: '/services/airbnb-listings'
    },
    {
      icon: 'ðŸ’’',
      title: isSpanish ? 'Bodas' : 'Weddings',
      description: isSpanish
        ? 'PlanificaciÃ³n completa de bodas destino en los lugares mÃ¡s hermosos de MÃ©xico'
        : 'Complete destination wedding planning in Mexico\'s most beautiful locations',
      link: '/services/weddings'
    },
    {
      icon: 'ðŸŽ‰',
      title: isSpanish ? 'Despedidas de Soltero' : 'Bachelor Parties',
      description: isSpanish
        ? 'Eventos inolvidables de despedida de soltero/a con paquetes personalizados'
        : 'Unforgettable bachelor/bachelorette party events with custom packages',
      link: '/services/bachelor-parties'
    },
    {
      icon: 'ðŸ’‘',
      title: isSpanish ? 'Aniversarios' : 'Anniversaries',
      description: isSpanish
        ? 'Celebraciones romÃ¡nticas de aniversario con experiencias Ãºnicas'
        : 'Romantic anniversary celebrations with unique experiences',
      link: '/services/anniversaries'
    },
    {
      icon: 'ðŸŽ‚',
      title: isSpanish ? 'CumpleaÃ±os' : 'Birthdays',
      description: isSpanish
        ? 'Fiestas de cumpleaÃ±os memorables con entretenimiento y catering'
        : 'Memorable birthday parties with entertainment and catering',
      link: '/services/birthdays'
    },
    {
      icon: 'ðŸŽŠ',
      title: isSpanish ? 'Fiestas de JubilaciÃ³n' : 'Retirement Parties',
      description: isSpanish
        ? 'Eventos especiales para celebrar el retiro con estilo'
        : 'Special events to celebrate retirement in style',
      link: '/services/retirement-parties'
    },
  ];

  return (
    <div className="min-h-screen">
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
              {isSpanish ?  'Servicios de Viaje' : 'Travel Services'}
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {isSpanish
                ? 'Ofrecemos una amplia gama de servicios para hacer tu viaje a MÃ©xico perfecto'
                : 'We offer a wide range of services to make your trip to Mexico perfect'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {services.map((service, index) => (
              <Link key={index} to={service.link} className="block">
                <Card className="hover-scale h-full transition-all hover:shadow-xl hover:border-primary">
                  <CardHeader>
                    <div className="text-4xl mb-2">{service.icon}</div>
                    <CardTitle className="flex items-center justify-between">
                      {service.title}
                      <ArrowRight className="w-5 h-5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-base mb-4">
                      {service.description}
                    </CardDescription>
                    <Button variant="outline" size="sm" className="w-full">
                      {isSpanish ? 'Ver MÃ¡s' : 'Learn More'}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

