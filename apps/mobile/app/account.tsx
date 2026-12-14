import { ROLE_LABELS, type PetVerificationStatus } from "@proot/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { PetAvatar } from "@/components/ProfileDrawer";
import { Button, c, Card, Chip, Field, NavRow, Notice, Photo, Screen, SectionLabel, Segmented, SmallButton, ui } from "@/components/ui";
import { confirm } from "@/lib/confirm";
import { errorText } from "@/lib/hooks";
import { pickPetPhoto } from "@/lib/photo";
import { api, useSession } from "@/lib/session";

type Msg = { tone: "good" | "bad"; text: string } | null;
const verificationTone: Record<PetVerificationStatus, "neutral" | "brand" | "good" | "bad" | "warn"> = {
  UNVERIFIED: "neutral",
  PENDING: "warn",
  VERIFIED: "good",
  REJECTED: "bad",
};

export default function AccountScreen() {
  const { user, setUser, refreshUser, pets, reloadPets, removePet, signOut, replaceToken, shareLocation } = useSession();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [city, setCity] = useState(user?.city ?? "");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Record<string, Msg>>({});
  const [activeTab, setActiveTab] = useState<"Profile" | "Dogs" | "Settings">("Profile");

  async function run(key: string, action: () => Promise<string | void>) {
    setBusy(key);
    setMsg((m) => ({ ...m, [key]: null }));
    try {
      const text = await action();
      if (text) setMsg((m) => ({ ...m, [key]: { tone: "good", text } }));
    } catch (err) {
      setMsg((m) => ({ ...m, [key]: { tone: "bad", text: errorText(err) } }));
    } finally {
      setBusy(null);
    }
  }

  const saveProfile = () =>
    run("profile", async () => {
      if (!name.trim()) throw new Error("Your name can’t be empty.");
      setUser(await api.updateProfile({ name: name.trim(), phone: phone.trim(), city: city.trim() }));
      return "Profile saved.";
    });

  const changeAvatar = (source: "camera" | "library" | null) =>
    run("avatar", async () => {
      const photo = source ? await pickPetPhoto(source) : null;
      if (source && !photo) return;
      setUser(await api.updateAvatar(photo));
      return source ? "Photo updated." : "Photo removed.";
    });

  const updateLocation = () =>
    run("location", async () => {
      const me = await shareLocation();
      if (me.city) setCity(me.city);
      return `Location updated${me.city ? ` · ${me.city}` : ""}.`;
    });

  const changePassword = () =>
    run("password", async () => {
      if (next.length < 8) throw new Error("Use at least 8 characters for the new password.");
      const { token } = await api.changePassword({ currentPassword: current, newPassword: next });
      await replaceToken(token);
      setCurrent("");
      setNext("");
      await refreshUser();
      return "Password changed. Other devices have been signed out.";
    });

  async function signOutEverywhere() {
    if (!(await confirm("Sign out everywhere?", "Every device, including this one, will need to sign in again.", "Sign out"))) return;
    run("session", async () => {
      await api.logoutEverywhere();
      await signOut();
    });
  }

  async function deletePet(id: string, petName: string) {
    if (!(await confirm(`Remove ${petName}?`, "Their meals, activity, and friends are deleted too. This can’t be undone.", "Remove"))) return;
    run("pets", async () => {
      await removePet(id);
    });
  }

  async function deleteAccount() {
    if (!(await confirm("Delete your account?", "This permanently removes your profile, dogs, orders, bookings and friends. This cannot be undone.", "Continue"))) return;
    if (!(await confirm("Confirm permanent deletion", 'This is your final confirmation. Choose "Delete Account" to permanently delete everything.', "Delete Account"))) return;
    await run("delete", async () => {
      await api.deleteMe({ confirmation: "DELETE" });
      await signOut();
      router.replace("/onboarding");
      return "Account deleted.";
    });
  }

  async function submitVerification(petId: string) {
    await run(`verify:${petId}`, async () => {
      const photo = await pickPetPhoto("camera");
      if (!photo) return;
      const blob = await (await fetch(photo)).blob();
      if (blob.size > 10 * 1024 * 1024) {
        throw new Error("Photo is larger than 10 MB. Choose a smaller image.");
      }
      const presigned = await api.presignUpload({
        purpose: "pet_verification",
        contentType: "image/jpeg",
        petId,
      });
      const uploaded = await fetch(presigned.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "image/jpeg" },
        body: blob,
      });
      if (!uploaded.ok) throw new Error("Couldn’t upload the verification photo.");
      await api.submitPetVerification(petId, { verificationMediaKey: presigned.key });
      await refreshUser();
      await reloadPets();
      return "Verification submitted. It is pending review.";
    });
  }

  if (!user) return null;

  return (
    <Screen onRefresh={refreshUser}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 8 }}>
        <Photo uri={user.avatarUrl} style={{ width: 72, height: 72, borderRadius: 36 }} label={user.name[0]?.toUpperCase()} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={ui.title}>{user.name}</Text>
          <Text style={ui.meta}>{user.email}</Text>
          <Chip tone="brand">{ROLE_LABELS[user.role]}</Chip>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
        <SmallButton label="Camera" onPress={() => changeAvatar("camera")} disabled={busy === "avatar"} />
        <SmallButton label="Library" onPress={() => changeAvatar("library")} disabled={busy === "avatar"} />
        {user.avatarUrl ? <SmallButton label="Remove" tone="bad" onPress={() => changeAvatar(null)} disabled={busy === "avatar"} /> : null}
      </View>
      {msg.avatar ? <Notice tone={msg.avatar.tone}>{msg.avatar.text}</Notice> : null}

      <Segmented
        options={["Profile", "Dogs", "Settings"] as const}
        value={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === "Profile" ? (
      <>
      <SectionLabel>Profile</SectionLabel>
      <Card style={{ padding: 16 }}>
        <Field label="Name" value={name} onChangeText={setName} maxLength={80} autoComplete="name" />
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={20} autoComplete="tel" />
        <Field label="City" value={city} onChangeText={setCity} maxLength={80} />
        {msg.profile ? <Notice tone={msg.profile.tone}>{msg.profile.text}</Notice> : null}
        <View style={ui.row}><Button label={busy === "profile" ? "Saving…" : "Save profile"} onPress={saveProfile} disabled={busy === "profile"} /></View>
      </Card>

      <SectionLabel>Location</SectionLabel>
      <Card style={{ padding: 16, gap: 10 }}>
        <Text style={ui.body}>
          {user.lat != null && user.lng != null
            ? `Using ${user.city || "your saved spot"} (${user.lat.toFixed(3)}, ${user.lng.toFixed(3)}) for nearby parks, care, and dogs.`
            : "Share your location to see what’s nearby."}
        </Text>
        {msg.location ? <Notice tone={msg.location.tone}>{msg.location.text}</Notice> : null}
        <View style={ui.row}><Button variant="secondary" label={busy === "location" ? "Locating…" : "Update from this device"} onPress={updateLocation} disabled={busy === "location"} /></View>
      </Card>
      </>
      ) : null}

      {activeTab === "Dogs" ? (
      <>
      <SectionLabel>Your dogs</SectionLabel>
      {pets.map((p) => (
        <View key={p.id} style={ui.listItem}>
          <PetAvatar pet={p} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={ui.rowTitle}>{p.name}</Text>
            <Text style={ui.meta}>{p.breed} · {p.age}</Text>
            <Chip tone={verificationTone[p.verificationStatus ?? "UNVERIFIED"]}>
              {p.verificationStatus ?? "UNVERIFIED"}
            </Chip>
          </View>
          <SmallButton label="Edit" onPress={() => router.push({ pathname: "/onboarding", params: { edit: p.id } })} />
          {p.verificationStatus !== "VERIFIED" ? (
            <SmallButton
              label={busy === `verify:${p.id}` ? "Uploading…" : "Verify"}
              disabled={busy === `verify:${p.id}`}
              onPress={() => submitVerification(p.id)}
            />
          ) : null}
          {pets.length > 1 ? <SmallButton label="Remove" tone="bad" onPress={() => deletePet(p.id, p.name)} /> : null}
        </View>
      ))}
      {msg.pets ? <Notice tone={msg.pets.tone}>{msg.pets.text}</Notice> : null}
      {Object.entries(msg).filter(([key]) => key.startsWith("verify:")).map(([key, value]) =>
        value ? <Notice key={key} tone={value.tone}>{value.text}</Notice> : null,
      )}
      <SmallButton label="+ Add another dog" onPress={() => router.push({ pathname: "/onboarding", params: { new: "1" } })} style={{ alignSelf: "flex-start" }} />
      </>
      ) : null}

      {activeTab === "Settings" ? (
      <>
      <SectionLabel>Shopping</SectionLabel>
      <NavRow title="Addresses" meta="Saved shipping addresses" onPress={() => router.push("/addresses")} />
      <NavRow title="Orders" onPress={() => router.push("/orders")} />
      <NavRow title="Your listings" onPress={() => router.push("/selling")} />

      <SectionLabel>Password</SectionLabel>
      <Card style={{ padding: 16 }}>
        <Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry textContentType="password" />
        <Field label="New password" value={next} onChangeText={setNext} secureTextEntry textContentType="newPassword" hint="At least 8 characters." />
        {msg.password ? <Notice tone={msg.password.tone}>{msg.password.text}</Notice> : null}
        <View style={ui.row}><Button label={busy === "password" ? "Changing…" : "Change password"} onPress={changePassword} disabled={busy === "password" || !current || !next} /></View>
      </Card>

      <SectionLabel>Session</SectionLabel>
      {msg.session ? <Notice tone={msg.session.tone}>{msg.session.text}</Notice> : null}
      <View style={[ui.row, { marginBottom: 10 }]}><Button variant="secondary" label="Sign out" onPress={signOut} /></View>
      <View style={ui.row}><Button variant="secondary" label="Sign out everywhere" onPress={signOutEverywhere} disabled={busy === "session"} /></View>

      <SectionLabel>Danger zone</SectionLabel>
      <Card style={{ padding: 16, gap: 10, borderColor: c.bad }}>
        <Text style={ui.title}>Delete account</Text>
        <Text style={ui.body}>Permanently delete your profile, dogs, pets photos, orders, bookings and social matches.</Text>
        {msg.delete ? <Notice tone={msg.delete.tone}>{msg.delete.text}</Notice> : null}
        <View style={ui.row}>
          <Button
            variant="secondary"
            label={busy === "delete" ? "Deleting…" : "Delete Account"}
            onPress={deleteAccount}
            disabled={busy === "delete"}
          />
        </View>
      </Card>
      </>
      ) : null}
    </Screen>
  );
}
