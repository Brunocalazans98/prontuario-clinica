import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Todas as telas são privadas e renderizadas na hora; não há cache de páginas.
export default defineCloudflareConfig({});
