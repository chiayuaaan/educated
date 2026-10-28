import "./events.css";
import { EventNavigation } from "@/components/EventNavigation";
export default function EventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <EventNavigation>{children}</EventNavigation>;
}
