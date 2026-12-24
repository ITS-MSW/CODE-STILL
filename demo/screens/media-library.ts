import type { MediaFile, MediaLibraryProps } from "@/components/screens/media-library";

const f = (id: number, name: string, kind: MediaFile["kind"], size: number, location: string, added: string, by: string): MediaFile => ({ added, by, id: `f${id}`, kind, location, name, seed: id * 7 + 3, size });

/** Photos, plans and clips for the Meridian website and listings. */
export const mediaLibrary: Omit<MediaLibraryProps, "className"> = {
  files: [
    f(1, "riverside-atrium.jpg", "photo", 2840, "Riverside", "Dec 20", "Inès Laurent"),
    f(2, "riverside-floor-2.svg", "plan", 96, "Riverside", "Dec 18", "Karim Haddad"),
    f(3, "atlas-library.jpg", "photo", 3120, "Atlas House", "Dec 18", "Inès Laurent"),
    f(4, "canal-studio-tour.mp4", "video", 48200, "Canal Studio", "Dec 15", "Yuki Tanaka"),
    f(5, "house-rules-2027.pdf", "document", 420, "Riverside", "Dec 14", "Inès Laurent"),
    f(6, "atlas-floor-3.svg", "plan", 104, "Atlas House", "Dec 12", "Karim Haddad"),
    f(7, "canal-kitchen.jpg", "photo", 2210, "Canal Studio", "Dec 11", "Yuki Tanaka"),
    f(8, "riverside-office-3-2.jpg", "photo", 1980, "Riverside", "Dec 10", "Noah Berger"),
    f(9, "atlas-atrium-event.mp4", "video", 61400, "Atlas House", "Dec 9", "Lena Fischer"),
    f(10, "canal-floor-1.svg", "plan", 88, "Canal Studio", "Dec 8", "Karim Haddad"),
    f(11, "price-list-january.pdf", "document", 210, "Atlas House", "Dec 6", "Salma Idrissi"),
    f(12, "riverside-booths.jpg", "photo", 1760, "Riverside", "Dec 4", "Inès Laurent"),
  ],
};
