import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated, Easing } from "react-native";
import { C } from "../theme";
import CrystalLogo from "../components/CrystalLogo";
import AuthWaves from "../components/AuthWaves";

// Branded loading screen — light, with the logo gently floating, three loading
// dots, and the blue wave footer. Matches the prototype's Splash / Welcome.
export default function SplashScreen() {
  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(14)).current;
  const float = useRef(new Animated.Value(0)).current;
  const d1 = useRef(new Animated.Value(0.3)).current;
  const d2 = useRef(new Animated.Value(0.3)).current;
  const d3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
    const dot = (v, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.3, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.delay(360 - delay),
        ])
      );
    Animated.parallel([dot(d1, 0), dot(d2, 180), dot(d3, 360)]).start();
  }, []);

  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [7, -7] });
  const rotateY = float.interpolate({ inputRange: [0, 1], outputRange: ["-12deg", "12deg"] });
  const scale = float.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.05, 1] });

  return (
    <View style={styles.base}>
      <AuthWaves height={200} />
      <View style={styles.wrap}>
        <Animated.View style={{ opacity: fade, transform: [{ perspective: 700 }, { translateY: rise }, { translateY }, { rotateY }, { scale }] }}>
          <CrystalLogo size={104} />
        </Animated.View>

        <Animated.View style={{ opacity: fade, transform: [{ translateY: rise }], alignItems: "center" }}>
          <Text style={styles.brand}>ArigoPay</Text>
          <Text style={styles.tagline}>Simple. Secure. For You.</Text>
          <Text style={styles.sub}>Payments · Savings · More</Text>
        </Animated.View>

        <View style={styles.dots}>
          <Animated.View style={[styles.dot, { opacity: d1 }]} />
          <Animated.View style={[styles.dot, { opacity: d2 }]} />
          <Animated.View style={[styles.dot, { opacity: d3 }]} />
        </View>
      </View>

      <Text style={styles.foot}>Your everyday{"\n"}finance companion{"\n"}in Nigeria</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flex: 1, backgroundColor: C.ink },
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 22 },
  brand: { color: C.text, fontSize: 32, fontWeight: "800", marginTop: 22, letterSpacing: -0.5 },
  tagline: { color: C.text, fontSize: 15, fontWeight: "600", marginTop: 10 },
  sub: { color: C.muted, fontSize: 12.5, marginTop: 6, letterSpacing: 0.3 },
  dots: { flexDirection: "row", gap: 9, marginTop: 10 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.e1 },
  foot: { position: "absolute", left: 26, bottom: 40, color: "#fff", fontSize: 13.5, fontWeight: "600", lineHeight: 19 },
});
