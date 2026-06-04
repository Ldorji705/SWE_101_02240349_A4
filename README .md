# TaskPing 📋

A task reminder mobile application built with React Native (Expo) that sends push notifications to remind users before their tasks are due.

---

## App Name & Description

**TaskPing** is a task management app where users can create tasks with due dates and receive timely push notifications. The app demonstrates a complete push notification flow — from requesting device permissions and scheduling local notifications, to registering with Expo's push service and triggering remote notifications from a Supabase backend.

---

## Domain & Main User Scenario

**Domain:** Personal productivity / Task management

**Main scenario:**
1. User opens the app and creates a task with a title, description, and due date/time
2. The app schedules a local notification to fire 10 minutes before the task is due
3. The device is registered with Expo Push Notification Service and the push token is stored in Supabase
4. A developer can trigger a remote push notification to all registered devices via a Supabase Edge Function
5. When the user taps the notification, the app opens and navigates directly to that task's detail screen

---

## Notification Types Implemented

### Local Notifications
- Scheduled automatically when a task is created with notifications enabled
- Fires **10 minutes before** the task due date/time
- Can be cancelled or toggled off per task from the Task Detail screen
- Includes a data payload with `taskId` for deep navigation on tap

### Remote Push Notifications (Server-Triggered)
- Device registers with Expo Push Notification Service on app launch
- Expo push token is stored in Supabase `push_tokens` table
- A Supabase Edge Function (`send-push`) receives a POST request and forwards the notification to all registered devices via Expo's Push API
- Endpoint is protected with an API key (`x-api-key` header)

---

## Notification Handling

| State | Behaviour |
|-------|-----------|
| **Foreground** | Notification appears as an alert banner (handled by `setNotificationHandler`) |
| **Background / Closed** | Notification appears in the Android system tray |
| **Tapped** | App opens and navigates to `TaskDetail` screen, preloading the task using `taskId` from the notification data payload |

---

## Project Structure

```
TaskPing/
├── src/
│   ├── screens/
│   │   ├── HomeScreen.js            # Task list, delete tasks
│   │   ├── AddTaskScreen.js         # Create task + schedule notification
│   │   └── TaskDetailScreen.js      # Task detail, toggle notification on/off
│   ├── components/
│   │   ├── TaskItem.js              # Reusable task list item component
│   │   └── NotificationToggle.js    # Reusable notification switch component
│   ├── notifications/
│   │   └── notificationService.js   # Permission, token registration, scheduling
│   ├── api/
│   │   └── supabaseClient.js        # Supabase client initialisation
│   └── navigation/
│       └── AppNavigator.js          # React Navigation stack setup
├── supabase/
│   └── functions/
│       └── send-push/
│           └── index.ts             # Edge function to trigger remote push
├── .env                             # Environment variables (not committed)
├── .env.example                     # Safe sample env file
├── app.json                         # Expo config with notification settings
├── App.js                           # Root component, notification listeners
└── README.md
```

---

## Backend Details

**Service:** Supabase (BaaS — Backend as a Service)

### Database Tables

| Table | Purpose |
|-------|---------|
| `tasks` | Stores all user tasks with title, description, due date, completion state, and notification ID |
| `push_tokens` | Stores Expo push tokens per device for remote notifications |

### Edge Function Endpoints

| Method | URL | Purpose |
|--------|-----|---------|
| `POST` | `https://efirgmzncgvrarwmwrto.supabase.co/functions/v1/send-push` | Sends a remote push notification to all registered devices |

**Authentication:** `x-api-key` header required

**Request body:**
```json
{
  "title": "Notification Title",
  "body": "Notification message here",
  "data": {}
}
```

**Example curl request to trigger remote push:**
```bash
curl -X POST https://efirgmzncgvrarwmwrto.supabase.co/functions/v1/send-push \
  -H "Content-Type: application/json" \
  -H "x-api-key: mysecret123" \
  -d '{"title": "🔥 Reminder", "body": "You have pending tasks!", "data": {}}'
```

---

## Android Notification Channel

| Property | Value |
|----------|-------|
| Channel ID | `task-reminders` |
| Channel Name | Task Reminders |
| Importance | HIGH |
| Sound | Default |
| Vibration | Enabled |

---

## Setup Instructions

### Prerequisites
- Node.js installed on your machine
- Expo Go app installed on your Android device
- Supabase account (free tier is sufficient)

### 1. Clone the repository
```bash
git clone https://github.com/yourusername/taskping.git
cd taskping
```

### 2. Install dependencies
```bash
npx expo install expo-notifications expo-device expo-constants
npx expo install @react-navigation/native @react-navigation/native-stack
npx expo install react-native-screens react-native-safe-area-context
npm install @supabase/supabase-js react-native-url-polyfill date-fns
```

### 3. Set up environment variables
Create a `.env` file in the root of the project:
```env
EXPO_PUBLIC_SUPABASE_URL=https://efirgmzncgvrarwmwrto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```
Replace `your-anon-key-here` with your actual Supabase anon/public key from:
**Supabase Dashboard → Settings → API → anon/public key**

### 4. Set up Supabase database
Run this SQL in your Supabase SQL Editor:
```sql
-- Tasks table
create table tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  due_date timestamptz not null,
  is_completed boolean default false,
  notifications_enabled boolean default true,
  notif_id text,
  created_at timestamptz default now()
);

-- Push tokens table
create table push_tokens (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  device_id text,
  created_at timestamptz default now()
);

-- Row Level Security
alter table tasks enable row level security;
create policy "Allow all on tasks" on tasks for all using (true) with check (true);

alter table push_tokens enable row level security;
create policy "Allow all on push_tokens" on push_tokens for all using (true) with check (true);
```

### 5. Run the Expo app
```bash
npx expo start --clear
```
Scan the QR code with **Expo Go** on your Android device.

> Make sure your phone and computer are on the **same WiFi network**.
> If not, use tunnel mode: `npx expo start --clear --tunnel`

### 6. Trigger a remote push notification
Once the app is running on your device (push token is registered in Supabase), run:
```bash
curl -X POST https://efirgmzncgvrarwmwrto.supabase.co/functions/v1/send-push \
  -H "Content-Type: application/json" \
  -H "x-api-key: mysecret123" \
  -d '{"title": "🔥 Test Push", "body": "TaskPing remote notification works!", "data": {}}'
```

---

## Dependencies

| Package | Purpose |
|---------|---------|
| expo | React Native framework |
| expo-notifications | Push notification handling (local + remote) |
| expo-device | Detect if running on a physical device |
| expo-constants | Access Expo project config and project ID |
| @react-navigation/native | Navigation container |
| @react-navigation/native-stack | Native stack navigator for screen transitions |
| react-native-screens | Native screen optimisation for navigation |
| react-native-safe-area-context | Handles phone notch and status bar |
| @supabase/supabase-js | Supabase client for database and Edge Functions |
| react-native-url-polyfill | URL polyfill required by Supabase on React Native |
| date-fns | Date formatting and manipulation utilities |

---

## Features

- 📋 View all tasks in a clean list sorted by due date
- ➕ Add tasks with title, description, and date/time picker
- 🔔 Enable or disable notifications per task
- ✅ Mark tasks as complete from the detail screen
- 🗑️ Delete tasks with confirmation dialog
- ⏰ Automatic local notification 10 minutes before due time
- 🌐 Remote push notifications triggered from Supabase backend
- 📲 Tap notification → navigate directly to task detail screen
- 🔴 Overdue tasks highlighted in red

---

## Limitations

- Tested on **Android only** (physical device required for Expo push tokens)
- Push notifications do **not** work on emulators — a real device is required
- Remote push sends to **all** registered devices (no per-user filtering)
- No user authentication — app is single-user
- Date picker supports up to 30 days ahead
- Minute selection is in 5-minute intervals

---

## Screenshots

## Screenshots

<p align="center">
  <img src="images/1.jpeg" width="200">
  <img src="images/2.jpeg" width="200">
  <img src="images/WhatsApp Image 2026-06-04 at 10.06.38.jpeg" width="200">
  <img src="images/WhatsApp Image 2026-06-04 at 10.06.37.jpeg" width="200">
  <img src="images/Screenshot 2026-06-04 at 10.22.33 AM.png" width="200">
</p>

---

## Author

- **Name:** Lhundup Dorji
- **Module:** SWE201
- **Assignment:** Assignment 4 — Push Notifications and Device Features
