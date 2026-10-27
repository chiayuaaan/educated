import "./artwork.css";
import { ArtworkExperience } from "@/components/ArtworkNavigation";

export default function ArtworkLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ArtworkExperience>{children}</ArtworkExperience>;
}
