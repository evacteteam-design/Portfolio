import type { Metadata } from "next";

export const SITE_URL = "https://www.akhilvanga.com";
export const SITE_TITLE = "Akhil Vanga | Senior Product Designer";
export const SITE_DESCRIPTION =
  "Akhil Vanga is a senior product designer in Sacramento with 12+ years in aviation, healthcare and government. Explore his work for United Airlines.";

export function createPageMetadata({
  title,
  description,
  path,
  socialImage,
}: {
  title: string;
  description: string;
  path: string;
  socialImage?: { path: string; alt: string };
}): Metadata {
  const url = new URL(path, SITE_URL).toString();
  const socialTitle = path === "/" ? title : `${title} | Akhil Vanga`;
  const images = [{
    url: new URL(socialImage?.path ?? "/opengraph-image", SITE_URL).toString(),
    width: 1200,
    height: 630,
    alt: socialImage?.alt ?? "Akhil Vanga, UX and product designer",
  }];

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: "Akhil Vanga Portfolio",
      url,
      title: socialTitle,
      description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images,
    },
  };
}
