const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');

const ALIASES = ['.MainActivityDefault', '.MainActivityDisguise'];
const DENSITIES = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];

function withAndroidDisguiseIcon(config) {
  config = withDangerousMod(config, [
    'android',
    async (mod) => {
      const projectRoot = mod.modRequest?.projectRoot ?? mod.projectRoot ?? process.cwd();
      const source = path.join(projectRoot, 'assets', 'disguise-icon.png');
      if (!fs.existsSync(source)) return mod;
      for (const density of DENSITIES) {
        const dir = path.join(
          projectRoot,
          'android',
          'app',
          'src',
          'main',
          'res',
          `mipmap-${density}`,
        );
        fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(source, path.join(dir, 'ic_launcher_disguise.png'));
      }
      return mod;
    },
  ]);

  return withAndroidManifest(config, (mod) => {
    const application = mod.modResults.manifest.application?.[0];
    if (!application) return mod;

    const main = (application.activity ?? []).find(
      (activity) => activity.$?.['android:name'] === '.MainActivity',
    );
    if (main && Array.isArray(main['intent-filter'])) {
      main['intent-filter'] = main['intent-filter'].filter((filter) => {
        const categories = (filter.category ?? []).map((c) => c.$?.['android:name']);
        return !categories.includes('android.intent.category.LAUNCHER');
      });
    }

    const alias = (name, enabled, icon) => ({
      $: {
        'android:name': name,
        'android:enabled': enabled,
        'android:exported': 'true',
        'android:icon': icon,
        'android:targetActivity': '.MainActivity',
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
          category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
        },
      ],
    });

    application['activity-alias'] = [
      ...(application['activity-alias'] ?? []).filter(
        (item) => !ALIASES.includes(item.$?.['android:name']),
      ),
      alias('.MainActivityDefault', 'true', '@mipmap/ic_launcher'),
      alias('.MainActivityDisguise', 'false', '@mipmap/ic_launcher_disguise'),
    ];

    return mod;
  });
}

module.exports = withAndroidDisguiseIcon;
