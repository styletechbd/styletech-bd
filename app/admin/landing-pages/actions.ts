
'use server';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';

export async function toggleCampaignStatus(formData: FormData) {
  await requireAdmin();

  const campaignId = String(formData.get('campaignId') || '').trim();

  if (!campaignId) {
    throw new Error('Campaign ID is required');
  }

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: { id: true },
  });

  if (!brand) {
    throw new Error('StyleTech BD brand not found');
  }

  const campaign = await prisma.landingPage.findFirst({
    where: {
      id: campaignId,
      brandId: brand.id,
    },
    select: {
      id: true,
      slug: true,
      status: true,
      productId: true,
    },
  });

  if (!campaign) {
    throw new Error('Campaign not found');
  }

  const nextStatus =
    campaign.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';

  if (nextStatus === 'PUBLISHED' && !campaign.productId) {
    throw new Error('প্রথমে Campaign-এর সঙ্গে একটি Product যুক্ত করুন।');
  }

  await prisma.landingPage.update({
    where: { id: campaign.id },
    data: {
      status: nextStatus,
    },
  });

  revalidatePath('/admin/landing-pages');
  revalidatePath(`/admin/landing-pages/${campaign.id}/edit`);
  revalidatePath(`/campaign/${campaign.slug}`);
}
