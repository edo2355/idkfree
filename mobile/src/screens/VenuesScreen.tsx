import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, MapPin, Users } from 'lucide-react-native';
import { GlassCard } from '../components/ui/GlassCard';

export function VenuesScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  
  const [venues, setVenues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchVenues = async () => {
      try {
        const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://idkfree.onrender.com/api';
        const res = await fetch(`${API_URL}/venues`); 
        if (res.ok) {
          const data = await res.json();
          setVenues(Array.isArray(data) ? data : (data.venues || []));
        }
      } catch (error) {
        console.error("Error cargando venues:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchVenues();
  }, []);

  const filteredVenues = venues.filter(v => 
    v.name?.toLowerCase().includes(search.toLowerCase()) || 
    v.city?.toLowerCase().includes(search.toLowerCase())
  );

  const renderVenue = ({ item }: { item: any }) => (
    <TouchableOpacity 
      activeOpacity={0.8} 
      onPress={() => navigation.navigate('VenueDetail', { venueId: item.id })}
      style={styles.cardWrapper}
    >
      <GlassCard style={styles.card} intensity={20}>
        <View style={styles.iconContainer}>
          <MapPin size={24} color="#00E5FF" />
        </View>
        <View style={styles.infoContainer}>
          <Text style={styles.venueName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.venueLocation}>{item.city ? `${item.city}, ` : ''}{item.country}</Text>
          
          <View style={styles.statsRow}>
            <View style={styles.statBadge}>
              <Users size={12} color="#888" />
              <Text style={styles.statText}>Cap: {item.capacity || 'N/A'}</Text>
            </View>
          </View>
        </View>
      </GlassCard>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Recintos</Text>
        <Text style={styles.subtitle}>{venues.length} estadios disponibles</Text>
      </View>

      <View style={styles.searchContainer}>
        <Search size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por estadio o ciudad..."
          placeholderTextColor="#666"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#00E5FF" />
          <Text style={{ color: '#888', marginTop: 10 }}>Cargando 4,500+ estadios...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredVenues}
          keyExtractor={item => item.id.toString()}
          renderItem={renderVenue}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          ListEmptyComponent={<Text style={styles.emptyText}>No se encontraron recintos.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  header: { paddingHorizontal: 20, paddingVertical: 15 },
  title: { color: '#fff', fontSize: 28, fontWeight: '900' },
  subtitle: { color: '#888', fontSize: 14, marginTop: 4 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', marginHorizontal: 20, borderRadius: 14, paddingHorizontal: 15, height: 50, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', marginBottom: 15 },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, color: '#fff', fontSize: 15 },
  listContent: { paddingHorizontal: 20, paddingBottom: 40 },
  cardWrapper: { marginBottom: 12 },
  card: { flexDirection: 'row', padding: 16, alignItems: 'center' },
  iconContainer: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0, 229, 255, 0.1)', alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  infoContainer: { flex: 1 },
  venueName: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 2 },
  venueLocation: { color: '#888', fontSize: 13, marginBottom: 8 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, gap: 4 },
  statText: { color: '#888', fontSize: 11, fontWeight: '500' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: '#666', textAlign: 'center', marginTop: 40, fontSize: 15 }
});
