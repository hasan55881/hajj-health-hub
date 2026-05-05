import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MapPin } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const MECCA: [number, number] = [21.4225, 39.8262];

interface Props {
  latitude: string;
  longitude: string;
  onChange: (lat: string, lng: string) => void;
}

const ClickHandler = ({ onPick }: { onPick: (lat: number, lng: number) => void }) => {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

const LocationPicker: React.FC<Props> = ({ latitude, longitude, onChange }) => {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [tempLat, setTempLat] = useState<number | null>(latitude ? parseFloat(latitude) : null);
  const [tempLng, setTempLng] = useState<number | null>(longitude ? parseFloat(longitude) : null);

  const center: [number, number] = tempLat && tempLng ? [tempLat, tempLng] : MECCA;

  const handleConfirm = () => {
    if (tempLat && tempLng) {
      onChange(tempLat.toFixed(6), tempLng.toFixed(6));
      setOpen(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Input
          type="number"
          step="any"
          placeholder="21.4225"
          value={latitude}
          onChange={e => onChange(e.target.value, longitude)}
          dir="ltr"
        />
        <Input
          type="number"
          step="any"
          placeholder="39.8262"
          value={longitude}
          onChange={e => onChange(latitude, e.target.value)}
          dir="ltr"
        />
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="w-full">
            <MapPin className="w-4 h-4 me-2" />
            {lang === 'ar' ? 'تحديد الموقع على الخريطة' : 'Pick location on map'}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{lang === 'ar' ? 'اضغط على الخريطة لتحديد الموقع' : 'Click on the map to set location'}</DialogTitle>
          </DialogHeader>
          <div className="rounded-lg overflow-hidden border" style={{ height: 400 }}>
            <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
              <TileLayer
                attribution='&copy; OpenStreetMap'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <ClickHandler onPick={(lat, lng) => { setTempLat(lat); setTempLng(lng); }} />
              {tempLat && tempLng && <Marker position={[tempLat, tempLng]} />}
            </MapContainer>
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <div className="text-muted-foreground" dir="ltr">
              {tempLat && tempLng ? `${tempLat.toFixed(6)}, ${tempLng.toFixed(6)}` : (lang === 'ar' ? 'لم يتم التحديد' : 'Not selected')}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="button" onClick={handleConfirm} disabled={!tempLat || !tempLng}>
                {lang === 'ar' ? 'تأكيد' : 'Confirm'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LocationPicker;
