// Bridge for the optional tools (trailer mockups, key art) when they run inside the workspace.
// The page that hosts a tool hands over the storage adapter after sign-in.
// This file is public on purpose: it holds no configuration and no content.
const host = window.parent;
if (host && host !== window && typeof host.__toolStoreFor === 'function') host.__toolStoreFor(window);
