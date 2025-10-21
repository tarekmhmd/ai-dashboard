'use client'

import dynamic from 'next/dynamic'
import { useState, useMemo, useCallback, useEffect } from 'react'
import { 
  MapPin, 
  Search, 
  Filter, 
  Loader2, 
  Plus, 
  Navigation, 
  Download, 
  Upload,
  Star,
  Trash2,
  Settings,
  Share2,
  Clock
} from 'lucide-react'

type MapProps = {
  locations: Location[]
  selectedLocation: Location | null
  onLocationSelect: (location: Location) => void
}

const MapComponent = dynamic<MapProps>(
  () => import('../../components/MapComponent').then(mod => mod.default),
  {
    ssr: false,
    loading: () => (
      <div className="h-96 flex items-center justify-center bg-gray-100 rounded-lg">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mx-auto mb-2" />
          <p className="text-gray-600">جاري تحميل الخريطة...</p>
        </div>
      </div>
    ),
  }
)

interface Location {
  id: number
  name: string
  lat: number
  lng: number
  type?: string
  country: string
  isExternal?: boolean
  isFavorite?: boolean
  createdAt?: string
  notes?: string
}

interface SearchHistory {
  query: string
  timestamp: string
  results: number
}

export default function EnhancedMapsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState<string>('all')
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSearchingExternal, setIsSearchingExternal] = useState(false)
  const [externalResults, setExternalResults] = useState<Location[]>([])
  const [showFavorites, setShowFavorites] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [locationNotes, setLocationNotes] = useState<{[key: string]: string}>({})
  const [searchHistory, setSearchHistory] = useState<SearchHistory[]>([])
  const [mapView, setMapView] = useState<'standard' | 'satellite' | 'dark'>('standard')

  const [locations, setLocations] = useState<Location[]>(() => {
    // تحميل المواقع من localStorage إذا موجود
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('map-locations')
      return saved ? JSON.parse(saved) : [
        { id: 1, name: 'القاهرة', lat: 30.0444, lng: 31.2357, type: 'capital', country: 'مصر', isFavorite: true },
        { id: 2, name: 'الرياض', lat: 24.7136, lng: 46.6753, type: 'capital', country: 'السعودية', isFavorite: true },
        { id: 3, name: 'دبي', lat: 25.2048, lng: 55.2708, type: 'commercial', country: 'الإمارات' },
        { id: 4, name: 'بيروت', lat: 33.8938, lng: 35.5018, type: 'capital', country: 'لبنان' },
        { id: 5, name: 'جدة', lat: 21.4858, lng: 39.1925, type: 'commercial', country: 'السعودية' },
        { id: 6, name: 'الدوحة', lat: 25.2854, lng: 51.5310, type: 'capital', country: 'قطر' },
      ]
    }
    return []
  })

  // حفظ المواقع في localStorage عند التغيير
  useEffect(() => {
    localStorage.setItem('map-locations', JSON.stringify(locations))
  }, [locations])

  // تحميل سجل البحث من localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('map-search-history')
      if (saved) setSearchHistory(JSON.parse(saved))
    }
  }, [])

  const locationTypes = [
    { value: 'all', label: 'جميع المواقع' },
    { value: 'capital', label: 'عواصم' },
    { value: 'commercial', label: 'مدن تجارية' },
    { value: 'external', label: 'مواقع خارجية' },
  ]

  // البحث عن مواقع خارجية باستخدام Nominatim API
  const searchExternalLocations = async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setExternalResults([])
      return
    }

    setIsSearchingExternal(true)
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&accept-language=ar&limit=10`
      )
      const data = await response.json()

      const externalLocs: Location[] = data.map((place: any, index: number) => ({
        id: `external-${Date.now()}-${index}`,
        name: place.display_name.split(',')[0],
        lat: parseFloat(place.lat),
        lng: parseFloat(place.lon),
        type: 'external',
        country: place.display_name.split(',')[place.display_name.split(',').length - 1]?.trim() || 'غير معروف',
        isExternal: true
      }))

      setExternalResults(externalLocs)

      // إضافة إلى سجل البحث
      const newSearch: SearchHistory = {
        query,
        timestamp: new Date().toISOString(),
        results: externalLocs.length
      }
      const updatedHistory = [newSearch, ...searchHistory.slice(0, 9)]
      setSearchHistory(updatedHistory)
      localStorage.setItem('map-search-history', JSON.stringify(updatedHistory))
    } catch (error) {
      console.error('Error fetching external locations:', error)
      setExternalResults([])
    } finally {
      setIsSearchingExternal(false)
    }
  }

  // دمج البحث المحلي والخارجي
  const searchLocations = useCallback(async (query: string) => {
    setSearchQuery(query)
    setIsLoading(true)

    await new Promise(resolve => setTimeout(resolve, 300))

    if (!query.trim()) {
      setExternalResults([])
      setIsLoading(false)
      return
    }

    await searchExternalLocations(query)
    setIsLoading(false)
  }, [searchHistory])

  // استخدام debounce للبحث الخارجي
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim().length >= 2) {
        searchExternalLocations(searchQuery)
      }
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  // دمج النتائج المحلية والخارجية مع التصفية
  const allLocations = useMemo(() => {
    let baseLocations = locations

    // تطبيق تصفية المفضلة
    if (showFavorites) {
      baseLocations = baseLocations.filter(loc => loc.isFavorite)
    }

    const localResults = baseLocations.filter(loc => {
      const query = searchQuery.trim().toLowerCase()
      const matchesSearch = !query ||
        loc.name.toLowerCase().includes(query) ||
        loc.country.toLowerCase().includes(query)
      const matchesType = selectedType === 'all' || 
        (selectedType === 'external' ? loc.isExternal : loc.type === selectedType)
      return matchesSearch && matchesType
    })

    // إضافة النتائج الخارجية إذا كان البحث فعالاً
    if (searchQuery.trim().length >= 2) {
      const filteredExternal = externalResults.filter(loc => 
        selectedType === 'all' || selectedType === 'external'
      )
      return [...localResults, ...filteredExternal]
    }

    return localResults
  }, [locations, externalResults, searchQuery, selectedType, showFavorites])

  const handleLocationSelect = useCallback((location: Location) => {
    setSelectedLocation(location)
    
    if (location.isExternal && !locations.some(loc => loc.id === location.id)) {
      const newLocation = { 
        ...location, 
        isExternal: false,
        createdAt: new Date().toISOString()
      }
      setLocations(prev => [...prev, newLocation])
    }
  }, [locations])

  const addToPermanentList = useCallback((location: Location) => {
    if (!locations.some(loc => loc.id === location.id)) {
      const newLocation = { 
        ...location, 
        isExternal: false,
        createdAt: new Date().toISOString()
      }
      setLocations(prev => [...prev, newLocation])
      setSelectedLocation(newLocation)
    }
  }, [locations])

  const toggleFavorite = useCallback((locationId: string | number, e?: React.MouseEvent) => {
    e?.stopPropagation()
    setLocations(prev => prev.map(loc => 
      loc.id === locationId ? { ...loc, isFavorite: !loc.isFavorite } : loc
    ))
  }, [])

  const deleteLocation = useCallback((locationId: string | number, e: React.MouseEvent) => {
    e.stopPropagation()
    setLocations(prev => prev.filter(loc => loc.id !== locationId))
    if (selectedLocation?.id === locationId) {
      setSelectedLocation(null)
    }
  }, [selectedLocation])

  const updateLocationNotes = useCallback((locationId: string | number, notes: string) => {
    setLocationNotes(prev => ({ ...prev, [locationId.toString()]: notes }))
  }, [])

  const exportLocations = useCallback(() => {
    const data = {
      locations,
      exportDate: new Date().toISOString(),
      version: '1.0'
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `map-locations-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [locations])

  const importLocations = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string)
          if (data.locations && Array.isArray(data.locations)) {
            setLocations(prev => [...prev, ...data.locations])
            alert(`تم استيراد ${data.locations.length} موقع بنجاح`)
          }
        } catch (error) {
          alert('خطأ في تحمل الملف. تأكد من صحة formato الملف.')
        }
      }
      reader.readAsText(file)
    }
    event.target.value = ''
  }, [])

  const clearSearchHistory = useCallback(() => {
    setSearchHistory([])
    localStorage.removeItem('map-search-history')
  }, [])

  const quickSearchLocations = [
    { name: 'المطاعم', icon: '🍽️', query: 'مطعم' },
    { name: 'فنادق', icon: '🏨', query: 'فندق' },
    { name: 'مستشفيات', icon: '🏥', query: 'مستشفى' },
    { name: 'جامعات', icon: '🎓', query: 'جامعة' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* العنوان والتحكم السريع */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 rounded-full mb-4">
            <MapPin className="h-8 w-8 text-indigo-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-3">نظام الخرائط الذكية</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed mb-6">
            استكشف وتحليل البيانات الجغرافية باستخدام أحدث التقنيات في الخرائط التفاعلية
          </p>

          {/* البحث السريع */}
          <div className="flex flex-wrap gap-2 justify-center mb-6">
            {quickSearchLocations.map((item) => (
              <button
                key={item.name}
                onClick={() => searchLocations(item.query)}
                className="flex items-center gap-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 transition-all duration-200 shadow-sm"
              >
                <span>{item.icon}</span>
                <span>{item.name}</span>
              </button>
            ))}
          </div>

          {/* أزرار التحكم */}
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => setShowFavorites(!showFavorites)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-200 ${
                showFavorites 
                  ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' 
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Star className="h-4 w-4" />
              المفضلة
            </button>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-xl transition-all duration-200"
            >
              <Clock className="h-4 w-4" />
              السجل
            </button>
            <label className="flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-xl transition-all duration-200 cursor-pointer">
              <Upload className="h-4 w-4" />
              استيراد
              <input type="file" accept=".json" onChange={importLocations} className="hidden" />
            </label>
            <button
              onClick={exportLocations}
              className="flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-xl transition-all duration-200"
            >
              <Download className="h-4 w-4" />
              تصدير
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* الشريط الجانبي */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 lg:sticky lg:top-8 lg:h-fit">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">البحث والتصفية</h2>
              <div className="flex items-center gap-2">
                <Filter className="h-5 w-5 text-gray-500" />
                {showFavorites && (
                  <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full text-xs">
                    المفضلة
                  </span>
                )}
              </div>
            </div>

            {/* البحث */}
            <div className="relative mb-6">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => searchLocations(e.target.value)}
                placeholder="ابحث عن أي مدينة أو مكان..."
                className="w-full border border-gray-200 rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 bg-gray-50 hover:bg-white"
              />
              <Search className="h-5 w-5 text-gray-400 absolute left-4 top-3.5" />
              {(isLoading || isSearchingExternal) && (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600 absolute right-4 top-4" />
              )}
            </div>

            {/* نوع الموقع */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">نوع الموقع</label>
              <div className="space-y-2">
                {locationTypes.map(type => (
                  <button
                    key={type.value}
                    onClick={() => setSelectedType(type.value)}
                    className={`w-full text-right py-2 px-4 rounded-lg transition-all duration-200 ${
                      selectedType === type.value
                        ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            {/* سجل البحث */}
            {showHistory && searchHistory.length > 0 && (
              <div className="mb-6 bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-gray-900">سجل البحث</h3>
                  <button
                    onClick={clearSearchHistory}
                    className="text-xs text-red-600 hover:text-red-700"
                  >
                    مسح الكل
                  </button>
                </div>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {searchHistory.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span className="text-gray-700 truncate flex-1">{item.query}</span>
                      <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded">
                        {item.results}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* عدد النتائج */}
            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <div className="flex justify-between items-center">
                <span className="text-sm text-blue-700">عدد النتائج</span>
                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-sm font-medium">
                  {allLocations.length}
                </span>
              </div>
              {externalResults.length > 0 && (
                <div className="mt-2 text-xs text-blue-600">
                  {externalResults.length} موقع خارجي موجود
                </div>
              )}
            </div>

            {/* قائمة المواقع */}
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {allLocations.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>لا توجد نتائج</p>
                  {searchQuery.length >= 2 && (
                    <p className="text-sm mt-2">جاري البحث عن "{searchQuery}"...</p>
                  )}
                </div>
              ) : (
                allLocations.map(location => (
                  <div
                    key={location.id}
                    className={`flex items-center space-x-3 space-x-reverse p-4 rounded-xl border transition-all duration-200 cursor-pointer group ${
                      selectedLocation?.id === location.id
                        ? 'bg-indigo-50 border-indigo-200 shadow-sm'
                        : 'bg-white border-gray-200 hover:bg-gray-50 hover:border-gray-300'
                    } ${location.isExternal ? 'border-l-4 border-l-green-500' : ''}`}
                    onClick={() => handleLocationSelect(location)}
                  >
                    <div className={`p-2 rounded-lg ${
                      selectedLocation?.id === location.id 
                        ? 'bg-indigo-100' 
                        : location.isExternal 
                          ? 'bg-green-100' 
                          : 'bg-gray-100 group-hover:bg-gray-200'
                    }`}>
                      {location.isExternal ? (
                        <Plus className="h-4 w-4 text-green-600" />
                      ) : (
                        <MapPin className={`h-4 w-4 ${
                          selectedLocation?.id === location.id ? 'text-indigo-600' : 'text-gray-600'
                        }`} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className={`font-medium truncate ${
                          selectedLocation?.id === location.id ? 'text-indigo-700' : 'text-gray-900'
                        }`}>
                          {location.name}
                        </h3>
                        {location.isExternal && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                            جديد
                          </span>
                        )}
                        {location.isFavorite && !location.isExternal && (
                          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        )}
                      </div>
                      <p className="text-sm text-gray-500 truncate">{location.country}</p>
                      {locationNotes[location.id] && (
                        <p className="text-xs text-gray-400 mt-1 truncate">
                          {locationNotes[location.id]}
                        </p>
                      )}
                      {location.isExternal ? (
                        <div className="flex gap-2 mt-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              addToPermanentList(location)
                            }}
                            className="text-xs bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded transition-colors"
                          >
                            إضافة للقائمة
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-1 mt-2">
                          <button
                            onClick={(e) => toggleFavorite(location.id, e)}
                            className={`p-1 rounded transition-colors ${
                              location.isFavorite 
                                ? 'bg-yellow-100 text-yellow-600' 
                                : 'bg-gray-100 text-gray-400 hover:bg-yellow-50 hover:text-yellow-500'
                            }`}
                          >
                            <Star className={`h-3 w-3 ${location.isFavorite ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            onClick={(e) => deleteLocation(location.id, e)}
                            className="p-1 rounded bg-gray-100 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* قسم الخريطة */}
          <div className="lg:col-span-3">
            {/* شريط معلومات الموقع المحدد */}
            {selectedLocation && (
              <div className="bg-gradient-to-r from-indigo-500 to-blue-600 text-white p-4 rounded-t-xl">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-lg">{selectedLocation.name}</h3>
                      {selectedLocation.isFavorite && (
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      )}
                    </div>
                    <p className="text-blue-100">{selectedLocation.country}</p>
                    <p className="text-blue-200 text-sm mt-1">
                      {selectedLocation.lat.toFixed(4)}°, {selectedLocation.lng.toFixed(4)}°
                      {selectedLocation.isExternal && (
                        <span className="ml-2 bg-white/20 px-2 py-1 rounded text-xs">
                          موقع خارجي
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleFavorite(selectedLocation.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        selectedLocation.isFavorite 
                          ? 'bg-yellow-400 text-white' 
                          : 'bg-white/20 hover:bg-white/30'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${selectedLocation.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      onClick={() => setSelectedLocation(null)}
                      className="bg-white/20 hover:bg-white/30 p-2 rounded-lg transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* ملاحظات الموقع */}
                <div className="mt-3">
                  <textarea
                    placeholder="أضف ملاحظات عن هذا الموقع..."
                    value={locationNotes[selectedLocation.id] || ''}
                    onChange={(e) => updateLocationNotes(selectedLocation.id, e.target.value)}
                    className="w-full bg-white/20 border border-white/30 rounded-lg p-2 text-white placeholder-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
                    rows={2}
                  />
                </div>
              </div>
            )}
            
            {/* الخريطة */}
            <div className="h-96 sm:h-[500px]">
              <MapComponent
                locations={allLocations}
                selectedLocation={selectedLocation}
                onLocationSelect={handleLocationSelect}
              />
            </div>

            {/* إحصائيات متقدمة */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 p-4">
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                <div className="text-2xl font-bold text-indigo-600 mb-1">{locations.length}</div>
                <div className="text-sm text-gray-600">المواقع المحفوظة</div>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                <div className="text-2xl font-bold text-yellow-600 mb-1">
                  {locations.filter(l => l.isFavorite).length}
                </div>
                <div className="text-sm text-gray-600">المفضلة</div>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                <div className="text-2xl font-bold text-green-600 mb-1">
                  {locations.filter(l => l.type === 'capital').length}
                </div>
                <div className="text-sm text-gray-600">عواصم</div>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                <div className="text-2xl font-bold text-purple-600 mb-1">
                  {searchHistory.length}
                </div>
                <div className="text-sm text-gray-600">عمليات بحث</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}