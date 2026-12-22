package expo.modules.rumibanknotifications

import android.app.Notification
import android.content.Context
import android.service.notification.StatusBarNotification
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/**
 * Queue of payment-looking notifications, in the app's private preferences.
 * Nothing leaves the phone: Rumi reads the queue when it opens, parses each
 * text and empties it.
 */
object BankNotificationStore {
  private const val PREFS = "rumi_bank_notifications"
  private const val KEY_QUEUE = "queue"
  private const val KEY_ACTIVE = "active"
  private const val MAX_ITEMS = 100
  private const val MAX_AGE_MS = 14L * 24 * 60 * 60 * 1000
  private const val DUP_WINDOW_MS = 10L * 60 * 1000

  /** Chat and social apps: a friend's "te pago $20.000" is not a bank movement. */
  private val IGNORED = setOf(
    "com.whatsapp",
    "com.whatsapp.w4b",
    "org.telegram.messenger",
    "org.thunderdog.challegram",
    "com.facebook.orca",
    "com.facebook.katana",
    "com.instagram.android",
    "com.discord",
    "com.snapchat.android",
    "com.zhiliaoapp.musically",
    "com.twitter.android",
    "com.google.android.apps.dynamite",
    "com.microsoft.teams",
    "com.Slack",
  )

  /** A money amount: "$45.000", "$ 1.250.000,00", "COP 20000", "45.000 pesos". */
  private val MONEY = Regex(
    """(\$\s?\d)|(\b(cop|usd)\s?\$?\s?\d)|(\d[\d.,]*\s?(cop|pesos)\b)""",
    RegexOption.IGNORE_CASE
  )

  /** Words banks and wallets use for a movement. */
  private val MOVEMENT_WORDS = Regex(
    """compra|pago|pagaste|pagó|transfer|recibiste|recibió|te envi|enviaste|te lleg|retir|abono|abon|consigna|débito|debito|cargo|purchase|payment|paid|received|sent|withdraw|deposit|spent|charged""",
    RegexOption.IGNORE_CASE
  )

  private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun setActive(ctx: Context, active: Boolean) {
    val edit = prefs(ctx).edit().putBoolean(KEY_ACTIVE, active)
    if (!active) edit.putString(KEY_QUEUE, "[]")
    edit.apply()
  }

  fun isActive(ctx: Context): Boolean = prefs(ctx).getBoolean(KEY_ACTIVE, false)

  @Synchronized
  fun consider(ctx: Context, sbn: StatusBarNotification) {
    if (!isActive(ctx)) return
    val pkg = sbn.packageName ?: return
    if (pkg == ctx.packageName || pkg in IGNORED) return
    val n = sbn.notification ?: return
    if (n.flags and Notification.FLAG_GROUP_SUMMARY != 0) return
    val extras = n.extras ?: return
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
    val text = (extras.getCharSequence(Notification.EXTRA_BIG_TEXT)
      ?: extras.getCharSequence(Notification.EXTRA_TEXT))?.toString().orEmpty()
    val body = "$title\n$text"
    if (text.isBlank() || !MONEY.containsMatchIn(body) || !MOVEMENT_WORDS.containsMatchIn(body)) return

    val now = System.currentTimeMillis()
    val posted = if (sbn.postTime > 0) sbn.postTime else now
    val queue = read(ctx)
    val kept = JSONArray()
    for (i in 0 until queue.length()) {
      val item = queue.optJSONObject(i) ?: continue
      if (now - item.optLong("postedAt") > MAX_AGE_MS) continue
      // The same notification posted again (updated, re-shown): keep the first.
      if (item.optString("pkg") == pkg && item.optString("text") == text &&
        posted - item.optLong("postedAt") < DUP_WINDOW_MS) return
      kept.put(item)
    }
    kept.put(
      JSONObject()
        .put("id", UUID.randomUUID().toString())
        .put("pkg", pkg)
        .put("title", title)
        .put("text", text)
        .put("postedAt", posted)
    )
    val start = maxOf(0, kept.length() - MAX_ITEMS)
    val trimmed = JSONArray()
    for (i in start until kept.length()) trimmed.put(kept.get(i))
    prefs(ctx).edit().putString(KEY_QUEUE, trimmed.toString()).apply()
  }

  /** Everything waiting, oldest first; the queue is emptied. */
  @Synchronized
  fun take(ctx: Context): List<Map<String, Any>> {
    val queue = read(ctx)
    prefs(ctx).edit().putString(KEY_QUEUE, "[]").apply()
    val out = ArrayList<Map<String, Any>>()
    for (i in 0 until queue.length()) {
      val item = queue.optJSONObject(i) ?: continue
      out.add(
        mapOf(
          "id" to item.optString("id"),
          "pkg" to item.optString("pkg"),
          "title" to item.optString("title"),
          "text" to item.optString("text"),
          "postedAt" to item.optLong("postedAt").toDouble()
        )
      )
    }
    return out
  }

  private fun read(ctx: Context): JSONArray =
    try {
      JSONArray(prefs(ctx).getString(KEY_QUEUE, "[]"))
    } catch (_: Exception) {
      JSONArray()
    }
}
