package com.cfmobile.app

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONArray

/** Contest reminders: the page hands us a list [{id, at, title, body}] and we (re)schedule inexact alarms for them. */
object Reminders {
    const val CHANNEL = "contests"

    private fun pending(ctx: Context, id: Int, title: String, body: String): PendingIntent {
        val i = Intent(ctx, ReminderReceiver::class.java).putExtra("title", title).putExtra("body", body).putExtra("id", id)
        return PendingIntent.getBroadcast(ctx, id, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun schedule(ctx: Context, json: String) {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val prefs = ctx.getSharedPreferences("reminders", Context.MODE_PRIVATE)
        for (old in prefs.getStringSet("ids", emptySet()) ?: emptySet()) am.cancel(pending(ctx, old.toInt(), "", ""))
        val ids = mutableSetOf<String>()
        val now = System.currentTimeMillis()
        try {
            val arr = JSONArray(json)
            for (k in 0 until arr.length()) {
                val o = arr.getJSONObject(k)
                val at = o.getLong("at")
                if (at <= now) continue
                val id = o.getInt("id")
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(ctx, id, o.getString("title"), o.getString("body")))
                ids.add(id.toString())
            }
        } catch (e: Exception) { /* malformed list: schedule nothing */ }
        prefs.edit().putStringSet("ids", ids).apply()
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(NotificationChannel(Reminders.CHANNEL, "Contest reminders", NotificationManager.IMPORTANCE_DEFAULT))
        }
        val open = PendingIntent.getActivity(ctx, 0, Intent(ctx, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = NotificationCompat.Builder(ctx, Reminders.CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_bell)
            .setContentTitle(intent.getStringExtra("title") ?: "Contest")
            .setContentText(intent.getStringExtra("body") ?: "")
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        nm.notify(intent.getIntExtra("id", 0), n)
    }
}
