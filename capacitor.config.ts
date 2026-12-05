import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl =
  process.env.CAPACITOR_SERVER_URL?.trim() || "https://nota-ku-cyan.vercel.app";

const config: CapacitorConfig = {
  appId: "com.notaku.app",
  appName: "NotaKu",
  webDir: "capacitor-fallback",
  server: {
    url: serverUrl,
    androidScheme: "https",
    cleartext: false,
    errorPath: "index.html",
    allowNavigation: ["nota-ku-cyan.vercel.app", "*.vercel.app"],
  },
  android: {
    backgroundColor: "#F8FAFC",
    allowMixedContent: false,
  },
};

export default config;

