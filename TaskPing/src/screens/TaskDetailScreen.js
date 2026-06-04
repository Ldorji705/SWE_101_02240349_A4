import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Switch, Alert, TouchableOpacity } from 'react-native';
import { supabase } from '../api/supabaseClient';
import { format } from 'date-fns';
import { scheduleTaskNotification, cancelTaskNotification } from '../notifications/notificationService';

export default function TaskDetailScreen({ route, navigation }) {
  const { taskId } = route.params;
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    const fetchTask = async () => {
      const { data, error } = await supabase.from('tasks').select('*').eq('id', taskId).single();
      if (error) Alert.alert('Error', error.message);
      else setTask(data);
      setLoading(false);
    };
    fetchTask();
  }, [taskId]);

  const toggleNotification = async (value) => {
    setToggling(true);
    let notifId = task.notif_id;

    if (value) {
      notifId = await scheduleTaskNotification(task);
    } else {
      await cancelTaskNotification(task.notif_id);
      notifId = null;
    }

    await supabase.from('tasks').update({
      notifications_enabled: value,
      notif_id: notifId,
    }).eq('id', taskId);

    setTask(prev => ({ ...prev, notifications_enabled: value, notif_id: notifId }));
    setToggling(false);
  };

  const markComplete = async () => {
    await supabase.from('tasks').update({ is_completed: true }).eq('id', taskId);
    setTask(prev => ({ ...prev, is_completed: true }));
    Alert.alert('✅ Done!', 'Task marked as complete.');
  };

  if (loading) return <ActivityIndicator size="large" color="#4F46E5" style={{ marginTop: 60 }} />;
  if (!task) return <Text style={{ textAlign: 'center', marginTop: 60 }}>Task not found.</Text>;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{task.title}</Text>
        {task.description ? <Text style={styles.desc}>{task.description}</Text> : null}

        <View style={styles.row}>
          <Text style={styles.meta}>📅 Due:</Text>
          <Text style={styles.metaVal}>{format(new Date(task.due_date), 'MMM dd, yyyy  HH:mm')}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.meta}>Status:</Text>
          <Text style={[styles.metaVal, { color: task.is_completed ? '#10B981' : '#F59E0B' }]}>
            {task.is_completed ? '✅ Completed' : '🕐 Pending'}
          </Text>
        </View>

        <View style={[styles.row, { marginTop: 20 }]}>
          <Text style={styles.meta}>🔔 Notification</Text>
          {toggling
            ? <ActivityIndicator size="small" color="#4F46E5" />
            : <Switch
                value={task.notifications_enabled}
                onValueChange={toggleNotification}
                thumbColor={task.notifications_enabled ? '#4F46E5' : '#ccc'}
                trackColor={{ true: '#C7D2FE', false: '#eee' }}
              />
          }
        </View>

        <Text style={styles.notifHint}>
          {task.notifications_enabled
            ? '🟢 You will be notified 10 min before due time'
            : '🔴 Notifications disabled for this task'}
        </Text>
      </View>

      {!task.is_completed && (
        <TouchableOpacity style={styles.button} onPress={markComplete}>
          <Text style={styles.buttonText}>Mark as Complete</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5FF', padding: 20 },
  card: {
    backgroundColor: '#fff', borderRadius: 16,
    padding: 20, elevation: 2,
  },
  title: { fontSize: 22, fontWeight: 'bold', color: '#1F2937', marginBottom: 8 },
  desc: { color: '#6B7280', marginBottom: 16, lineHeight: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  meta: { color: '#6B7280', fontWeight: '600' },
  metaVal: { color: '#1F2937', fontWeight: '500' },
  notifHint: { marginTop: 8, fontSize: 13, color: '#6B7280' },
  button: {
    backgroundColor: '#10B981', borderRadius: 12,
    padding: 16, alignItems: 'center', marginTop: 24,
  },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});