import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');

function candidateUrls(absolutePath) {
  const urls = [];
  if (fs.existsSync(absolutePath) && fs.statSync(absolutePath).isFile()) {
    urls.push(pathToFileURL(absolutePath).href);
  }
  if (fs.existsSync(`${absolutePath}.ts`)) {
    urls.push(pathToFileURL(`${absolutePath}.ts`).href);
  }
  if (fs.existsSync(`${absolutePath}.tsx`)) {
    urls.push(pathToFileURL(`${absolutePath}.tsx`).href);
  }
  const indexTs = path.join(absolutePath, 'index.ts');
  const indexTsx = path.join(absolutePath, 'index.tsx');
  if (fs.existsSync(indexTs)) {
    urls.push(pathToFileURL(indexTs).href);
  }
  if (fs.existsSync(indexTsx)) {
    urls.push(pathToFileURL(indexTsx).href);
  }
  return urls;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const absolutePath = path.join(srcRoot, specifier.slice(2));
    const candidates = candidateUrls(absolutePath);
    let lastError;
    for (const candidate of candidates) {
      try {
        return await nextResolve(candidate, context);
      } catch (error) {
        lastError = error;
      }
    }
    if (lastError) {
      throw lastError;
    }
  }

  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    const isRelative = specifier.startsWith('./') || specifier.startsWith('../');
    const hasExtension = /\.[cm]?[jt]sx?$/.test(specifier);

    if (isRelative && !hasExtension) {
      const parent = context.parentURL ? path.dirname(fileURLToPath(context.parentURL)) : srcRoot;
      const absolutePath = path.resolve(parent, specifier);
      const candidates = candidateUrls(absolutePath);
      for (const candidate of candidates) {
        try {
          return await nextResolve(candidate, context);
        } catch {
          // Try the next candidate.
        }
      }
      return nextResolve(`${specifier}.ts`, context);
    }

    throw error;
  }
}
