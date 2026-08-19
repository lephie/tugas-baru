import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { supabase } from '../lib/supabase';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Notes'>;

type Note = {
  id: number;
  user_id: string;
  title: string;
  content: string | null;
  created_at: string;
};

export default function NotesScreen({ navigation }: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);

  // form tambah
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [adding, setAdding] = useState(false);

  // modal edit
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [saving, setSaving] = useState(false);

  const loadNotes = useCallback(async (isMountedRef: { current: boolean }) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: false });

    if (!isMountedRef.current) return; // hindari setState setelah unmount

    if (error) {
      Alert.alert('Gagal memuat catatan', error.message);
    } else {
      setNotes((data ?? []) as Note[]);
    }
    setLoading(false);
  }, []);

  // Load data saat screen dibuka + cleanup agar tidak ada memory leak
  useEffect(() => {
    const isMountedRef = { current: true };
    loadNotes(isMountedRef);
    return () => {
      isMountedRef.current = false;
    };
  }, [loadNotes]);

  const handleAdd = async () => {
    if (!newTitle.trim()) {
      Alert.alert('Judul kosong', 'Isi judul catatan terlebih dahulu.');
      return;
    }

    setAdding(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setAdding(false);
      return;
    }

    const { error } = await supabase.from('notes').insert({
      title: newTitle.trim(),
      content: newContent.trim() || null,
      user_id: user.id,
    });

    setAdding(false);

    if (error) {
      Alert.alert('Gagal menambah', error.message);
      return;
    }

    setNewTitle('');
    setNewContent('');
    loadNotes({ current: true });
  };

  const handleDelete = (note: Note) => {
    Alert.alert('Hapus catatan', `Hapus "${note.title}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('notes')
            .delete()
            .eq('id', note.id);
          if (error) {
            Alert.alert('Gagal menghapus', error.message);
            return;
          }
          setNotes((prev) => prev.filter((n) => n.id !== note.id));
        },
      },
    ]);
  };

  const openEdit = (note: Note) => {
    setEditingNote(note);
    setEditTitle(note.title);
    setEditContent(note.content ?? '');
  };

  const handleSaveEdit = async () => {
    if (!editingNote) return;
    if (!editTitle.trim()) {
      Alert.alert('Judul kosong', 'Isi judul catatan terlebih dahulu.');
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from('notes')
      .update({ title: editTitle.trim(), content: editContent.trim() || null })
      .eq('id', editingNote.id);
    setSaving(false);

    if (error) {
      Alert.alert('Gagal menyimpan', error.message);
      return;
    }

    setEditingNote(null);
    loadNotes({ current: true });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigation.replace('Login');
  };

  return (
    <View style={styles.container}>
      <View style={styles.addBox}>
        <TextInput
          style={styles.input}
          placeholder="Judul catatan"
          value={newTitle}
          onChangeText={setNewTitle}
        />
        <TextInput
          style={styles.input}
          placeholder="Isi catatan (opsional)"
          value={newContent}
          onChangeText={setNewContent}
          multiline
        />
        <TouchableOpacity
          style={styles.button}
          onPress={handleAdd}
          disabled={adding}
        >
          {adding ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>+ Tambah Catatan</Text>
          )}
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={notes}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          ListEmptyComponent={
            <Text style={styles.empty}>Belum ada catatan. Tambahkan satu di atas!</Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.noteCard} onPress={() => openEdit(item)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.noteTitle}>{item.title}</Text>
                {!!item.content && <Text style={styles.noteContent}>{item.content}</Text>}
              </View>
              <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
                <Text style={styles.deleteText}>Hapus</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      )}

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      {/* Modal edit catatan */}
      <Modal visible={!!editingNote} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Edit Catatan</Text>
            <TextInput
              style={styles.input}
              placeholder="Judul"
              value={editTitle}
              onChangeText={setEditTitle}
            />
            <TextInput
              style={styles.input}
              placeholder="Isi catatan"
              value={editContent}
              onChangeText={setEditContent}
              multiline
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary, { flex: 1 }]}
                onPress={() => setEditingNote(null)}
              >
                <Text style={styles.buttonText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, { flex: 1 }]}
                onPress={handleSaveEdit}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  addBox: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  buttonSecondary: { backgroundColor: '#6b7280' },
  buttonText: { color: '#fff', fontWeight: '600' },
  empty: { textAlign: 'center', color: '#888', marginTop: 24 },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
  },
  noteTitle: { fontSize: 16, fontWeight: '600' },
  noteContent: { color: '#555', marginTop: 4 },
  deleteBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  deleteText: { color: '#dc2626', fontWeight: '600' },
  logoutButton: { padding: 16, alignItems: 'center' },
  logoutText: { color: '#dc2626', fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalBox: { backgroundColor: '#fff', borderRadius: 12, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
});
