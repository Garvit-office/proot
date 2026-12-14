import type { PaymentResult } from "@proot/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Button, ErrorState, Loading, Mark, ui } from "@/components/ui";
import { errorText } from "@/lib/hooks";
import { api } from "@/lib/session";

/**
 * Landing route for proot://payment?status=…&paymentId=… — normally the auth session swallows this redirect,
 * but if the OS opens the app with it instead, show the confirmed status here.
 */
export default function PaymentReturnScreen() {
  const { paymentId } = useLocalSearchParams<{ status?: string; paymentId?: string }>();
  const [result, setResult] = useState<PaymentResult | null>(null);
  const [error, setError] = useState(paymentId ? "" : "No payment to show.");

  useEffect(() => {
    if (!paymentId) return;
    api.getPayment(paymentId).then(setResult).catch((err) => setError(errorText(err)));
  }, [paymentId]);

  if (error) return <ErrorState message={error} onRetry={() => router.replace("/")} />;
  if (!result) return <Loading label="Confirming payment…" />;

  const paid = result.status === "PAID";
  const next = () =>
    result.purpose === "ORDER" ? router.replace({ pathname: "/orders/[id]", params: { id: result.referenceId } }) : router.replace("/bookings");

  return (
    <View style={[ui.page, { alignItems: "center", justifyContent: "center", padding: 28, gap: 12 }]}>
      <Mark size={64} />
      <Text style={[ui.h1, { textAlign: "center" }]}>{paid ? "Payment received." : "Payment not completed."}</Text>
      <Text style={[ui.lede, { textAlign: "center" }]}>{paid ? "Thank you! We’ve let everyone know." : "Nothing was charged. You can try again from the details screen."}</Text>
      <View style={[ui.row, { alignSelf: "stretch", marginTop: 12 }]}>
        <Button label={result.purpose === "ORDER" ? "View order" : "View bookings"} onPress={next} />
      </View>
    </View>
  );
}
