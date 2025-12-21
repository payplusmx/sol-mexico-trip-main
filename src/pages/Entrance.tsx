import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import entranceHero from '@/assets/entrance-hero.jpg';

interface EntranceProps {
  onConfirm: () => void;
}

const Entrance = ({ onConfirm }: EntranceProps) => {
  const navigate = useNavigate();

  const handleEnter = () => {
    onConfirm();
    navigate('/');
  };

  const handleLeave = () => {
    window.location.href = 'https://www.google.com';
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${entranceHero})` }}
      >
        <div className="absolute inset-0 bg-black/50" />
      </div>

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-2xl">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <h1 className="text-5xl md:text-6xl font-bold text-white">Orgazum911</h1>
          </div>

          {/* Main Card */}
          <Card className="bg-background/95 backdrop-blur-sm p-8 md:p-12 shadow-2xl">
            <div className="text-center space-y-6">
              <h1 className="text-3xl md:text-4xl font-bold text-foreground">
                Welcome to Orgazum911
              </h1>
              
              <div className="space-y-4 text-muted-foreground">
                <p className="text-lg">
                  This website contains adult-oriented content and services.</p>
                
                <div className="bg-muted/50 border border-border rounded-lg p-6 text-left space-y-3">
                  <h2 className="font-semibold text-foreground text-base">Important Disclaimer:</h2>
                  <ul className="space-y-2 text-sm">
                    <li>â€¢ You must be 18 years or older to enter this site</li>
                    <li>â€¢ All models are 18 years or older and work independently</li>
                    <li>â€¢ This site provides companionship and travel services only</li>
                    <li>â€¢ All transactions are between consenting adults</li>
                    <li>â€¢ By entering, you agree to our terms of service and privacy policy</li>
                  </ul>
                </div>

                <p className="text-sm italic">
                  Please confirm that you are of legal age and understand the nature of this site.</p>
              </div>

              {/* Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button 
                  onClick={handleEnter}
                  size="lg"
                  className="flex-1 text-lg h-14 bg-red-600 hover:bg-red-700 text-white"
                >
                  I am 18+ - Enter Site
                </Button>
                <Button 
                  onClick={handleLeave}
                  size="lg"
                  className="flex-1 text-lg h-14 bg-black hover:bg-gray-900 text-white"
                >
                  Leave
                </Button>
              </div>
            </div>
          </Card>

          {/* Footer */}
          <p className="text-center text-white/70 text-sm mt-6">
            Â© 2024 Orgazum911. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};

export default Entrance;

