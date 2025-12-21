import { Link } from 'react-router-dom';
import { MapPin, Clock, DollarSign } from 'lucide-react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface PackageCardProps {
  id:  string;
  title: string;
  description: string;
  destination: string;
  price: number;
  duration:  number;
  imageUrl: string;
  type: string;
  language: 'en' | 'es';
}

export const PackageCard = ({
  id,
  title,
  description,
  destination,
  price,
  duration,
  imageUrl,
  type,
  language,
}: PackageCardProps) => {
  const isSpanish = language === 'es';

  return (
    <Card className="group overflow-hidden hover:shadow-elevated transition-all duration-300 border-[hsl(350,40%,90%)] hover:border-[hsl(186,60%,80%)]">
      {/* Image */}
      <div className="relative h-48 overflow-hidden">
        <div
          className="w-full h-full bg-gradient-to-br from-[hsl(350,100%,90%)] to-[hsl(186,100%,90%)] bg-cover bg-center group-hover:scale-110 transition-transform duration-500"
          style={{ backgroundImage:  `url(${imageUrl})` }}
        />
        <div className="absolute top-3 right-3 bg-gradient-to-r from-[hsl(350,100%,85%)] to-[hsl(186,100%,85%)] text-gray-800 px-3 py-1 rounded-full text-sm font-medium">
          {type}
        </div>
      </div>

      <CardContent className="p-5">
        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[hsl(350,80%,60%)] transition-colors">
          {title}
        </h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{description}</p>

        <div className="flex flex-col gap-2 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[hsl(350,80%,65%)]" />
            <span>{destination}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[hsl(186,80%,45%)]" />
            <span>
              {duration} {isSpanish ?  'días' :  'days'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-[hsl(350,80%,65%)]" />
            <span className="text-[hsl(350,80%,55%)] font-semibold text-lg">
              ${price.toLocaleString()}
              <span className="text-xs text-gray-500 ml-1">
                {isSpanish ? 'por persona' : 'per person'}
              </span>
            </span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="p-5 pt-0">
        <Link to={`/packages/${id}`} className="w-full">
          <Button className="w-full bg-gradient-to-r from-[hsl(350,100%,80%)] to-[hsl(186,100%,80%)] text-gray-900 font-semibold hover:from-[hsl(350,100%,75%)] hover:to-[hsl(186,100%,75%)] border-0 shadow-md hover:shadow-lg transition-all">
            {isSpanish ? 'Reservar Ahora' : 'Book Now'}
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
};