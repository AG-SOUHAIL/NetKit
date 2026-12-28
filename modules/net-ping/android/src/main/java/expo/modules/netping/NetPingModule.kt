package expo.modules.netping

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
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
  }
}