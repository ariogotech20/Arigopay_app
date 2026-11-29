import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet, Animated, Easing } from "react-native";
import Svg, { Line, Circle } from "react-native-svg";
import { C } from "../theme";

// Animated "network / constellation" background: white nodes drifting like a
// slow web/globe, joined by lines with a dot at each joint, gently fading in/out.
const N = 15;
const DIST_FACTOR = 0.36;
const SPEED = 0.32;

export default function NetworkBackdrop({ children }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const nodes = useRef([]);
  const [, setTick] = useState(0);
  const fade = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(fade, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(fade, { toValue: 0.5, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    if (!size.w || !size.h) return;
    if (nodes.current.length === 0) {
      nodes.current = Array.from({ length: N }).map(() => ({
        x: Math.random() * size.w, y: Math.random() * size.h,
        vx: (Math.random() - 0.5) * SPEED, vy: (Math.random() - 0.5) * SPEED,
      }));
    }
    let raf, last = 0;
    const step = (t) => {
      if (t - last > 33) { // ~30fps
        last = t;
        for (const n of nodes.current) {
          n.x += n.vx; n.y += n.vy;
          if (n.x <= 0 || n.x >= size.w) n.vx *= -1;
          if (n.y <= 0 || n.y >= size.h) n.vy *= -1;
          n.x = Math.max(0, Math.min(size.w, n.x));
          n.y = Math.max(0, Math.min(size.h, n.y));
        }
        setTick((v) => (v + 1) % 100000);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [size.w, size.h]);

  const maxDist = Math.max(size.w, size.h) * DIST_FACTOR;
  const ns = nodes.current;
  const lines = [];
  for (let i = 0; i < ns.length; i++) {
    for (let j = i + 1; j < ns.length; j++) {
      const dx = ns[i].x - ns[j].x, dy = ns[i].y - ns[j].y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < maxDist) lines.push({ i, j, o: (1 - d / maxDist) * 0.22 });
    }
  }

  return (
    <View style={styles.base}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: fade }]}
        onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (width && height && (width !== size.w || height !== size.h)) setSize({ w: width, h: height }); }}>
        {size.w > 0 && (
          <Svg width={size.w} height={size.h}>
            {lines.map((l, k) => (
              <Line key={"l" + k} x1={ns[l.i].x} y1={ns[l.i].y} x2={ns[l.j].x} y2={ns[l.j].y}
                stroke="#FFFFFF" strokeOpacity={l.o} strokeWidth={0.6} />
            ))}
            {ns.map((n, k) => (
              <Circle key={"c" + k} cx={n.x} cy={n.y} r={1.9} fill="#FFFFFF" fillOpacity={0.6} />
            ))}
          </Svg>
        )}
      </Animated.View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flex: 1, backgroundColor: C.ink },
});
