import type { MediaFile, MediaLibraryProps } from "@/components/screens/media-library";

const f = (id: number, name: string, kind: MediaFile["kind"], size: number, location: string, added: string, age: number, by: string, extra: Partial<MediaFile> = {}): MediaFile => ({ added, age, by, id: `f${id}`, kind, location, name, seed: id * 7 + 3, size, ...extra });

/** Photos, plans and clips for the Meridian website and listings. */
export const mediaLibrary: Omit<MediaLibraryProps, "className"> = {
  files: [
    f(1, "riverside-atrium.jpg", "photo", 2840, "Riverside", "Dec 20", 4, "Inès Laurent", { starred: true, tags: ["website", "atrium"] }),
    f(2, "riverside-floor-2.svg", "plan", 96, "Riverside", "Dec 18", 6, "Karim Haddad"),
    f(3, "atlas-library.jpg", "photo", 3120, "Atlas House", "Dec 18", 6, "Inès Laurent"),
    f(4, "canal-studio-tour.mp4", "video", 48200, "Canal Studio", "Dec 15", 9, "Yuki Tanaka", { tags: ["tour"] }),
    f(5, "house-rules-2027.pdf", "document", 420, "Riverside", "Dec 14", 10, "Inès Laurent"),
    f(6, "atlas-floor-3.svg", "plan", 104, "Atlas House", "Dec 12", 12, "Karim Haddad"),
    f(7, "canal-kitchen.jpg", "photo", 2210, "Canal Studio", "Dec 11", 13, "Yuki Tanaka"),
    f(8, "riverside-office-3-2.jpg", "photo", 1980, "Riverside", "Dec 10", 14, "Noah Berger"),
    f(9, "atlas-atrium-event.mp4", "video", 61400, "Atlas House", "Dec 9", 15, "Lena Fischer"),
    f(10, "canal-floor-1.svg", "plan", 88, "Canal Studio", "Dec 8", 16, "Karim Haddad"),
    f(11, "price-list-january.pdf", "document", 210, "Atlas House", "Dec 6", 18, "Salma Idrissi"),
    f(12, "riverside-booths.jpg", "photo", 1760, "Riverside", "Dec 4", 20, "Inès Laurent"),
    f(13, "atlas-lobby-old.jpg", "photo", 1840, "Atlas House", "Nov 28", 26, "Noah Berger", { trashed: true }),
    f(14, "price-list-draft.docx", "document", 64, "Atlas House", "Nov 25", 29, "Salma Idrissi", { trashed: true }),
  ],
  locations: ["Atlas House", "Riverside", "Canal Studio"],
  me: "Inès Laurent",
};
