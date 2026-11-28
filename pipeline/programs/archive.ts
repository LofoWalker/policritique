import zlib from "node:zlib";

/**
 * Accès aux copies de l'Internet Archive (Wayback Machine).
 * Sert quand un programme n'est plus (ou pas encore) lisible sur le site officiel :
 * on garde l'adresse d'origine, l'adresse de la copie et sa date, pour que chaque
 * mesure reste vérifiable.
 */

const UA =
  "programmes-vs-votes/0.1 (analyse de programmes politiques, contact : tom.walker@malt.com)";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type Snapshot = { original: string; timestamp: string };

/** Liste les pages HTML archivées (statut 200) sous un préfixe d'adresse. */
export async function listSnapshots(urlPrefix: string): Promise<Snapshot[]> {
  const q = new URLSearchParams({
    url: `${urlPrefix}*`,
    output: "json",
    fl: "original,timestamp",
    collapse: "urlkey",
    limit: "5000",
  });
  const res = await fetch(
    `https://web.archive.org/cdx/search/cdx?${q}&filter=statuscode:200&filter=mimetype:text/html`,
    {
      headers: { "User-Agent": UA },
    },
  );
  if (!res.ok) throw new Error(`CDX → HTTP ${res.status}`);
  const rows = (await res.json()) as string[][];
  return rows
    .slice(1)
    .map(([original, timestamp]) => ({ original, timestamp }));
}

function decode(buf: Buffer): string {
  // Certaines copies sont stockées compressées (zstd ou gzip) sans en-tête fiable.
  if (
    buf[0] === 0x28 &&
    buf[1] === 0xb5 &&
    buf[2] === 0x2f &&
    buf[3] === 0xfd
  ) {
    return (zlib as unknown as { zstdDecompressSync(b: Buffer): Buffer })
      .zstdDecompressSync(buf)
      .toString("utf8");
  }
  if (buf[0] === 0x1f && buf[1] === 0x8b)
    return zlib.gunzipSync(buf).toString("utf8");
  return buf.toString("utf8");
}

/** Télécharge le contenu brut d'une copie (sans la barre de navigation de l'Archive). */
export async function fetchSnapshot(
  s: Snapshot,
): Promise<{ html: string; archiveUrl: string }> {
  const archiveUrl = `https://web.archive.org/web/${s.timestamp}id_/${s.original}`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(archiveUrl, {
      headers: { "User-Agent": UA, "Accept-Encoding": "identity" },
    });
    if (res.ok) {
      const html = decode(Buffer.from(await res.arrayBuffer()));
      await sleep(700); // politesse : une requête toutes les ~0,7 s
      return {
        html,
        archiveUrl: `https://web.archive.org/web/${s.timestamp}/${s.original}`,
      };
    }
    if (attempt >= 3 || ![429, 502, 503, 504].includes(res.status)) {
      throw new Error(`${archiveUrl} → HTTP ${res.status}`);
    }
    await sleep(3000 * attempt);
  }
}
