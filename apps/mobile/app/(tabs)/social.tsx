import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { EventsView } from "@/components/around/EventsView";
import { FriendsView } from "@/components/around/FriendsView";
import { ParksView } from "@/components/around/ParksView";
import { PageHead, Segmented } from "@/components/ui";

const VIEWS = ["friends", "events", "parks"] as const;
type View = (typeof VIEWS)[number];
const LABELS: Record<View, string> = { friends: "Friends", events: "Events", parks: "Parks" };
const HEADS: Record<View, { title: string; lede: string }> = {
  friends: { title: "A slow hello.", lede: "One nearby dog at a time. Say hi, and chat when they say hi back." },
  events: { title: "Things to do together.", lede: "Meetups and classes near you. RSVP to save a spot." },
  parks: { title: "Who’s at the park?", lede: "Check in when you arrive so friends know you’re there." },
};

export default function AroundScreen() {
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<View>(VIEWS.includes(params.view as View) ? (params.view as View) : "friends");

  // Deep links (e.g. from a notification) can switch the view while the tab is mounted.
  const [lastParam, setLastParam] = useState(params.view);
  if (params.view !== lastParam) {
    setLastParam(params.view);
    if (VIEWS.includes(params.view as View)) setView(params.view as View);
  }

  const header = (
    <>
      <PageHead eyebrow="Around" title={HEADS[view].title} lede={HEADS[view].lede} />
      <Segmented options={VIEWS} value={view} onChange={setView} labels={LABELS} />
    </>
  );
  if (view === "events") return <EventsView header={header} />;
  if (view === "parks") return <ParksView header={header} />;
  return <FriendsView header={header} />;
}
