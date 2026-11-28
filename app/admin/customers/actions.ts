
'use server';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';

export type CustomerUpdateState = {
  success: boolean;
  message: string;
};

export async function updateCustomer(
  _previousState: CustomerUpdateState,
  formData: FormData
): Promise<CustomerUpdateState> {
  await requireAdmin();

  const id = String(formData.get('id') || '').trim();
  const name = String(formData.get('name') || '').trim();
  const phone = String(formData.get('phone') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const district = String(formData.get('district') || '').trim();
  const area = String(formData.get('area') || '').trim();
  const address = String(formData.get('address') || '').trim();

  if (!id || !name || !phone) {
    return {
      success: false,
      message: 'Customer ID, Name এবং Phone Number আবশ্যক।',
    };
  }

  if (name.length > 120 || phone.length > 30) {
    return {
      success: false,
      message: 'নাম অথবা ফোন নম্বর অনেক বড় হয়েছে।',
    };
  }

  if (
    email.length > 150 ||
    district.length > 100 ||
    area.length > 150 ||
    address.length > 2000
  ) {
    return {
      success: false,
      message: 'কোনো একটি তথ্যের দৈর্ঘ্য সীমা অতিক্রম করেছে।',
    };
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      success: false,
      message: 'সঠিক Email Address লিখুন।',
    };
  }

  const customer = await prisma.customer.findFirst({
    where: {
      id,
      brand: { slug: 'styletech-bd' },
    },
    select: { id: true },
  });

  if (!customer) {
    return {
      success: false,
      message: 'Customer পাওয়া যায়নি।',
    };
  }

  try {
    await prisma.customer.update({
      where: { id: customer.id },
      data: {
        name,
        phone,
        email: email || null,
        district: district || null,
        area: area || null,
        address: address || null,
      },
    });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      return {
        success: false,
        message: 'এই ফোন নম্বরটি অন্য একজন Customer ব্যবহার করছেন।',
      };
    }

    throw error;
  }

  revalidatePath('/admin/customers');
  revalidatePath(`/admin/customers/${id}`);

  return {
    success: true,
    message: 'Customer Information সফলভাবে Update হয়েছে।',
  };
}
