// Web derlemesi için modelleri küçültür: dokular webp, geometri meshopt. modeller/ içindeki asıllar değişmez.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const EN_BUYUK = 768;     // renk dokusunun en uzun kenarı
const EN_BUYUK_NORMAL = 512;
const KALITE = 72;

let io;
export async function modelKucult(veri) {
  if (!io) {
    await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
    io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
      .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  }
  const belge = await io.readBinary(new Uint8Array(veri));
  if (belge.getRoot().listExtensionsUsed().some((e) => e.extensionName === EXTMeshoptCompression.EXTENSION_NAME)) return veri;
  belge.setLogger({ debug() {}, info() {}, warn() {}, error: console.error });
  const doku = (slots, kenar) => textureCompress({ encoder: sharp, targetFormat: 'webp', slots, resize: [kenar, kenar], quality: KALITE, effort: 6 });
  await belge.transform(
    dedup(),
    prune({ keepAttributes: true, keepLeaves: true }), // boş kemik ve düğümler oyunda adıyla aranıyor
    doku(/baseColor|emissive/i, EN_BUYUK),
    doku(/normal|metallic|occlusion/i, EN_BUYUK_NORMAL),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );
  const kucuk = await io.writeBinary(belge);
  return kucuk.length < veri.length ? kucuk : veri;
}
