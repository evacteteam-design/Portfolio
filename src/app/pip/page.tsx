import { permanentRedirect } from "next/navigation";

export default function LegacyPipRoute(): never {
  permanentRedirect("/drift");
}
