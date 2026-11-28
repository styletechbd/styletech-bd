
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import {
  updateProductStock,
  updateSizeStock,
} from './actions';

export const dynamic = 'force-dynamic';

const money = (value: number) =>
  `৳${new Intl.NumberFormat('en-BD').format(value)}`;

export default async function InventoryPage() {
  await requireAdmin();

  const brand = await prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
  });

  if (!brand) {
    return <main style={{ padding: 30 }}>Brand not found.</main>;
  }

  const products = await prisma.product.findMany({
    where: { brandId: brand.id },
    include: {
      sizes: {
        orderBy: { value: 'asc' },
      },
    },
    orderBy: { name: 'asc' },
  });

  const movements = await prisma.productStockMovement.findMany({
    where: { product: { brandId: brand.id } },
    include: {
      product: { select: { name: true } },
      productSize: { select: { value: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  const totalProducts = products.length;
  const totalStock = products.reduce(
    (sum, product) => sum + product.stock,
    0
  );
  const lowStock = products.filter(
    (product) => product.stock > 0 && product.stock <= 5
  ).length;
  const outOfStock = products.filter(
    (product) => product.stock === 0
  ).length;

  const cardStyle = {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: 14,
    padding: 20,
  } as const;

  const inputStyle = {
    width: '100%',
    padding: '9px 10px',
    border: '1px solid #d1d5db',
    borderRadius: 7,
    fontSize: 13,
  } as const;

  const buttonStyle = {
    padding: '9px 13px',
    border: 0,
    borderRadius: 7,
    background: '#0f766e',
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
  } as const;

  return (
    <main style={{
      minHeight: '100vh',
      background: '#f3f6f8',
      padding: '28px 20px',
      color: '#172b3a',
    }}>
      <div style={{ maxWidth: 1250, margin: '0 auto' }}>

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 15,
          marginBottom: 25,
        }}>
          <div>
            <h1 style={{ fontSize: 27, fontWeight: 800 }}>
              Inventory Management
            </h1>
            <p style={{ color: '#64748b', marginTop: 6 }}>
              Manage product stock, sizes and stock history.
            </p>
          </div>

          <Link
            href="/admin"
            style={{
              textDecoration: 'none',
              background: '#172b3a',
              color: '#fff',
              padding: '11px 17px',
              borderRadius: 8,
              fontWeight: 600,
            }}
          >
            ← Dashboard
          </Link>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 15,
          marginBottom: 28,
        }}>
          <div style={cardStyle}>
            <p style={{ color: '#64748b', fontSize: 13 }}>Total Products</p>
            <h2 style={{ fontSize: 30, fontWeight: 800, marginTop: 8 }}>
              {totalProducts}
            </h2>
          </div>

          <div style={cardStyle}>
            <p style={{ color: '#64748b', fontSize: 13 }}>Total Stock Units</p>
            <h2 style={{ fontSize: 30, fontWeight: 800, marginTop: 8 }}>
              {totalStock}
            </h2>
          </div>

          <div style={cardStyle}>
            <p style={{ color: '#b45309', fontSize: 13 }}>Low Stock (1–5)</p>
            <h2 style={{ fontSize: 30, fontWeight: 800, color: '#b45309', marginTop: 8 }}>
              {lowStock}
            </h2>
          </div>

          <div style={cardStyle}>
            <p style={{ color: '#dc2626', fontSize: 13 }}>Out of Stock</p>
            <h2 style={{ fontSize: 30, fontWeight: 800, color: '#dc2626', marginTop: 8 }}>
              {outOfStock}
            </h2>
          </div>
        </div>

        <section style={{ ...cardStyle, marginBottom: 28 }}>
          <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 18 }}>
            Product Stock Management
          </h2>

          {products.length === 0 ? (
            <p style={{ color: '#64748b' }}>No products found.</p>
          ) : (
            <div style={{ display: 'grid', gap: 18 }}>
              {products.map((product) => (
                <div
                  key={product.id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 11,
                    padding: 16,
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    marginBottom: 14,
                  }}>
                    <div>
                      <h3 style={{ fontWeight: 800, fontSize: 16 }}>
                        {product.name}
                      </h3>
                      <p style={{ color: '#64748b', fontSize: 12, marginTop: 4 }}>
                        SKU: {product.sku || 'N/A'}
                      </p>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <p style={{ color: '#64748b', fontSize: 12 }}>
                        Total Stock
                      </p>
                      <strong style={{
                        fontSize: 23,
                        color: product.stock === 0
                          ? '#dc2626'
                          : product.stock <= 5
                            ? '#b45309'
                            : '#0f766e',
                      }}>
                        {product.stock}
                      </strong>
                    </div>
                  </div>

                  {product.sizes.length > 0 ? (
                    <div>
                      <p style={{
                        fontSize: 13,
                        fontWeight: 700,
                        marginBottom: 10,
                      }}>
                        Size-wise Stock
                      </p>

                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                        gap: 10,
                      }}>
                        {product.sizes.map((size) => (
                          <div
                            key={size.id}
                            style={{
                              background: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              borderRadius: 9,
                              padding: 12,
                            }}
                          >
                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              marginBottom: 10,
                            }}>
                              <strong>Size: {size.value}</strong>
                              <strong style={{
                                color: size.stock === 0
                                  ? '#dc2626'
                                  : size.stock <= 5
                                    ? '#b45309'
                                    : '#0f766e',
                              }}>
                                {size.stock} units
                              </strong>
                            </div>

                            <form action={updateSizeStock}>
                              <input type="hidden" name="productId" value={product.id} />
                              <input type="hidden" name="productSizeId" value={size.id} />

                              <select
                                name="operation"
                                style={{ ...inputStyle, marginBottom: 7 }}
                              >
                                <option value="ADD">Add Stock (+)</option>
                                <option value="REMOVE">Remove Stock (-)</option>
                                <option value="SET">Set Exact Stock</option>
                              </select>

                              <input
                                name="quantity"
                                type="number"
                                min="0"
                                step="1"
                                required
                                placeholder="Quantity"
                                style={{ ...inputStyle, marginBottom: 7 }}
                              />

                              <input
                                name="note"
                                type="text"
                                maxLength={250}
                                placeholder="Note (optional)"
                                style={{ ...inputStyle, marginBottom: 8 }}
                              />

                              <button type="submit" style={buttonStyle}>
                                Update Size Stock
                              </button>
                            </form>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <form
                      action={updateProductStock}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: 9,
                        alignItems: 'end',
                      }}
                    >
                      <input type="hidden" name="productId" value={product.id} />

                      <label style={{ fontSize: 12, fontWeight: 600 }}>
                        Stock Action
                        <select name="operation" style={inputStyle}>
                          <option value="ADD">Add Stock (+)</option>
                          <option value="REMOVE">Remove Stock (-)</option>
                          <option value="SET">Set Exact Stock</option>
                        </select>
                      </label>

                      <label style={{ fontSize: 12, fontWeight: 600 }}>
                        Quantity
                        <input
                          name="quantity"
                          type="number"
                          min="0"
                          step="1"
                          required
                          placeholder="Quantity"
                          style={inputStyle}
                        />
                      </label>

                      <label style={{ fontSize: 12, fontWeight: 600 }}>
                        Note (Optional)
                        <input
                          name="note"
                          type="text"
                          maxLength={250}
                          placeholder="Stock update note"
                          style={inputStyle}
                        />
                      </label>

                      <button type="submit" style={buttonStyle}>
                        Update Product Stock
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section style={cardStyle}>
          <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 16 }}>
            Recent Stock History
          </h2>

          {movements.length === 0 ? (
            <p style={{ color: '#64748b' }}>
              No stock history available yet.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: 650,
                fontSize: 13,
              }}>
                <thead>
                  <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                    {['Date', 'Product', 'Size', 'Action', 'Change', 'Previous', 'New Stock', 'Note'].map((heading) => (
                      <th key={heading} style={{ padding: 11, whiteSpace: 'nowrap' }}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {movements.map((movement) => (
                    <tr key={movement.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: 11, whiteSpace: 'nowrap' }}>
                        {new Date(movement.createdAt).toLocaleString('en-BD')}
                      </td>
                      <td style={{ padding: 11 }}>{movement.product.name}</td>
                      <td style={{ padding: 11 }}>
                        {movement.productSize?.value || '—'}
                      </td>
                      <td style={{ padding: 11 }}>{movement.type}</td>
                      <td style={{ padding: 11 }}>{movement.quantity}</td>
                      <td style={{ padding: 11 }}>{movement.previousStock}</td>
                      <td style={{ padding: 11, fontWeight: 700 }}>
                        {movement.newStock}
                      </td>
                      <td style={{ padding: 11 }}>{movement.note || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
