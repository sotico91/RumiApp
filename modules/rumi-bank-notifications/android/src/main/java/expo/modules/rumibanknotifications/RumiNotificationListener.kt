package expo.modules.rumibanknotifications

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * Android hands Rumi every notification once the person grants notification
 * access. Only the ones that look like a payment or a deposit are kept, on the
 * phone, until Rumi opens and proposes them as movements.
 */
class RumiNotificationListener : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    if (sbn == null) return
    try {
      BankNotificationStore.consider(applicationContext, sbn)
    } catch (_: Throwable) {
      // A notification Rumi can't read is skipped; it must never crash the listener.
    }
  }
}
