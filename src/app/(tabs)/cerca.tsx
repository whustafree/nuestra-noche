import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { Camera, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { Ionicons } from '@expo/vector-icons';
import { Chip, Empty } from '../../components/ui';
import { colors } from '../../theme';
import { CATEGORY_LABEL, fetchNearbyPlaces, type Place, type PlaceCategory } from '../../utils/places';
import { mapStyle } from '../../utils/mapStyle';

type Filter = 'todos' | PlaceCategory;

function distanceMeters(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export default function CercaScreen() {
  const camera = useRef<CameraRef>(null);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [filter, setFilter] = useState<Filter>('todos');
  const [selected, setSelected] = useState<Place | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        if (alive) {
          setDenied(true);
          setLoading(false);
        }
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coords = {
        lat: position.coords.latitude,
        lon: position.coords.longitude,
      };
      const found = await fetchNearbyPlaces(coords.lat, coords.lon);
      if (alive) {
        setLocation(coords);
        setPlaces(found);
        setLoading(false);
      }
    })().catch(() => {
      if (alive) setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const visible = useMemo(
    () => (filter === 'todos' ? places : places.filter((place) => place.category === filter)),
    [places, filter],
  );

  function focus(place: Place) {
    camera.current?.flyTo({ center: [place.lon, place.lat], zoom: 16, duration: 900 });
    setSelected(place);
  }

  async function openIn(service: 'maps' | 'uber' | 'didi' | 'share', place: Place) {
    const query = encodeURIComponent(
      place.address ? `${place.name}, ${place.address}` : `${place.name}`,
    );
    const coords = `${place.lat},${place.lon}`;
    const urls: Record<typeof service, string> = {
      maps: `https://www.google.com/maps/search/?api=1&query=${coords}`,
      uber: `https://m.uber.com/ul/?action=setPickup&dropoff[latitude]=${place.lat}&dropoff[longitude]=${place.lon}&dropoff[nickname]=${query}`,
      didi: 'https://web.didiglobal.com/',
      share: `https://www.google.com/maps/search/?api=1&query=${coords}`,
    };
    if (service === 'share') {
      await Linking.openURL(`sms:?body=Nos vemos en ${place.name} - ${urls.share}`);
    } else {
      await Linking.openURL(urls[service]);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>Cerca de ti</Text>
        <Text style={styles.subtitle}>Flores, regalos y moteles · OpenStreetMap</Text>
      </View>

      {denied ? (
        <View style={styles.centered}>
          <Empty text="Necesitamos permiso de ubicación para mostrarte los sitios cercanos." />
        </View>
      ) : loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.gold} />
          <Text style={styles.loadingText}>Buscando lugares cerca de ti…</Text>
        </View>
      ) : (
        <>
          <View style={styles.mapWrap}>
            <Map mapStyle={mapStyle as never} style={styles.map} attribution={false}>
              <Camera
                ref={camera}
                initialViewState={
                  location
                    ? { center: [location.lon, location.lat], zoom: 14 }
                    : undefined
                }
              />
              {visible.slice(0, 40).map((place) => (
                <Marker key={place.id} lngLat={[place.lon, place.lat]} onPress={() => focus(place)}>
                  <View style={styles.pin}>
                    <Ionicons
                      name={place.category === 'flores' ? 'flower-outline' : place.category === 'regalos' ? 'gift-outline' : 'bed-outline'}
                      size={14}
                      color={colors.cream}
                    />
                  </View>
                </Marker>
              ))}
            </Map>
          </View>

          <View style={styles.filters}>
            {(['todos', 'flores', 'regalos', 'moteles'] as Filter[]).map((item) => (
              <Chip key={item} label={item === 'todos' ? 'Todo' : CATEGORY_LABEL[item]} active={filter === item} onPress={() => setFilter(item)} />
            ))}
          </View>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {visible.length === 0 ? (
              <Empty text="No encontramos sitios de esta categoría cerca. Prueba con otro filtro." />
            ) : (
              visible.map((place) => {
                const meters = location
                  ? distanceMeters(location.lat, location.lon, place.lat, place.lon)
                  : 0;
                return (
                  <TouchableOpacity key={place.id} style={styles.place} onPress={() => focus(place)}>
                    <View style={styles.placeIcon}>
                      <Ionicons
                        name={place.category === 'flores' ? 'flower-outline' : place.category === 'regalos' ? 'gift-outline' : 'bed-outline'}
                        size={17}
                        color={colors.gold}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.placeName}>{place.name}</Text>
                      <Text style={styles.placeMeta}>
                        {CATEGORY_LABEL[place.category]} · {meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`}
                        {place.opening ? ` · ${place.opening}` : ''}
                      </Text>
                      {place.address ? <Text style={styles.placeAddress}>{place.address}</Text> : null}
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.gold} />
                  </TouchableOpacity>
                );
              })
            )}
            <Text style={styles.credit}>Datos © OpenStreetMap · teselas © CARTO</Text>
          </ScrollView>
        </>
      )}

      {selected ? (
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>{selected.name}</Text>
          <Text style={styles.sheetNote}>{selected.address || 'Dirección en el mapa'}</Text>
          <View style={styles.sheetOptions}>
            <TouchableOpacity style={styles.sheetBtn} onPress={() => openIn('maps', selected)}>
              <Text style={styles.sheetBtnText}>Google Maps</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetBtn} onPress={() => openIn('uber', selected)}>
              <Text style={styles.sheetBtnText}>Uber</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetBtn} onPress={() => openIn('didi', selected)}>
              <Text style={styles.sheetBtnText}>DiDi</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetBtn} onPress={() => openIn('share', selected)}>
              <Text style={styles.sheetBtnText}>Enviar</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={() => setSelected(null)} style={styles.close}>
            <Text style={styles.closeText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ink },
  header: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 10 },
  title: { color: colors.gold, fontFamily: 'serif', fontSize: 28, fontWeight: '600' },
  subtitle: { color: colors.creamFaint, fontSize: 10, marginTop: 3 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: colors.creamDim, fontSize: 12, marginTop: 12 },
  mapWrap: { height: 270, marginHorizontal: 16, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldSoft },
  map: { flex: 1 },
  pin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.wine,
    borderWidth: 1,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filters: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12 },
  list: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 140 },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.goldSoft,
    borderRadius: 12,
    backgroundColor: colors.surface,
    padding: 11,
    marginBottom: 8,
  },
  placeIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(201,162,39,.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeName: { color: colors.cream, fontSize: 12, fontWeight: '600' },
  placeMeta: { color: colors.creamFaint, fontSize: 9, marginTop: 2 },
  placeAddress: { color: colors.creamDim, fontSize: 9, marginTop: 2 },
  credit: { color: colors.creamFaint, fontSize: 8, textAlign: 'center', marginTop: 16 },
  sheet: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: '#1c1315',
    borderWidth: 1,
    borderColor: colors.goldSoft,
    borderRadius: 16,
    padding: 14,
  },
  sheetTitle: { color: colors.cream, fontSize: 14, fontWeight: '600' },
  sheetNote: { color: colors.creamFaint, fontSize: 10, marginTop: 2 },
  sheetOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12 },
  sheetBtn: { borderWidth: 1, borderColor: colors.goldSoft, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 },
  sheetBtnText: { color: colors.gold, fontSize: 10 },
  close: { alignItems: 'center', marginTop: 12 },
  closeText: { color: colors.creamDim, fontSize: 10 },
});
