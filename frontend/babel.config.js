module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      '@babel/plugin-transform-flow-strip-types',
      ['@babel/plugin-proposal-private-methods', { loose: true }],
      [
        'module-resolver',
        {
          root: ['.'],
          alias: {
            '@': '.',
            '@components': './src/components',
            '@utils': './src/utils',
            '@hooks': './hooks',
            '@types': './src/types',
            '@assets': './assets',
            '@constants': './constants',
            '@services': './services'
          }
        }
      ]
    ]
  };
}; 