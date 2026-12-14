import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Prontuário da clínica",
    short_name: "Prontuário",
    description: "Gestão de pacientes da clínica",
    start_url: "/pacientes",
    display: "standalone",
    background_color: "#faf8f6",
    theme_color: "#faf8f6",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
