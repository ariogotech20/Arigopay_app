import React from "react";
import { View, Text, Pressable, Image, StyleSheet, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";

/**
 * Lets the user take or choose a photo of their NIN slip / NIN card.
 * photo = { uri, name, type } | null, onChange(photo)
 */
export default function NinPhotoPicker({ photo, onChange, required = true, note }) {
  const pick = async (fromCamera) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return Alert.alert("Permission needed", fromCamera ? "Allow camera access to take a photo of your NIN slip." : "Allow photo access to choose your NIN slip photo.");
    }
    const opts = { mediaTypes: ["images"], quality: 0.8, allowsEditing: false };
    const r = fromCamera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (r.canceled || !r.assets || !r.assets[0]) return;
    const a = r.assets[0];
    if (a.width && a.height && (Math.min(a.width, a.height) < 300 || Math.max(a.width, a.height) < 500)) {
      return Alert.alert("Photo too small", "Please take a clear, full photo of the NIN slip.");
    }
    const type = a.mimeType || "image/jpeg";
    const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
    onChange({ uri: a.uri, type, name: `nin.${ext}` });
  };

  const choose = () => Alert.alert("NIN photo", "Take a new photo or choose one?", [
    { text: "Cancel", style: "cancel" },
    { text: "Choose photo", onPress: () => pick(false) },
    { text: "Take photo", onPress: () => pick(true) },
  ]);

  return (
    <View>
      <Text style={st.label}>Photo of your NIN slip or NIN card{required ? " *" : ""}</Text>
      <Pressable onPress={choose} style={st.box}>
        {photo ? (
          <Image source={{ uri: photo.uri }} style={st.img} resizeMode="cover" />
        ) : (
          <View style={{ alignItems: "center", gap: 6 }}>
            <Ionicons name="camera-outline" size={28} color={C.e1} />
            <Text style={st.t}>Tap to add photo</Text>
          </View>
        )}
      </Pressable>
      <Text style={st.note}>{note || "NIN is the only accepted ID. Make sure all four corners and the text are clear."}</Text>
    </View>
  );
}

/** Append the photo to a FormData under the given field name. */
export function appendPhoto(fd, field, photo) {
  if (photo) fd.append(field, { uri: photo.uri, name: photo.name, type: photo.type });
}

const st = StyleSheet.create({
  label: { color: C.muted, fontSize: 12.5, marginTop: 16, marginBottom: 8 },
  box: { height: 160, borderRadius: 14, borderWidth: 1, borderStyle: "dashed", borderColor: C.e1, backgroundColor: "rgba(22,103,224,0.06)", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  img: { width: "100%", height: "100%" },
  t: { color: C.e1, fontWeight: "700" },
  note: { color: C.muted, fontSize: 11.5, marginTop: 8, lineHeight: 17 },
});
