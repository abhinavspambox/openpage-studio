// Free stock media. Openverse needs no key (openly licensed images, 600M+).
// Pexels and Unsplash are optional and use the user's own free API key.

export const MEDIA_PROVIDERS = {
  openverse: { label: 'Openverse (no key)', needsKey: false },
  pexels: { label: 'Pexels', needsKey: 'pexelsKey', signup: 'https://www.pexels.com/api/' },
  unsplash: { label: 'Unsplash', needsKey: 'unsplashKey', signup: 'https://unsplash.com/developers' },
};

/** @returns {Promise<{thumb:string, src:string, alt:string, credit:{title,creator,url,license,attribution}}[]>} */
export async function searchImages(provider, query, keys = {}, page = 1) {
  const q = encodeURIComponent(query.trim());
  if (!q) return [];
  if (provider === 'openverse') {
    const res = await fetch(`https://api.openverse.org/v1/images/?q=${q}&page=${page}&page_size=20&license_type=commercial,modification&mature=false`);
    if (!res.ok) throw new Error(res.status === 429 ? 'Openverse rate limit reached — wait a few seconds.' : `Openverse error ${res.status}`);
    const data = await res.json();
    return (data.results || []).map((r) => ({
      thumb: r.thumbnail || r.url,
      src: r.url,
      alt: r.title || query,
      credit: { title: r.title, creator: r.creator, url: r.foreign_landing_url, license: `${(r.license || '').toUpperCase()} ${r.license_version || ''}`.trim(), attribution: r.attribution },
    }));
  }
  if (provider === 'pexels') {
    if (!keys.pexelsKey) throw new Error('Add a free Pexels API key in AI & keys settings.');
    const res = await fetch(`https://api.pexels.com/v1/search?query=${q}&per_page=24&page=${page}`, { headers: { Authorization: keys.pexelsKey } });
    if (!res.ok) throw new Error(`Pexels error ${res.status}`);
    const data = await res.json();
    return (data.photos || []).map((p) => ({
      thumb: p.src.medium, src: p.src.large2x || p.src.large, alt: p.alt || query,
      credit: { title: p.alt, creator: p.photographer, url: p.url, license: 'Pexels License', attribution: `Photo by ${p.photographer} on Pexels` },
    }));
  }
  if (provider === 'unsplash') {
    if (!keys.unsplashKey) throw new Error('Add a free Unsplash access key in AI & keys settings.');
    const res = await fetch(`https://api.unsplash.com/search/photos?query=${q}&per_page=24&page=${page}`, { headers: { Authorization: `Client-ID ${keys.unsplashKey}` } });
    if (!res.ok) throw new Error(`Unsplash error ${res.status}`);
    const data = await res.json();
    return (data.results || []).map((p) => ({
      thumb: p.urls.small, src: p.urls.regular, alt: p.alt_description || query,
      credit: { title: p.alt_description, creator: p.user?.name, url: p.links?.html, license: 'Unsplash License', attribution: `Photo by ${p.user?.name} on Unsplash` },
    }));
  }
  return [];
}

/** Read a local image, downscale it and return a compact data URL (stored in IndexedDB, extracted to files on export). */
export function fileToDataUrl(file, maxSize = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'));
    if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
      const r = new FileReader();
      r.onload = () => resolve(r.result.replace(/^data:image\/svg\+xml;base64,/, 'data:image/svg+xml;base64,'));
      r.onerror = () => reject(r.error);
      return r.readAsDataURL(file);
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const webp = c.toDataURL('image/webp', quality);
      resolve(webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('Could not read that image.'));
    img.src = url;
  });
}
