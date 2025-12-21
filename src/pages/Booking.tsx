import { Language } from '@/lib/i18n';
import { BookingForm } from '@/components/booking/BookingForm';
import { useSearchParams } from 'react-router-dom';

interface BookingProps {
  language: Language;
}

export const Booking = ({ language }: BookingProps) => {
  const [searchParams] = useSearchParams();
  const packageId = searchParams.get('package');
  const isSpanish = language === 'es';

  return (
    <div className="min-h-screen py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8 text-center">
            <h1 className="text-4xl font-bold text-foreground mb-2">
              {isSpanish ? 'Reserva Tu Viaje' : 'Book Your Trip'}
            </h1>
            <p className="text-muted-foreground">
              {isSpanish
                ? 'Completa los detalles de tu reserva y confirma tu aventura'
                : 'Complete your booking details and confirm your adventure'}
            </p>
          </div>

          <BookingForm language={language} packageId={packageId || undefined} />
        </div>
      </div>
    </div>
  );
};
