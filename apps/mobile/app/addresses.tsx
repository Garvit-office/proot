import type { AddressInput, AddressRecord } from "@proot/shared";
import { useState } from "react";
import { Text, View } from "react-native";
import { addressLines, addressProblem, AddressForm, blankAddress } from "@/components/AddressForm";
import { Button, Card, Chip, Empty, ErrorState, Loading, Notice, Screen, SmallButton, ui } from "@/components/ui";
import { confirm } from "@/lib/confirm";
import { errorText, useResource } from "@/lib/hooks";
import { api, useSession } from "@/lib/session";

export default function AddressesScreen() {
  const { user } = useSession();
  const list = useResource<AddressRecord[]>(() => api.listAddresses(), []);
  const [editing, setEditing] = useState<AddressRecord | "new" | null>(null);
  const [form, setForm] = useState<AddressInput>(() => blankAddress(user?.name, user?.phone, user?.city));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function open(target: AddressRecord | "new") {
    setEditing(target);
    setError("");
    if (target === "new") setForm({ ...blankAddress(user?.name, user?.phone, user?.city), isDefault: !list.data?.length });
    else {
      const { id: _id, createdAt: _createdAt, ...rest } = target;
      setForm(rest);
    }
  }

  async function save() {
    const problem = addressProblem(form);
    if (problem) return setError(problem);
    if (!form.label.trim()) return setError("Give it a label, like Home.");
    setBusy(true);
    setError("");
    try {
      if (editing === "new") await api.createAddress(form);
      else if (editing) await api.updateAddress(editing.id, form);
      setEditing(null);
      await list.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      await list.reload();
    } catch (err) {
      setError(errorText(err));
    }
  }

  if (editing) {
    return (
      <Screen>
        <Text style={[ui.title, { marginBottom: 14 }]}>{editing === "new" ? "New address" : `Edit ${editing.label}`}</Text>
        <AddressForm value={form} onChange={setForm} />
        {error ? <Notice>{error}</Notice> : null}
        <View style={ui.row}>
          <Button variant="secondary" label="Cancel" onPress={() => setEditing(null)} />
          <Button label={busy ? "Saving…" : "Save"} onPress={save} disabled={busy} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen onRefresh={list.reload}>
      <View style={[ui.row, { marginBottom: 14 }]}><Button label="+ Add address" onPress={() => open("new")} /></View>
      {error ? <Notice>{error}</Notice> : null}
      {list.loading ? <Loading /> : list.error && !list.data ? <ErrorState message={list.error} onRetry={list.reload} /> : null}
      {list.data?.length === 0 ? <Empty title="No saved addresses." text="Save one to check out faster." /> : null}
      {list.data?.map((a) => (
        <Card key={a.id} style={{ padding: 14, gap: 8 }}>
          <View style={ui.headRow}>
            <Text style={ui.rowTitle}>{a.label}</Text>
            {a.isDefault ? <Chip tone="brand">Default</Chip> : null}
          </View>
          <Text style={ui.body}>{addressLines(a)}</Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <SmallButton label="Edit" onPress={() => open(a)} />
            {!a.isDefault ? (
              <SmallButton label="Make default" onPress={() => { const { id: _i, createdAt: _c, ...rest } = a; run(() => api.updateAddress(a.id, { ...rest, isDefault: true })); }} />
            ) : null}
            <SmallButton label="Delete" tone="bad" onPress={async () => { if (await confirm(`Delete ${a.label}?`, "This can’t be undone.", "Delete")) run(() => api.deleteAddress(a.id)); }} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
