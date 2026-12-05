import { esc, img, sectionHead, placeholder } from './_shared.js';

export default {
  type: 'gallery',
  label: 'Gallery',
  icon: 'images',
  description: 'A responsive grid of images with optional captions.',
  defaults: {
    eyebrow: '',
    title: 'Recent work',
    subtitle: 'A few highlights. Click "Search free photos" to swap in real images.',
    images: [
      { src: placeholder('Photo 1', 900, 700, 200), alt: 'Project one', caption: 'Project one' },
      { src: placeholder('Photo 2', 900, 700, 260), alt: 'Project two', caption: 'Project two' },
      { src: placeholder('Photo 3', 900, 700, 320), alt: 'Project three', caption: 'Project three' },
    ],
  },
  fields: [
    { key: 'eyebrow', label: 'Small label', type: 'text' },
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'subtitle', label: 'Subtitle', type: 'textarea' },
    { key: 'images', label: 'Images', type: 'list', itemLabel: 'caption', item: [
      { key: 'src', label: 'Image', type: 'image' },
      { key: 'alt', label: 'Alt text', type: 'text' },
      { key: 'caption', label: 'Caption', type: 'text' },
    ] },
  ],
  render(p, { id }) {
    const items = (p.images || []).map((g) => `<figure class="os-gallery__item">
        ${img(g.src, g.alt)}
        ${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ''}
      </figure>`).join('\n      ');
    return `<section id="${id}" class="os-section">
  <div class="os-container">
    ${sectionHead(p.eyebrow, p.title, p.subtitle)}
    <div class="os-grid os-gallery">
      ${items}
    </div>
  </div>
</section>`;
  },
};
