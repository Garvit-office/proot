import { CARE_CATEGORIES, toPaise, type CareCategory, type CareServiceInput } from "@proot/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Switch, Text, View } from "react-native";
import { Button, c, ErrorState, Field, Loading, Notice, Photo, Pills, r, SmallButton, ui } from "@/components/ui";
import { errorText } from "@/lib/hooks";
import { pickPhoto } from "@/lib/photo";
import { api, useSession } from "@/lib/session";

type Form = { title: string; category: CareCategory; description: string; price: string; duration: string; radius: string; city: string; image: string | null; isActive: boolean };

export default function ServiceEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { user } = useSession();
  const [form, setForm] = useState<Form>({ title: "", category: "Walk", description: "", price: "", duration: "60", radius: "5", city: user?.city ?? "", image: null, isActive: true });
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.getService(id)
      .then((s) => setForm({ title: s.title, category: s.category, description: s.description, price: String(s.pricePaise / 100), duration: String(s.durationMin), radius: String(s.serviceRadiusKm), city: s.city, image: s.imageUrl, isActive: s.isActive }))
      .catch((err) => setLoadError(errorText(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function choose(source: "camera" | "library") {
    try {
      const photo = await pickPhoto(source);
      if (photo) set("image", photo);
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function save() {
    const pricePaise = toPaise(form.price);
    const durationMin = Number(form.duration);
    const serviceRadiusKm = Number(form.radius);
    if (!form.title.trim() || !form.description.trim()) return setError("Add a title and description.");
    if (!Number.isFinite(pricePaise) || pricePaise <= 0) return setError("Enter a price in rupees.");
    if (!Number.isInteger(durationMin) || durationMin < 15) return setError("Duration is at least 15 minutes.");
    const body: CareServiceInput = {
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      pricePaise,
      durationMin,
      image: form.image,
      city: form.city.trim() || undefined,
      serviceRadiusKm: Number.isFinite(serviceRadiusKm) && serviceRadiusKm > 0 ? serviceRadiusKm : undefined,
      isActive: form.isActive,
      ...(id ? {} : { lat: user?.lat ?? null, lng: user?.lng ?? null }),
    };
    setBusy(true);
    setError("");
    try {
      const saved = id ? await api.updateService(id, body) : await api.createService(body);
      router.replace({ pathname: "/service/[id]", params: { id: saved.id } });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading />;
  if (loadError) return <ErrorState message={loadError} />;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "transparent" }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: id ? "Edit service" : "New service" }} />
      <ScrollView style={ui.page} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
        <Photo uri={form.image} style={{ width: "100%", height: 180, borderRadius: r.md, marginBottom: 10 }} label="No photo" />
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
          <SmallButton label="Camera" onPress={() => choose("camera")} />
          <SmallButton label="Library" onPress={() => choose("library")} />
          {form.image ? <SmallButton label="Remove" tone="bad" onPress={() => set("image", null)} /> : null}
        </View>
        <Field label="Title" value={form.title} onChangeText={(v) => set("title", v)} maxLength={120} placeholder="Morning neighbourhood walk" />
        <Text style={ui.label}>Category</Text>
        <Pills options={CARE_CATEGORIES} value={form.category} onChange={(v) => set("category", v)} style={{ marginTop: 6 }} />
        <Field label="Description" value={form.description} onChangeText={(v) => set("description", v)} multiline maxLength={2000} />
        <View style={ui.row}>
          <View style={{ flex: 1 }}><Field label="Price (₹)" value={form.price} onChangeText={(v) => set("price", v.replace(/[^\d.]/g, ""))} keyboardType="decimal-pad" /></View>
          <View style={{ flex: 1 }}><Field label="Minutes" value={form.duration} onChangeText={(v) => set("duration", v.replace(/\D/g, ""))} keyboardType="number-pad" maxLength={3} /></View>
        </View>
        <View style={ui.row}>
          <View style={{ flex: 1 }}><Field label="City" value={form.city} onChangeText={(v) => set("city", v)} maxLength={80} /></View>
          <View style={{ flex: 1 }}><Field label="Radius (km)" value={form.radius} onChangeText={(v) => set("radius", v.replace(/[^\d.]/g, ""))} keyboardType="decimal-pad" maxLength={4} /></View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <Text style={[ui.label, { flex: 1 }]}>Taking bookings</Text>
          <Switch value={form.isActive} onValueChange={(v) => set("isActive", v)} trackColor={{ true: c.brand, false: c.lineStrong }} />
        </View>
        {error ? <Notice>{error}</Notice> : null}
        <View style={ui.row}>
          <Button variant="secondary" label="Cancel" onPress={() => router.back()} />
          <Button label={busy ? "Saving…" : "Save"} onPress={save} disabled={busy} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
