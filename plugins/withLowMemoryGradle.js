const { withGradleProperties } = require('expo/config-plugins');

/** Keep native CMake compilation within the memory of the free EAS worker. */
module.exports = function withLowMemoryGradle(config) {
  return withGradleProperties(config, (config) => {
    const properties = [
      ['org.gradle.jvmargs', '-Xmx2048m -XX:MaxMetaspaceSize=512m -XX:+UseG1GC'],
      ['org.gradle.workers.max', '1'],
      ['org.gradle.parallel', 'false'],
      ['org.gradle.daemon', 'false'],
    ];

    for (const [key, value] of properties) {
      const existing = config.modResults.find(
        (item) => item.type === 'property' && item.key === key,
      );
      if (existing) {
        existing.value = value;
      } else {
        config.modResults.push({ type: 'property', key, value });
      }
    }

    return config;
  });
};
