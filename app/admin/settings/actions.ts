
'use server';

import { prisma } from '@/lib/prisma';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { requireAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { randomUUID } from 'node:crypto';

const BUCKET_NAME = 'product-images';

const MAX_LOGO_SIZE = 2 * 1024 * 1024;
const MAX_FAVICON_SIZE = 1 * 1024 * 1024;

const allowedTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function isValidImageSignature(buffer: Buffer, type: string) {
  if (type === 'image/jpeg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (type === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      )
    );
  }

  if (type === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }

  return false;
}

async function uploadSettingImage(
  file: File,
  brandId: string,
  type: 'logo' | 'favicon'
) {
  const maxSize =
    type === 'logo' ? MAX_LOGO_SIZE : MAX_FAVICON_SIZE;

  if (
    file.size <= 0 ||
    file.size > maxSize ||
    !allowedTypes[file.type]
  ) {
    throw new Error(`Invalid ${type} file.`);
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (!isValidImageSignature(buffer, file.type)) {
    throw new Error(`Invalid ${type} image.`);
  }

  const extension = allowedTypes[file.type];

  const filePath =
    `${brandId}/settings/${type}-${randomUUID()}.${extension}`;

  const { error } = await supabaseAdmin.storage
    .from(BUCKET_NAME)
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabaseAdmin.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return {
    publicUrl: data.publicUrl,
    path: filePath,
  };
}

function getStoragePathFromPublicUrl(url: string | null) {
  if (!url) return null;

  try {
    const publicUrl = supabaseAdmin.storage
      .from(BUCKET_NAME)
      .getPublicUrl('__settings_path__').data.publicUrl;

    const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;

    const base = new URL(publicUrl);
    const target = new URL(url);

    if (base.origin !== target.origin) return null;

    const markerIndex = target.pathname.indexOf(marker);

    if (markerIndex === -1) return null;

    const path = target.pathname.slice(
      markerIndex + marker.length
    );

    return decodeURIComponent(path);
  } catch {
    return null;
  }
}

async function deleteStorageFiles(paths: string[]) {
  const uniquePaths = [...new Set(paths.filter(Boolean))];

  if (uniquePaths.length === 0) return;

  const { error } = await supabaseAdmin.storage
    .from(BUCKET_NAME)
    .remove(uniquePaths);

  if (error) {
    console.error('STORAGE CLEANUP ERROR:', error.message);
  }
}

export async function saveSettings(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get('name') || '').trim();
  const tagline = String(formData.get('tagline') || '').trim();

  const contactPhone = String(
    formData.get('contactPhone') || ''
  ).trim();

  const contactEmail = String(
    formData.get('contactEmail') || ''
  ).trim();

  const contactAddress = String(
    formData.get('contactAddress') || ''
  ).trim();

  const primaryColor = String(
    formData.get('primaryColor') || '#c9a45d'
  ).trim();

  const secondaryColor = String(
    formData.get('secondaryColor') || '#090909'
  ).trim();

  const headerAnnouncement = String(
    formData.get('headerAnnouncement') || ''
  ).trim();

  const footerText = String(
    formData.get('footerText') || ''
  ).trim();

  if (
    !name ||
    name.length > 150 ||
    tagline.length > 300 ||
    contactPhone.length > 50 ||
    contactEmail.length > 254 ||
    contactAddress.length > 2000 ||
    headerAnnouncement.length > 500 ||
    footerText.length > 2000 ||
    !/^#[0-9a-fA-F]{6}$/.test(primaryColor) ||
    !/^#[0-9a-fA-F]{6}$/.test(secondaryColor)
  ) {
    redirect('/admin/settings?error=invalid');
  }

  if (
    contactEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)
  ) {
    redirect('/admin/settings?error=email');
  }

  const brand = await prisma.brand.upsert({
    where: { slug: 'styletech-bd' },
    update: {},
    create: {
      name: 'StyleTech BD',
      slug: 'styletech-bd',
    },
    select: {
      id: true,
      logoUrl: true,
      faviconUrl: true,
    },
  });

  const logoFile = formData.get('logoFile');
  const faviconFile = formData.get('faviconFile');

  const removeLogo = formData.get('removeLogo') === 'on';
  const removeFavicon = formData.get('removeFavicon') === 'on';

  let logoUrl = removeLogo ? null : brand.logoUrl;
  let faviconUrl = removeFavicon ? null : brand.faviconUrl;

  const uploadedPaths: string[] = [];

  try {
    if (logoFile instanceof File && logoFile.size > 0) {
      const uploaded = await uploadSettingImage(
        logoFile,
        brand.id,
        'logo'
      );

      logoUrl = uploaded.publicUrl;
      uploadedPaths.push(uploaded.path);
    }

    if (faviconFile instanceof File && faviconFile.size > 0) {
      const uploaded = await uploadSettingImage(
        faviconFile,
        brand.id,
        'favicon'
      );

      faviconUrl = uploaded.publicUrl;
      uploadedPaths.push(uploaded.path);
    }

    await prisma.brand.update({
      where: { id: brand.id },
      data: {
        name,
        tagline: tagline || null,
        contactPhone: contactPhone || null,
        contactEmail: contactEmail || null,
        contactAddress: contactAddress || null,
        logoUrl,
        faviconUrl,
        primaryColor,
        secondaryColor,
        headerAnnouncement: headerAnnouncement || null,
        footerText: footerText || null,
      },
    });
  } catch (error) {
    console.error('SAVE SETTINGS ERROR:', error);

    await deleteStorageFiles(uploadedPaths);

    redirect('/admin/settings?error=save');
  }

  const oldPaths: string[] = [];

  if (brand.logoUrl && brand.logoUrl !== logoUrl) {
    const path = getStoragePathFromPublicUrl(brand.logoUrl);
    if (path) oldPaths.push(path);
  }

  if (brand.faviconUrl && brand.faviconUrl !== faviconUrl) {
    const path = getStoragePathFromPublicUrl(brand.faviconUrl);
    if (path) oldPaths.push(path);
  }

  await deleteStorageFiles(oldPaths);

  revalidatePath('/');
  revalidatePath('/admin');
  revalidatePath('/admin/settings');

  redirect('/admin/settings?saved=1');
}
