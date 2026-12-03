import { PersonalizedDiscoveries } from "@/components/PersonalizedDiscoveries";
import "./for-you.css";
import "./gallery.css";
export const metadata = {
  title: "For you — Educated?",
  description:
    "Discover people, art, events, museums and learning topics connected to your curiosity.",
};
export default function Page() {
  return <PersonalizedDiscoveries />;
}
