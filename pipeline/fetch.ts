import fs from "node:fs";
import path from "node:path";
import { PATHS, SOURCES } from "./config";
import { ensureDir, log, readJson, sha256, writeJson } from "./lib/io";

type RawManifestEntry = {
  url: string;
  etag: string | null;
  lastModified: string | null;
  sha256: string;
  bytes: number;
  retrievedAt: string;
};
type RawManifest = Record<string, RawManifestEntry>;

const MANIFEST = path.join(PATHS.raw, "manifest.json");

/**
 * Télécharge chaque source seulement si elle a changé (ETag / Last-Modified).
 * Les fichiers bruts sont conservés tels quels : on peut retraiter sans
 * retélécharger, et l'empreinte prouve ce qui a été utilisé.
 */
export async function fetchSources(
  force = false,
): Promise<{ changed: boolean }> {
  ensureDir(PATHS.raw);
  const manifest = readJson<RawManifest>(MANIFEST, {});
  let changed = false;

  await Promise.all(
    Object.values(SOURCES).map(async (source) => {
      const file = path.join(PATHS.raw, source.file);
      const known = manifest[source.id];

      if (!force && known && fs.existsSync(file)) {
        const head = await fetch(source.url, { method: "HEAD" });
        const etag = head.headers.get("etag");
        const lastModified = head.headers.get("last-modified");
        const same =
          head.ok &&
          ((etag && etag === known.etag) ||
            (!etag && lastModified && lastModified === known.lastModified));
        if (same) {
          log("fetch", `${source.id} : inchangé, ignoré`);
          return;
        }
      }

      log("fetch", `${source.id} : téléchargement…`);
      const res = await fetch(source.url);
      if (!res.ok) throw new Error(`${source.url} → HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const hash = sha256(buf);

      if (known && known.sha256 === hash && fs.existsSync(file)) {
        log("fetch", `${source.id} : contenu identique (empreinte inchangée)`);
      } else {
        fs.writeFileSync(file, buf);
        changed = true;
        log(
          "fetch",
          `${source.id} : ${(buf.length / 1e6).toFixed(1)} Mo enregistrés`,
        );
      }
      manifest[source.id] = {
        url: source.url,
        etag: res.headers.get("etag"),
        lastModified: res.headers.get("last-modified"),
        sha256: hash,
        bytes: buf.length,
        retrievedAt: new Date().toISOString(),
      };
    }),
  );

  writeJson(MANIFEST, manifest);
  return { changed };
}

export function readRawManifest(): RawManifest {
  return readJson<RawManifest>(MANIFEST, {});
}
