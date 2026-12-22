package expo.modules.rumibanknotifications

import android.content.ComponentName
import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Rumi Pro "log from bank notifications": whether Rumi has notification
 * access, the system screen to grant it, the on/off switch for the listener
 * and the queue of captured notifications.
 */
class RumiBankNotificationsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("RumiBankNotifications")

    Function("hasAccess") {
      val ctx = appContext.reactContext ?: return@Function false
      NotificationManagerCompat.getEnabledListenerPackages(ctx).contains(ctx.packageName)
    }

    Function("openAccessSettings") {
      val ctx = appContext.reactContext ?: return@Function false
      val detail =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(
            Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME,
            ComponentName(ctx, RumiNotificationListener::class.java).flattenToString()
          )
        } else null
      val list = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
      for (intent in listOfNotNull(detail, list)) {
        try {
          intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          ctx.startActivity(intent)
          return@Function true
        } catch (_: Exception) {
          // Some phones lack the detail screen: fall back to the list.
        }
      }
      false
    }

    Function("setActive") { active: Boolean ->
      val ctx = appContext.reactContext ?: return@Function null
      BankNotificationStore.setActive(ctx, active)
      null
    }

    Function("takePending") {
      val ctx = appContext.reactContext ?: return@Function emptyList<Map<String, Any>>()
      BankNotificationStore.take(ctx)
    }
  }
}
