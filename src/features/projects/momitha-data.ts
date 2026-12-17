export interface PlotRecord {
  id: number;
  x: number;
  z: number;
  width: number;
  depth: number;
  brochureArea: number;
}

export const momithaProject = {
  name: "Momitha Avenue",
  location: "Thiruvarur – Kumbakonam Main Road",
  coordinates: { latitude: 10.853139, longitude: 79.476694 },
  mapEmbedUrl:
    "https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d3382.726810231372!2d79.476694!3d10.853126!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTDCsDUxJzExLjMiTiA3OcKwMjgnMzYuMSJF!5e1!3m2!1sen!2sin!4v1797485412870!5m2!1sen!2sin",
} as const;

// Position and proportion data are for visualization only, not survey dimensions.
// Areas are transcribed from the supplied Momitha Avenue brochure.
export const momithaPlots: PlotRecord[] = [
  { id: 1, x: -28, z: -36, width: 13.5, depth: 10.5, brochureArea: 2486 },
  { id: 2, x: -28, z: -25, width: 13.5, depth: 10, brochureArea: 1790 },
  { id: 3, x: -28, z: -14.5, width: 13.5, depth: 10, brochureArea: 1767 },
  { id: 4, x: -28, z: -4, width: 13.5, depth: 10, brochureArea: 1697 },
  { id: 5, x: -28, z: 6.5, width: 13.5, depth: 10, brochureArea: 1807 },
  { id: 6, x: -28, z: 17, width: 13.5, depth: 10, brochureArea: 1790 },
  { id: 7, x: -28, z: 28, width: 13.5, depth: 11, brochureArea: 1802 },
  { id: 8, x: -6.8, z: -34, width: 11.2, depth: 10.5, brochureArea: 1802 },
  { id: 9, x: -6.8, z: -23, width: 11.2, depth: 10, brochureArea: 1869 },
  { id: 10, x: -6.8, z: -12.5, width: 11.2, depth: 10, brochureArea: 1157 },
  { id: 11, x: -6.8, z: -2, width: 11.2, depth: 10, brochureArea: 1308 },
  { id: 12, x: -6.8, z: 8.5, width: 11.2, depth: 10, brochureArea: 1498 },
  { id: 13, x: -6.8, z: 19.5, width: 11.2, depth: 11, brochureArea: 1677 },
  { id: 14, x: 5.2, z: -34, width: 11.2, depth: 10.5, brochureArea: 1702 },
  { id: 15, x: 5.2, z: -23, width: 11.2, depth: 10, brochureArea: 1605 },
  { id: 16, x: 5.2, z: -12.5, width: 11.2, depth: 10, brochureArea: 1877 },
  { id: 17, x: 5.2, z: -2, width: 11.2, depth: 10, brochureArea: 1969 },
  { id: 18, x: 5.2, z: 8.5, width: 11.2, depth: 10, brochureArea: 2022 },
  { id: 19, x: 5.2, z: 19.5, width: 11.2, depth: 11, brochureArea: 2098 },
  { id: 20, x: 26.5, z: -34, width: 13, depth: 10.8, brochureArea: 1602 },
  { id: 21, x: 26.5, z: -22.5, width: 13, depth: 10.8, brochureArea: 1969 },
  { id: 22, x: 26.5, z: -11, width: 13, depth: 10.8, brochureArea: 1584 },
  { id: 23, x: 26.5, z: 0.5, width: 13, depth: 10.8, brochureArea: 1869 },
  { id: 24, x: 26.5, z: 12, width: 13, depth: 10.8, brochureArea: 2145 },
  { id: 25, x: 26.5, z: 24, width: 13, depth: 12.2, brochureArea: 1975 },
];
