import React from 'react';
import FlowFieldBackground from './FlowFieldBackground';

/**
 * UIBackgroundBoxes (Now powered by KokonutUI Wind FlowField)
 * Seamlessly provides the interactive wind streamline background across the app,
 * dynamically adapting to the user's active theme.
 */
export default function UIBackgroundBoxes(props) {
  return <FlowFieldBackground {...props} />;
}

export { UIBackgroundBoxes, FlowFieldBackground };
