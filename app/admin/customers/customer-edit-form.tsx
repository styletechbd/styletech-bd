
'use client';

import { useActionState } from 'react';
import {
  updateCustomer,
  type CustomerUpdateState,
} from './actions';

type CustomerFormProps = {
  customer: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    district: string | null;
    area: string | null;
    address: string | null;
  };
};

const initialState: CustomerUpdateState = {
  success: false,
  message: '',
};

const inputStyle = {
  width: '100%',
  padding: 13,
  background: '#090909',
  color: '#f5f0e6',
  border: '1px solid #403522',
  borderRadius: 7,
  outline: 'none',
  boxSizing: 'border-box' as const,
};

const labelStyle = {
  display: 'block',
  color: '#c9a45d',
  marginBottom: 8,
  fontSize: 13,
  fontWeight: 600,
};

export default function CustomerEditForm({
  customer,
}: CustomerFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateCustomer,
    initialState
  );

  return (
    <section
      style={{
        marginTop: 25,
        padding: 24,
        background: '#111827',
        border: '1px solid #403522',
        borderRadius: 12,
      }}
    >
      <h2 style={{ color: '#c9a45d', marginTop: 0 }}>
        Edit Customer Information
      </h2>

      <form action={formAction}>
        <input type="hidden" name="id" value={customer.id} />

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 18,
        }}>
          <div>
            <label htmlFor="customer-name" style={labelStyle}>
              Customer Name *
            </label>
            <input
              id="customer-name"
              name="name"
              defaultValue={customer.name}
              required
              maxLength={120}
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="customer-phone" style={labelStyle}>
              Phone Number *
            </label>
            <input
              id="customer-phone"
              name="phone"
              defaultValue={customer.phone}
              required
              maxLength={30}
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="customer-email" style={labelStyle}>
              Email Address
            </label>
            <input
              id="customer-email"
              name="email"
              type="email"
              defaultValue={customer.email || ''}
              maxLength={150}
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="customer-district" style={labelStyle}>
              District
            </label>
            <input
              id="customer-district"
              name="district"
              defaultValue={customer.district || ''}
              maxLength={100}
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="customer-area" style={labelStyle}>
              Area
            </label>
            <input
              id="customer-area"
              name="area"
              defaultValue={customer.area || ''}
              maxLength={150}
              style={inputStyle}
            />
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <label htmlFor="customer-address" style={labelStyle}>
            Full Address
          </label>
          <textarea
            id="customer-address"
            name="address"
            defaultValue={customer.address || ''}
            maxLength={2000}
            rows={4}
            style={{
              ...inputStyle,
              resize: 'vertical',
            }}
          />
        </div>

        {state.message && (
          <p
            role="status"
            style={{
              marginTop: 18,
              color: state.success ? '#4ade80' : '#f87171',
            }}
          >
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          style={{
            marginTop: 20,
            padding: '13px 25px',
            background: isPending ? '#777' : '#c9a45d',
            color: '#090909',
            border: 'none',
            borderRadius: 7,
            fontWeight: 700,
            cursor: isPending ? 'not-allowed' : 'pointer',
          }}
        >
          {isPending ? 'Updating...' : 'Save Customer Changes'}
        </button>
      </form>
    </section>
  );
}
