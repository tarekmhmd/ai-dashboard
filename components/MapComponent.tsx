'use client'

import { useEffect } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

type Location = {
  id: number
  name: string
  lat: number
  lng: number
  country: string
  type?: string
}

type MapProps = {
  locations: Location[]
  selectedLocation: Location | null
  onLocationSelect: (location: Location) => void
}

export default function MapComponent({ locations, selectedLocation, onLocationSelect }: MapProps) {
  useEffect(() => {
    // إعداد الأيقونة الافتراضية من ملفاتك داخل public
    const customIcon = L.icon({
      iconUrl: '/marker-icon.png',
      iconRetinaUrl: '/marker-icon-2x.png',
      shadowUrl: '/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    })

    // إنشاء الخريطة
    const map = L.map('map').setView([locations[0]?.lat || 30, locations[0]?.lng || 31], 5)

    // طبقة الخريطة
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    // إضافة العلامات (markers)
    const markers = locations.map(loc => {
      const marker = L.marker([loc.lat, loc.lng], { icon: customIcon }).addTo(map)
      marker.bindPopup(`📍 ${loc.name} - ${loc.country}`)
      marker.on('click', () => onLocationSelect(loc))
      return marker
    })

    // لو فيه موقع محدد
    if (selectedLocation) {
      map.setView([selectedLocation.lat, selectedLocation.lng], 10)
    }

    return () => {
      markers.forEach(marker => map.removeLayer(marker))
      map.remove()
    }
  }, [locations, selectedLocation, onLocationSelect])

  return <div id="map" className="w-full h-[500px] rounded-lg shadow-md" />
}
