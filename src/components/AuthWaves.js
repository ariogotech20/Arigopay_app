import React from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

// Decorative layered green waves anchored to the bottom of the auth screens
// (Welcome / Login / Register), mirroring the prototype. Purely visual.
export default function AuthWaves({ height = 150 }) {
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height }}>
      <Svg width="100%" height={height} viewBox="0 0 390 150" preserveAspectRatio="none">
        <Path d="M0,78 C90,30 150,118 230,78 C300,44 350,88 390,64 L390,150 L0,150 Z" fill="#DCE8FD" />
        <Path d="M0,100 C80,62 160,124 250,96 C320,72 360,104 390,90 L390,150 L0,150 Z" fill="#0B50D8" />
        <Path d="M0,116 C90,94 170,132 260,112 C330,96 365,116 390,108 L390,150 L0,150 Z" fill="#17A6E6" opacity="0.92" />
      </Svg>
    </View>
  );
}
