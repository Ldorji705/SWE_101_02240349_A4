import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { format } from 'date-fns';

export default function TaskItem({ task, onPress, onDelete }) {
  const isOverdue = new Date(task.due_date) < new Date() && !task.is_completed;

  return (
    <TouchableOpacity style={[styles.card, isOverdue && styles.overdue]} onPress={onPress}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, task.is_completed && styles.done]}>{task.title}</Text>
        <Text style={styles.date}>
          {task.is_completed ? '✅ Done' : isOverdue ? '🔴 Overdue' : '🕐 Pending'} ·{' '}
          {format(new Date(task.due_date), 'MMM dd, HH:mm')}
        </Text>
        <Text style={styles.notif}>
          {task.notifications_enabled ? '🔔 Notification on' : '🔕 No notification'}
        </Text>
      </View>
      <TouchableOpacity onPress={onDelete} style={styles.deleteBtn}>
        <Text style={styles.deleteText}>✕</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginHorizontal: 16, marginTop: 12,
    flexDirection: 'row', alignItems: 'center',
    elevation: 2,
  },
  overdue: { borderLeftWidth: 4, borderLeftColor: '#EF4444' },
  title: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  done: { textDecorationLine: 'line-through', color: '#9CA3AF' },
  date: { color: '#6B7280', marginTop: 4, fontSize: 13 },
  notif: { color: '#9CA3AF', marginTop: 2, fontSize: 12 },
  deleteBtn: { padding: 8 },
  deleteText: { color: '#EF4444', fontSize: 18, fontWeight: 'bold' },
});