const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('android/app/src/main/assets/index.html', 'utf8');
const java = fs.readFileSync('android/app/src/main/java/dz/mushrifi/app/MainActivity.java', 'utf8');
const receiver = fs.readFileSync('android/app/src/main/java/dz/mushrifi/app/SummonsReminderReceiver.java', 'utf8');
const boot = fs.readFileSync('android/app/src/main/java/dz/mushrifi/app/ReminderBootReceiver.java', 'utf8');
const manifest = fs.readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');

assert.ok(html.includes('id="notificationPermissionStatus"'), 'settings show notification permission state');
assert.ok(html.includes('id="requestNotificationPermission"'), 'settings expose a dedicated permission request button');
assert.ok(html.includes('function renderNotificationPermissionStatus(granted)'), 'permission state has one renderer');
assert.ok(html.includes("AndroidBridge.hasNotificationPermission()"), 'permission state is read from the native bridge');
assert.ok(html.includes('window.onMushrifiNotificationPermissionChanged=granted=>{renderNotificationPermissionStatus(!!granted);'), 'native permission result refreshes the status and pending notification queue');
assert.ok(html.includes("AndroidBridge.requestNotificationPermission()"), 'settings button calls the native permission request');
assert.ok(html.includes("refreshNotificationPermissionStatus();refreshExactAlarmPermissionStatus();refreshAgendaNotificationStatus();"), 'notification, exact-alarm and agenda states are refreshed when the dashboard loads');

assert.ok(java.includes('@JavascriptInterface public boolean hasNotificationPermission()'), 'native bridge reports notification availability');
assert.ok(java.includes('return SummonsReminderReceiver.canPostNotifications(MainActivity.this);'), 'bridge checks Android permission, app-wide notification switch and the summons channel');
assert.ok(java.includes('private boolean hasNotificationRuntimePermission()'), 'runtime permission is separated from app/channel notification settings');
assert.ok(java.includes('Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS'), 'a blocked summons channel can be opened directly in Android settings');
assert.ok(java.includes('Settings.EXTRA_CHANNEL_ID, CHANNEL_ID'), 'the summons channel settings page targets the right channel');
assert.ok(java.includes('if (!SummonsReminderReceiver.canPostNotifications(MainActivity.this)) return;'), 'absence notifications are not marked as sent while Android blocks the channel');
assert.ok(java.includes('notifyNotificationPermissionState(SummonsReminderReceiver.canPostNotifications(this));'), 'returning from Android settings refreshes the complete notification state');
assert.ok(java.includes('@Override public void onRequestPermissionsResult('), 'permission result is handled');
assert.ok(java.includes('boolean granted = SummonsReminderReceiver.canPostNotifications(this);'), 'permission callback checks the complete notification state');
assert.ok(java.includes('if (!hasNotificationRuntimePermission() && Build.VERSION.SDK_INT >= 33)'), 'runtime permission is requested only when needed');

assert.ok(receiver.includes('static boolean canPostNotifications(Context context)'), 'native receiver exposes a shared notification gate');
assert.ok(receiver.includes('manager.areNotificationsEnabled()'), 'the app-wide Android notification switch is checked');
assert.ok(receiver.includes('manager.getNotificationChannel("guardian_summons")'), 'the summons/absence channel is checked');
assert.ok(receiver.includes('channel.getImportance() != NotificationManager.IMPORTANCE_NONE'), 'a disabled notification channel is rejected');
assert.ok(receiver.includes('if (!canPostNotifications(context)) return false;'), 'both direct notification types reject blocked permission/channel states');
assert.ok(receiver.includes('catch (SecurityException blocked)'), 'Android notification denial does not falsely report a successful post');

assert.ok(java.includes('putString(id, studentName + "|" + reminderMillis + "|" + appointmentMillis)'), 'scheduled summons reminders are persisted for recovery');
assert.ok(java.includes('rescheduleStoredReminders();'), 'stored reminders are restored when the app resumes');
assert.ok(boot.includes('Intent.ACTION_BOOT_COMPLETED'), 'reminders are restored after device reboot');
assert.ok(boot.includes('MainActivity.scheduleReminder(context, id, parts[0], reminder)'), 'boot receiver re-schedules future summons reminders');
assert.ok(manifest.includes('android.permission.RECEIVE_BOOT_COMPLETED'), 'boot receiver has the required permission');
assert.ok(manifest.includes('android.permission.POST_NOTIFICATIONS'), 'manifest declares notification permission');

console.log('PASS: app notification permission, global switch, summons channel, retry-safe absence notifications and reboot scheduling are covered.');
