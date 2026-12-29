package expo.modules.netping

import android.content.Context
import android.net.ConnectivityManager
import android.net.wifi.WifiManager
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.net.ConnectException
import java.net.Inet4Address
import java.net.InetSocketAddress
import java.net.Socket
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class NetPingModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NetPing")

    AsyncFunction("ping") Coroutine { host: String, ttl: Int ->
      withContext(Dispatchers.IO) {
        require(Regex("^[A-Za-z0-9][A-Za-z0-9.-]*$").matches(host)) { "Invalid host" }
        val process = ProcessBuilder(
          "/system/bin/ping", "-n", "-c", "1", "-W", "2", "-t", ttl.toString(), host
        ).redirectErrorStream(true).start()
        val output = process.inputStream.bufferedReader().readText()
        process.waitFor()
        output
      }
    }

    AsyncFunction("tcp") Coroutine { host: String, port: Int ->
      withContext(Dispatchers.IO) {
        try {
          Socket().use { it.connect(InetSocketAddress(host, port), 1500) }
          "open"
        } catch (e: ConnectException) {
          if (e.message?.contains("ECONNREFUSED") == true) "closed" else "none"
        } catch (e: Exception) {
          "none"
        }
      }
    }

    AsyncFunction("wifi") {
      val context = requireNotNull(appContext.reactContext) { "No context" }.applicationContext
      val connectivity = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
      val wifi = context.getSystemService(Context.WIFI_SERVICE) as WifiManager
      val link = connectivity.getLinkProperties(connectivity.activeNetwork)
      @Suppress("DEPRECATION")
      val info = wifi.connectionInfo

      mapOf<String, Any?>(
        "ssid" to info.ssid?.removeSurrounding("\"")?.takeIf { it != "<unknown ssid>" },
        "bssid" to info.bssid?.takeIf { it != "02:00:00:00:00:00" },
        "signal" to info.rssi,
        "speed" to info.linkSpeed,
        "frequency" to info.frequency,
        "gateway" to link?.routes?.firstOrNull { it.isDefaultRoute && it.gateway is Inet4Address }?.gateway?.hostAddress,
        "prefix" to link?.linkAddresses?.firstOrNull { it.address is Inet4Address }?.prefixLength,
        "dns" to (link?.dnsServers?.mapNotNull { it.hostAddress } ?: emptyList<String>())
      )
    }
  }
}