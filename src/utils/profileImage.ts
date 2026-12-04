export const PROFILE_IMAGE_SOURCES = [
  `${import.meta.env.BASE_URL}Suit%20DP.jpeg`,
];

export const handleImageFallback = (e: Event) => {
  const target = e.currentTarget as HTMLImageElement;

  if (!target.src.includes('ICON.svg')) {
    target.src = `${import.meta.env.BASE_URL}ICON.svg`;
  }
};
