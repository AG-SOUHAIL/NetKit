module.exports = ({ config }) => {
  if (process.env.APP_VARIANT !== "development") return config;

  return {
    ...config,
    name: "NetKit Dev",
    android: { ...config.android, package: "com.souhail.netkit.dev" },
  };
};