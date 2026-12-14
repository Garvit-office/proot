import { EventsView } from "@/components/around/EventsView";
import { PageHead } from "@/components/ui";

export default function EventsTabScreen() {
  return (
    <EventsView
      header={
        <PageHead
          eyebrow="THE NEIGHBOURHOOD"
          title="Make room for new memories."
          lede="Find meetups, walks, and little adventures near you."
        />
      }
    />
  );
}
