import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Input } from './ui/input';
import { Label } from './ui/label';

interface MapViewProps {
  destinations?: Array<{
    id: string;
    name: string;
    state: string;
    description?: string | null;
  }>;
  onDestinationSelect?: (destinationId: string) => void;
}

export const MapView = ({ destinations = [], onDestinationSelect }: MapViewProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapboxToken, setMapboxToken] = useState('');
  const [tokenSaved, setTokenSaved] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem('mapbox_token');
    if (savedToken) {
      setMapboxToken(savedToken);
      setTokenSaved(true);
    }
  }, []);

  useEffect(() => {
    if (!mapContainer.current || !tokenSaved || !mapboxToken) return;

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [-102.5528, 23.6345], // Mexico center
      zoom: 4.5,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    // Add markers for destinations
    destinations.forEach((dest) => {
      // You would need lat/lng coordinates stored in your destinations table
      // For now, this is a placeholder showing how to add markers
      const marker = new mapboxgl.Marker()
        .setLngLat([-102.5528, 23.6345]) // Replace with actual coordinates
        .setPopup(
          new mapboxgl.Popup({ offset: 25 })
            .setHTML(`
              <h3 class="font-bold">${dest.name}</h3>
              <p class="text-sm">${dest.state}</p>
              ${dest.description ? `<p class="text-xs mt-1">${dest.description}</p>` : ''}
            `)
        );

      if (map.current) {
        marker.addTo(map.current);
        marker.getElement().addEventListener('click', () => {
          onDestinationSelect?.(dest.id);
        });
      }
    });

    return () => {
      map.current?.remove();
    };
  }, [tokenSaved, mapboxToken, destinations]);

  const handleSaveToken = () => {
    if (mapboxToken) {
      localStorage.setItem('mapbox_token', mapboxToken);
      setTokenSaved(true);
    }
  };

  if (!tokenSaved) {
    return (
      <div className="p-6 border border-border rounded-lg bg-card">
        <h3 className="text-lg font-semibold mb-4">Mapbox Configuration Required</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Enter your Mapbox public token to enable interactive maps.Get your token at <a href="https://mapbox.com/" target="_blank" rel="noopener noreferrer" className="text-primary underline">mapbox.com</a>
        </p>
        <div className="space-y-3">
          <div>
            <Label htmlFor="mapbox-token">Mapbox Public Token</Label>
            <Input
              id="mapbox-token"
              type="text"
              value={mapboxToken}
              onChange={(e) => setMapboxToken(e.target.value)}
              placeholder="pk.eyJ1..."
              className="font-mono text-sm"
            />
          </div>
          <button
            onClick={handleSaveToken}
            disabled={!mapboxToken}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
          >
            Save Token & Load Map
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[500px] rounded-lg overflow-hidden border border-border">
      <div ref={mapContainer} className="absolute inset-0" />
    </div>
  );
};

