// Merges app.json with the Google Maps key, which must not be committed.
// Android's map needs it (Maps SDK for Android); iOS uses Apple Maps and needs nothing.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    config: { googleMaps: { apiKey: process.env.GOOGLE_MAPS_API_KEY } },
  },
});
