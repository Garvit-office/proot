import { router } from "expo-router";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Button, c, Card, Chip, fonts, Loading, Notice, PageHead, r, Screen, Segmented, ui } from "@/components/ui";
import { errorText } from "@/lib/hooks";
import { pickPhoto } from "@/lib/photo";
import { api, useSession } from "@/lib/session";

const LOOKS = ["Original", "Warm", "Sage"] as const;
type Look = (typeof LOOKS)[number];
const overlayColors: Record<Look, string> = {
  Original: "transparent",
  Warm: "rgba(228, 149, 83, 0.16)",
  Sage: "rgba(93, 134, 105, 0.16)",
};

export default function CameraScreen() {
  const { pet } = useSession();
  const [photo, setPhoto] = useState<string | null>(null);
  const [look, setLook] = useState<Look>("Original");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [gallerySaved, setGallerySaved] = useState(false);

  async function capture(source: "camera" | "library") {
    setError("");
    setSaved(false);
    try {
      const image = await pickPhoto(source, { maxSize: 1280, compress: 0.82 });
      if (image) setPhoto(image);
      setGallerySaved(false);
    } catch (reason) {
      setError(errorText(reason, "Couldn’t open that photo."));
    }
  }

  async function saveToPetGallery() {
    if (!pet || !photo) return;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const blob = await (await fetch(photo)).blob();
      if (blob.size > 10 * 1024 * 1024) {
        throw new Error("Photo is larger than 10 MB. Choose a smaller image.");
      }
      const presigned = await api.presignUpload({
        purpose: "pet_gallery",
        contentType: "image/jpeg",
        petId: pet.id,
      });
      const uploaded = await fetch(presigned.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "image/jpeg" },
        body: blob,
      });
      if (!uploaded.ok) throw new Error("Couldn’t upload the pet photo.");
      await api.createPetPhoto(pet.id, {
        storageKey: presigned.key,
        url: presigned.readUrl,
        caption: "",
        visibility: "PRIVATE",
      });
      setGallerySaved(true);
    } catch (reason) {
      setError(errorText(reason, "Couldn’t save the photo to the gallery."));
    } finally {
      setBusy(false);
    }
  }

  async function analyzeMealPhoto() {
    if (!pet || !photo) return;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const result = await api.analyzeMeal({ petId: pet.id, photo });
      await api.saveMeal({
        petId: pet.id,
        label: result.analysis.label,
        kcal: result.analysis.kcal,
        proteinG: result.analysis.proteinG,
        fatG: result.analysis.fatG,
        notes: result.analysis.notes,
        verdict: result.analysis.verdict,
        source: result.source,
        imageId: result.imageId,
      });
      setSaved(true);
    } catch (reason) {
      setError(errorText(reason, "Couldn’t analyze and save the meal."));
    } finally {
      setBusy(false);
    }
  }

  if (!pet) return <Loading />;

  return (
    <Screen contentStyle={styles.content}>
      <PageHead
        eyebrow="PET CAMERA"
        title="Keep a little moment."
        lede={`Capture a photo of ${pet.name}, try a gentle look, and optionally use it as their profile picture.`}
      />

      <Card style={styles.cameraCard}>
        <View style={styles.preview}>
          {photo ? (
            <>
              <Image source={{ uri: photo }} style={styles.image} resizeMode="cover" />
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: overlayColors[look] }]} />
              <View style={styles.previewLabel}>
                <Chip tone="good">{look} look</Chip>
              </View>
            </>
          ) : (
            <View style={styles.emptyPreview}>
              <Text style={styles.cameraGlyph}>◎</Text>
              <Text style={styles.emptyTitle}>Your next favourite photo</Text>
              <Text style={[ui.meta, { textAlign: "center" }]}>Use the camera or choose a photo to begin.</Text>
            </View>
          )}
        </View>
        <View style={styles.controls}>
          <Pressable
            onPress={() => capture("library")}
            style={styles.galleryButton}
            accessibilityRole="button"
            accessibilityLabel="Choose a photo from library"
          >
            <Text style={styles.galleryGlyph}>▧</Text>
          </Pressable>
          <Pressable
            onPress={() => capture("camera")}
            style={styles.captureButton}
            accessibilityRole="button"
            accessibilityLabel="Take a pet photo"
          >
            <View style={styles.captureInner} />
          </Pressable>
          <Pressable
            onPress={() => { setPhoto(null); setSaved(false); }}
            disabled={!photo}
            style={[styles.galleryButton, !photo && { opacity: 0.4 }]}
            accessibilityRole="button"
            accessibilityLabel="Clear photo preview"
          >
            <Text style={styles.galleryGlyph}>×</Text>
          </Pressable>
        </View>
        <Text style={styles.captureHint}>TAKE A PHOTO · CHOOSE FROM LIBRARY · CLEAR PREVIEW</Text>
      </Card>

      <Text style={styles.lookLabel}>A little finishing touch</Text>
      <Segmented options={LOOKS} value={look} onChange={setLook} />
      <Notice tone="info">Looks are a preview overlay. The original photo is saved as the profile image.</Notice>
      {error ? <Notice>{error}</Notice> : null}
      {saved ? <Notice tone="good">Meal analyzed and saved for {pet.name}.</Notice> : null}
      {gallerySaved ? <Notice tone="good">{pet.name}’s photo was saved to the pet gallery.</Notice> : null}

      <View style={ui.row}>
        <Button
          label={busy ? "Analyzing…" : "Analyze Meal"}
          onPress={analyzeMealPhoto}
          disabled={!photo || busy}
        />
        <Button
          variant="secondary"
          label={busy ? "Saving…" : "Save to Pet Gallery"}
          onPress={saveToPetGallery}
          disabled={!photo || busy}
        />
        <Button variant="secondary" label="Nutrition" onPress={() => router.push("/bowl")} />
      </View>
      <View style={styles.note}>
        <Text style={styles.noteTitle}>Stories & AR filters</Text>
        <Text style={ui.meta}>This project doesn’t yet have a story-sharing service or live AR lenses. Your photo stays in this screen until you choose to update the pet profile.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 112 },
  cameraCard: { padding: 10, borderRadius: r.lg },
  preview: { height: 390, overflow: "hidden", alignItems: "center", justifyContent: "center", borderRadius: r.md, backgroundColor: "#E8EFE4" },
  image: { width: "100%", height: "100%" },
  emptyPreview: { alignItems: "center", gap: 10, paddingHorizontal: 28 },
  cameraGlyph: { fontSize: 54, color: c.good },
  emptyTitle: { fontFamily: fonts.heading, fontSize: 18, color: c.ink, textAlign: "center" },
  previewLabel: { position: "absolute", left: 12, top: 12 },
  controls: { flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingVertical: 16 },
  galleryButton: { width: 46, height: 46, alignItems: "center", justifyContent: "center", borderRadius: 23, backgroundColor: c.surface2 },
  galleryGlyph: { fontSize: 25, color: c.ink },
  captureButton: { width: 66, height: 66, alignItems: "center", justifyContent: "center", borderRadius: 33, backgroundColor: c.brandSoft, borderWidth: 3, borderColor: c.brand },
  captureInner: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.brand },
  captureHint: { paddingBottom: 4, fontFamily: fonts.sansSemi, fontSize: 9, letterSpacing: 1, color: c.muted, textAlign: "center" },
  lookLabel: { marginTop: 24, marginBottom: 10, fontFamily: fonts.sansSemi, fontSize: 14, color: c.ink },
  note: { gap: 5, marginTop: 22, padding: 14, borderRadius: r.md, backgroundColor: c.surface2 },
  noteTitle: { fontFamily: fonts.sansSemi, fontSize: 13, color: c.ink },
});
