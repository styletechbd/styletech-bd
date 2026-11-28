
'use client';

import { useMemo, useState } from 'react';
import { saveCampaignGallery } from './actions';

type GalleryImage = {
  id: string;
  url: string;
};

type CampaignGalleryEditorProps = {
  campaignId: string;
  images: GalleryImage[];
  initialImageIds: string[];
};

export default function CampaignGalleryEditor({
  campaignId,
  images,
  initialImageIds,
}: CampaignGalleryEditorProps) {
  const [imageIds, setImageIds] = useState<string[]>(() => {
    const validIds = new Set(images.map((image) => image.id));

    const savedOrder = initialImageIds.filter((id) =>
      validIds.has(id)
    );

    const remainingImages = images
      .filter((image) => !savedOrder.includes(image.id))
      .map((image) => image.id);

    return [...savedOrder, ...remainingImages].slice(0, 5);
  });

  const [activeImageId, setActiveImageId] = useState<string>(
    imageIds[0] || ''
  );

  const [zoomed, setZoomed] = useState(false);

  const orderedImages = useMemo(() => {
    return imageIds
      .map((id) => images.find((image) => image.id === id))
      .filter((image): image is GalleryImage => Boolean(image));
  }, [imageIds, images]);

  const activeImage = orderedImages.find(
    (image) => image.id === activeImageId
  );

  function moveImage(index: number, direction: -1 | 1) {
    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= imageIds.length) {
      return;
    }

    const updatedIds = [...imageIds];

    [updatedIds[index], updatedIds[newIndex]] = [
      updatedIds[newIndex],
      updatedIds[index],
    ];

    setImageIds(updatedIds);
  }

  if (images.length === 0) {
    return (
      <section style={styles.container}>
        <h2 style={styles.heading}>Product Gallery</h2>
        <p style={styles.muted}>
          এই Product-এর কোনো ছবি পাওয়া যায়নি। আগে Product Management
          থেকে ছবি যোগ করো।
        </p>
      </section>
    );
  }

  return (
    <>
      <section style={styles.container}>
        <div style={styles.header}>
          <div>
            <h2 style={styles.heading}>Product Gallery Editor</h2>
            <p style={styles.muted}>
              Campaign-এর ছবিগুলো নির্বাচন, Zoom এবং সাজিয়ে নাও।
            </p>
          </div>

          <span style={styles.counter}>
            {orderedImages.length} / 5 Images
          </span>
        </div>

        {activeImage && (
          <div style={styles.previewArea}>
            <img
              src={activeImage.url}
              alt="Selected campaign product"
              style={styles.mainImage}
            />

            <button
              type="button"
              onClick={() => setZoomed(true)}
              style={styles.zoomButton}
            >
              ⛶ Zoom Image
            </button>
          </div>
        )}

        <div style={styles.imageGrid}>
          {orderedImages.map((image, index) => {
            const isActive = image.id === activeImageId;

            return (
              <div
                key={image.id}
                style={{
                  ...styles.imageCard,
                  border: isActive
                    ? '2px solid #c62828'
                    : '1px solid #e5e7eb',
                }}
              >
                <button
                  type="button"
                  onClick={() => setActiveImageId(image.id)}
                  style={styles.thumbnailButton}
                >
                  <img
                    src={image.url}
                    alt={`Product image ${index + 1}`}
                    style={styles.thumbnail}
                  />
                </button>

                <div style={styles.imageInfo}>
                  <strong>Image {index + 1}</strong>

                  {isActive && (
                    <span style={styles.selectedLabel}>Selected</span>
                  )}
                </div>

                <div style={styles.controls}>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveImage(index, -1)}
                    style={styles.controlButton}
                  >
                    ↑ Up
                  </button>

                  <button
                    type="button"
                    disabled={index === orderedImages.length - 1}
                    onClick={() => moveImage(index, 1)}
                    style={styles.controlButton}
                  >
                    ↓ Down
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <form action={saveCampaignGallery} style={styles.form}>
          <input type="hidden" name="id" value={campaignId} />

          <input
            type="hidden"
            name="imageIds"
            value={JSON.stringify(imageIds)}
          />

          <button
            type="submit"
            disabled={orderedImages.length === 0}
            style={styles.saveButton}
          >
            Save Gallery Order
          </button>
        </form>
      </section>

      {zoomed && activeImage && (
        <div
          style={styles.overlay}
          onClick={() => setZoomed(false)}
          role="presentation"
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            style={styles.closeButton}
            aria-label="Close image preview"
          >
            ×
          </button>

          <img
            src={activeImage.url}
            alt="Fullscreen product preview"
            style={styles.zoomedImage}
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    background: '#ffffff',
    border: '1px solid #e8e8e8',
    borderRadius: '18px',
    padding: '24px',
    marginTop: '24px',
    boxShadow: '0 8px 30px rgba(0,0,0,0.04)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
    marginBottom: '22px',
  },
  heading: {
    fontSize: '21px',
    fontWeight: 700,
    color: '#171717',
    margin: '0 0 7px',
  },
  muted: {
    color: '#777777',
    fontSize: '14px',
    margin: 0,
    lineHeight: 1.6,
  },
  counter: {
    background: '#fff5f5',
    color: '#bd2525',
    padding: '9px 14px',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: 700,
  },
  previewArea: {
    position: 'relative',
    width: '100%',
    maxWidth: '440px',
    margin: '0 auto 24px',
    background: '#fafafa',
    border: '1px solid #eeeeee',
    borderRadius: '15px',
    padding: '12px',
    boxSizing: 'border-box',
  },
  mainImage: {
    width: '100%',
    height: '300px',
    objectFit: 'contain',
    display: 'block',
    borderRadius: '10px',
  },
  zoomButton: {
    position: 'absolute',
    right: '20px',
    bottom: '20px',
    border: '1px solid #dddddd',
    background: 'rgba(255,255,255,0.95)',
    color: '#222222',
    padding: '9px 13px',
    borderRadius: '9px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  imageGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
    gap: '14px',
  },
  imageCard: {
    minWidth: 0,
    padding: '9px',
    borderRadius: '12px',
    background: '#ffffff',
    boxSizing: 'border-box',
  },
  thumbnailButton: {
    width: '100%',
    padding: 0,
    border: 0,
    background: '#fafafa',
    cursor: 'pointer',
    borderRadius: '8px',
  },
  thumbnail: {
    width: '100%',
    height: '125px',
    objectFit: 'contain',
    display: 'block',
    borderRadius: '8px',
  },
  imageInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '5px',
    marginTop: '10px',
    fontSize: '12px',
    color: '#333333',
  },
  selectedLabel: {
    color: '#c62828',
    fontWeight: 700,
  },
  controls: {
    display: 'flex',
    gap: '6px',
    marginTop: '10px',
  },
  controlButton: {
    flex: 1,
    padding: '7px 4px',
    background: '#f7f7f7',
    border: '1px solid #e5e5e5',
    borderRadius: '7px',
    cursor: 'pointer',
    fontSize: '12px',
    color: '#333333',
  },
  form: {
    marginTop: '24px',
    display: 'flex',
    justifyContent: 'flex-end',
  },
  saveButton: {
    background: '#c62828',
    color: '#ffffff',
    border: 0,
    borderRadius: '10px',
    padding: '13px 22px',
    fontSize: '14px',
    fontWeight: 700,
    cursor: 'pointer',
  },
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 9999,
    background: 'rgba(0,0,0,0.92)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '30px',
  },
  zoomedImage: {
    maxWidth: '95%',
    maxHeight: '90%',
    objectFit: 'contain',
  },
  closeButton: {
    position: 'absolute',
    top: '18px',
    right: '24px',
    background: '#ffffff',
    color: '#111111',
    border: 0,
    borderRadius: '50%',
    width: '42px',
    height: '42px',
    fontSize: '30px',
    cursor: 'pointer',
  },
};
