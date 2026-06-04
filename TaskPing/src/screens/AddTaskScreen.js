import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator, Switch,
  ScrollView, Modal, FlatList
} from 'react-native';
import { format, addDays } from 'date-fns';
import { supabase } from '../api/supabaseClient';
import { scheduleTaskNotification, requestPermissions } from '../notifications/notificationService';

// Generate next 30 days as selectable dates
const generateDates = () => {
  const dates = [];
  for (let i = 0; i < 30; i++) dates.push(addDays(new Date(), i));
  return dates;
};

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export default function AddTaskScreen({ navigation }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedDate, setSelectedDate] = useState(addDays(new Date(), 1));
  const [selectedHour, setSelectedHour] = useState(9);
  const [selectedMinute, setSelectedMinute] = useState(0);
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [permStatus, setPermStatus] = useState('');
  const [showDateModal, setShowDateModal] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);

  const getDueDate = () => {
    const d = new Date(selectedDate);
    d.setHours(selectedHour, selectedMinute, 0, 0);
    return d;
  };

  const handleSave = async () => {
    if (!title.trim()) return Alert.alert('Validation', 'Please enter a task title.');
    const dueDate = getDueDate();
    if (dueDate <= new Date()) return Alert.alert('Validation', 'Due date must be in the future.');

    setLoading(true);
    let notifId = null;

    if (notifEnabled) {
      const { granted, message } = await requestPermissions();
      setPermStatus(message);
      if (granted) {
        notifId = await scheduleTaskNotification({ title, due_date: dueDate });
      }
    }

    const { error } = await supabase.from('tasks').insert({
      title: title.trim(),
      description: description.trim(),
      due_date: dueDate.toISOString(),
      notifications_enabled: notifEnabled,
      notif_id: notifId,
    });

    setLoading(false);
    if (error) {
      Alert.alert('Error saving task', error.message);
    } else {
      Alert.alert('✅ Task saved', notifId ? 'Notification scheduled 10 min before due time.' : 'Task saved without notification.');
      navigation.goBack();
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>

      <Text style={styles.label}>Task Title *</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Submit assignment"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, { height: 80 }]}
        placeholder="Optional details..."
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <Text style={styles.label}>Due Date & Time *</Text>

      {/* Date/Time display card */}
      <View style={styles.dateCard}>
        <Text style={styles.dateCardDate}>{format(selectedDate, 'EEEE, MMM dd yyyy')}</Text>
        <Text style={styles.dateCardTime}>
          {String(selectedHour).padStart(2, '0')}:{String(selectedMinute).padStart(2, '0')}
        </Text>
      </View>

      <View style={styles.pickerRow}>
        <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowDateModal(true)}>
          <Text style={styles.pickerBtnText}>📅 Pick Date</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowTimeModal(true)}>
          <Text style={styles.pickerBtnText}>🕐 Pick Time</Text>
        </TouchableOpacity>
      </View>

      {/* Notification toggle */}
      <View style={styles.row}>
        <Text style={styles.label}>🔔 Enable Notification</Text>
        <Switch
          value={notifEnabled}
          onValueChange={setNotifEnabled}
          thumbColor={notifEnabled ? '#4F46E5' : '#ccc'}
          trackColor={{ true: '#C7D2FE', false: '#eee' }}
        />
      </View>
      {notifEnabled && (
        <Text style={styles.hint}>You'll be notified 10 minutes before the due time.</Text>
      )}
      {permStatus ? (
        <Text style={[styles.hint, { color: permStatus.includes('denied') ? '#EF4444' : '#10B981' }]}>
          {permStatus}
        </Text>
      ) : null}

      <TouchableOpacity
        style={[styles.saveBtn, loading && { opacity: 0.6 }]}
        onPress={handleSave}
        disabled={loading}
      >
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Task</Text>}
      </TouchableOpacity>

      {/* ── Date Modal ── */}
      <Modal visible={showDateModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Select Date</Text>
            <FlatList
              data={generateDates()}
              keyExtractor={(item) => item.toISOString()}
              renderItem={({ item }) => {
                const isSelected = format(item, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
                return (
                  <TouchableOpacity
                    style={[styles.optionItem, isSelected && styles.optionSelected]}
                    onPress={() => { setSelectedDate(item); setShowDateModal(false); }}
                  >
                    <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                      {format(item, 'EEEE, MMM dd yyyy')}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
            <TouchableOpacity style={styles.modalCancel} onPress={() => setShowDateModal(false)}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Time Modal ── */}
      <Modal visible={showTimeModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Select Time</Text>
            <View style={styles.timePickerRow}>
              {/* Hour column */}
              <View style={{ flex: 1 }}>
                <Text style={styles.timeColLabel}>Hour</Text>
                <FlatList
                  data={HOURS}
                  keyExtractor={(h) => String(h)}
                  style={{ maxHeight: 200 }}
                  renderItem={({ item }) => {
                    const isSelected = item === selectedHour;
                    return (
                      <TouchableOpacity
                        style={[styles.timeItem, isSelected && styles.optionSelected]}
                        onPress={() => setSelectedHour(item)}
                      >
                        <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                          {String(item).padStart(2, '0')}
                        </Text>
                      </TouchableOpacity>
                    );
                  }}
                />
              </View>
              <Text style={styles.timeSep}>:</Text>
              {/* Minute column */}
              <View style={{ flex: 1 }}>
                <Text style={styles.timeColLabel}>Minute</Text>
                <FlatList
                  data={MINUTES}
                  keyExtractor={(m) => String(m)}
                  style={{ maxHeight: 200 }}
                  renderItem={({ item }) => {
                    const isSelected = item === selectedMinute;
                    return (
                      <TouchableOpacity
                        style={[styles.timeItem, isSelected && styles.optionSelected]}
                        onPress={() => setSelectedMinute(item)}
                      >
                        <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                          {String(item).padStart(2, '0')}
                        </Text>
                      </TouchableOpacity>
                    );
                  }}
                />
              </View>
            </View>
            <TouchableOpacity
              style={styles.modalDone}
              onPress={() => setShowTimeModal(false)}
            >
              <Text style={styles.saveBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5FF' },
  label: { fontWeight: '600', marginBottom: 6, color: '#333', marginTop: 16 },
  input: {
    borderWidth: 1, borderColor: '#DDD', borderRadius: 10,
    padding: 12, backgroundColor: '#fff', fontSize: 15,
  },
  dateCard: {
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1,
    borderColor: '#DDD', padding: 16, alignItems: 'center', marginTop: 8,
  },
  dateCardDate: { fontSize: 15, fontWeight: '600', color: '#1F2937' },
  dateCardTime: { fontSize: 32, fontWeight: 'bold', color: '#4F46E5', marginTop: 4 },
  pickerRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  pickerBtn: {
    flex: 1, backgroundColor: '#EEF2FF', borderRadius: 10,
    padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#C7D2FE',
  },
  pickerBtnText: { color: '#4F46E5', fontWeight: '600', fontSize: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  hint: { color: '#6B7280', fontSize: 13, marginTop: 4 },
  saveBtn: {
    backgroundColor: '#4F46E5', borderRadius: 12,
    padding: 16, alignItems: 'center', marginTop: 30, marginBottom: 40,
  },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  // Modal styles
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#fff', borderTopLeftRadius: 20,
    borderTopRightRadius: 20, padding: 20, maxHeight: '80%',
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#1F2937', marginBottom: 16, textAlign: 'center' },
  optionItem: { padding: 14, borderRadius: 10, marginBottom: 4 },
  optionSelected: { backgroundColor: '#4F46E5' },
  optionText: { fontSize: 15, color: '#1F2937' },
  optionTextSelected: { color: '#fff', fontWeight: '600' },
  modalCancel: { marginTop: 10, padding: 14, alignItems: 'center' },
  modalCancelText: { color: '#EF4444', fontWeight: '600', fontSize: 15 },
  modalDone: {
    backgroundColor: '#4F46E5', borderRadius: 10,
    padding: 14, alignItems: 'center', marginTop: 12,
  },
  timePickerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  timeColLabel: { textAlign: 'center', fontWeight: '600', color: '#6B7280', marginBottom: 8 },
  timeItem: { padding: 10, borderRadius: 8, alignItems: 'center', marginBottom: 2 },
  timeSep: { fontSize: 28, fontWeight: 'bold', color: '#4F46E5', paddingTop: 30 },
});