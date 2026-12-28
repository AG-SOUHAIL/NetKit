package expo.modules.netping

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.net.ConnectException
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
  }
}