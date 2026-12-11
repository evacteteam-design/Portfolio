const ccsScreen = { width: 3774, height: 2160 };

const imageSizes: Record<string, { width: number; height: number }> = {
  "/images/ccs-hero.png": ccsScreen,
  "/images/filter modal to filter trip list.png": ccsScreen,
  "/images/trips tab expanded showing crew.png": ccsScreen,
  "/images/inspecting a trip fromc ategory summary.png": ccsScreen,
  "/images/category summary.png": ccsScreen,
  "/images/trips tab.png": ccsScreen,
  "/images/modal-new.png": { width: 1897, height: 2000 },
  "/images/pool-display-old.png": { width: 2000, height: 1151 },
  "/images/modal-old.png": { width: 2000, height: 1149 },
  "/images/rad-old.png": { width: 1573, height: 529 },
  "/images/rad-new.png": { width: 2000, height: 1256 },
  "/images/axiom-ci-case-study/Screenshot 2026-09-14 104638.png": { width: 1917, height: 955 },
  "/images/axiom-ci-case-study/Screenshot 2026-09-14 104745.png": { width: 1914, height: 954 },
  "/images/axiom-ci-case-study/Screenshot 2026-09-14 104822.png": { width: 1907, height: 952 },
  "/images/axiom-ci-case-study/Screenshot 2026-09-14 105311.png": { width: 1916, height: 956 },
  "/images/axiom-ci-case-study/Screenshot 2026-09-14 105326.png": { width: 856, height: 695 },
  "/images/axiom-ci-case-study/Screenshot 2026-09-14 104707.png": { width: 1916, height: 956 },
  "/images/axiom-ci-case-study/Screenshot 2026-09-14 105033.png": { width: 1916, height: 953 },
  "/images/axiom-ci-case-study/Screenshot 2026-09-14 105212.png": { width: 1917, height: 956 },
  "/images/axiom-ci-case-study/Screenshot 2026-09-14 105351.png": { width: 1916, height: 956 },
};

export function caseStudyImageSize(src: string) {
  const size = imageSizes[src];
  if (!size) throw new Error(`Missing dimensions for case study image: ${src}`);
  return size;
}
