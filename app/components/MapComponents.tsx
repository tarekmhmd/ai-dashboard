'use client'

import { useEffect } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

type Location = {
  id: number | string
  name: string
  lat: number
  lng: number
  country: string
  type?: string
  isExternal?: boolean
}

type MapProps = {
  locations: Location[]
  selectedLocation: Location | null
  onLocationSelect: (location: Location) => void
}

export default function MapComponent({ locations, selectedLocation, onLocationSelect }: MapProps) {
  useEffect(() => {
    const map = L.map('map').setView(
      [locations[0]?.lat || 30, locations[0]?.lng || 31], 
      5
    )

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    const markers = locations.map(loc => {
      const marker = L.marker([loc.lat, loc.lng]).addTo(map)

      const popupContent = loc.isExternal
        ? `📍 ${loc.name} - ${loc.country} (موقع جديد)`
        : `📍 ${loc.name} - ${loc.country}`

      marker.bindPopup(popupContent)
      marker.on('click', () => onLocationSelect(loc))
      return marker
    })

    // إذا فيه موقع محدد، نركّز عليه
    if (selectedLocation) {
      map.setView([selectedLocation.lat, selectedLocation.lng], 10)
    }

    return () => {
      markers.forEach(marker => map.removeLayer(marker))
      map.remove()
    }
  }, [locations, selectedLocation, onLocationSelect])

  return (
    <div id="map" className="w-full h-[500px] rounded-lg shadow-md" />
  )
}
