import { Language } from '@/lib/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { MapPin } from 'lucide-react';

interface DestinationsProps {
  language: Language;
}

const mexicanStates = [
  { id: '1', name: 'Quintana Roo', cities: ['Cancún', 'Playa del Carmen', 'Tulum', 'Cozumel'] },
  { id: '2', name: 'Yucatán', cities: ['Mérida', 'Chichén Itzá', 'Valladolid', 'Uxmal'] },
  { id: '3', name: 'Jalisco', cities: ['Guadalajara', 'Puerto Vallarta', 'Tequila', 'Tlaquepaque'] },
  { id: '4', name: 'Oaxaca', cities: ['Oaxaca City', 'Puerto Escondido', 'Huatulco', 'Monte Albán'] },
  { id: '5', name: 'Chihuahua', cities: ['Chihuahua City', 'Copper Canyon', 'Creel'] },
  { id: '6', name: 'Baja California', cities: ['Tijuana', 'Ensenada', 'Mexicali', 'Rosarito'] },
  { id: '7', name: 'Baja California Sur', cities: ['Cabo San Lucas', 'La Paz', 'Todos Santos', 'Loreto'] },
  { id: '8', name: 'Guanajuato', cities: ['Guanajuato City', 'San Miguel de Allende', 'León'] },
];

export const Destinations = ({ language }: DestinationsProps) => {
  const isSpanish = language === 'es';

  return (
    <div className="min-h-screen py-24 bg-background">
      <div className="container mx-auto px-4">
        {/* Page Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            {isSpanish ? 'Destinos en México' : 'Destinations in Mexico'}
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {isSpanish
              ? 'Explora los estados y ciudades más hermosos de México'
              : 'Explore the most beautiful states and cities in Mexico'}
          </p>
        </div>

        {/* Destinations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mexicanStates.map((state) => (
            <Card
              key={state.id}
              className="group hover:shadow-elevated transition-all duration-300 cursor-pointer border-border"
            >
              <CardContent className="p-6">
                <div className="flex items-start gap-3 mb-4">
                  <div className="bg-primary/10 p-2 rounded-lg">
                    <MapPin className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                    {state.name}
                  </h3>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">
                    {isSpanish ? 'Ciudades destacadas:' : 'Featured cities:'}
                  </p>
                  <ul className="space-y-1">
                    {state.cities.map((city) => (
                      <li key={city} className="text-sm text-foreground flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-accent rounded-full" />
                        {city}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};
