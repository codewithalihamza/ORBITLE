const admobConfig = {
  enabled: true,
  appIds: {
    android: 'ca-app-pub-6229105036348405~5866755831',
    ios: 'ca-app-pub-3940256099942544~1458002511',
  },
  testUnitIds: {
    android: {
      appOpen: 'ca-app-pub-3940256099942544/9257395921',
      banner: 'ca-app-pub-3940256099942544/6300978111',
      interstitial: 'ca-app-pub-3940256099942544/1033173712',
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
    },
    ios: {
      appOpen: 'ca-app-pub-3940256099942544/5575463023',
      banner: 'ca-app-pub-3940256099942544/2934735716',
      interstitial: 'ca-app-pub-3940256099942544/4411468910',
      rewarded: 'ca-app-pub-3940256099942544/1712485313',
    },
  },
  androidUnitIds: {
    appOpen: 'ca-app-pub-6229105036348405/8525632202',
    banner: 'ca-app-pub-6229105036348405/3556889905',
    interstitial: 'ca-app-pub-6229105036348405/1375926612',
    rewarded: 'ca-app-pub-6229105036348405/8302270927',
  },
  reward: { amount: 1000, item: 'Reward' },
  extraMoves: 5,
} as const;

export default admobConfig;
