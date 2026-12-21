// Metro config for the app.
//
// Nothing custom is needed any more. This previously carried watchFolders for
// packages/schedule-core and packages/schedule-ui; the calendar is now ordinary
// app code, so Metro's defaults cover it.
//
// Deliberately NOT set: resolver.disableHierarchicalLookup. It is the usual
// advice for monorepos, but it stops Metro finding legitimately nested
// dependencies — @expo/metro-runtime sits under expo-router — and breaks the
// bundle with an unresolved-import error.

const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
