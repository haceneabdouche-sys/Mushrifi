package dz.mushrifi.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class ReminderBootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action)
            && !Intent.ACTION_TIME_CHANGED.equals(action)
            && !Intent.ACTION_TIMEZONE_CHANGED.equals(action)
            && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
            && !AlarmPermissionAction.ACTION.equals(action)) return;

        // Restore parent summons, agenda, and educational follow-up reminders.
        // Missed summons are retried only while the appointment is still upcoming
        // and only when Android allows the notification channel to post.
        MainActivity.rescheduleStoredReminders(context);
        AgendaReminderScheduler.rescheduleAll(context);
        StudentFollowupReminderScheduler.rescheduleAll(context);
    }

    private static final class AlarmPermissionAction {
        static final String ACTION = "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED";
    }
}
