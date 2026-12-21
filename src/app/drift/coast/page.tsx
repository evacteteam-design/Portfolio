import { permanentRedirect } from "next/navigation";

export default function LegacyCoastRoute(): never {
  permanentRedirect("/drift");
}
