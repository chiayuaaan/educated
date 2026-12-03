import { HeritageExplorer } from "@/components/HeritageExplorer";
import "./heritage.css";

export const metadata = {
  title: "AR heritage explorer — Educated?",
  description:
    "Explore NASA’s Apollo lunar module in 3D or place a tabletop model in your room with AR. Investigate three details and save your discovery.",
};
export default function Page() {
  return <HeritageExplorer />;
}
