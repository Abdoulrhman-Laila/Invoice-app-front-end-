/** Normalize backend invoice JSON → stable UI shape */

export function resolveInvoiceStatusLabel(t, status) {
  const raw = String(status || 'unknown');
  const key = `invoices.status.${raw}`;
  const translated = t(key);
  return translated === key ? t('invoices.status.unknown') : translated;
}

export function normalizeInvoiceListRow(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = raw.id ?? raw._id;
  if (id == null) return null;
  return {
    id: String(id),
    invoiceNo: raw.invoice_number ?? raw.invoiceNo ?? '',
    totalAmount: Number(raw.total_amount ?? raw.total ?? 0),
    status: raw.status ?? 'unpaid',
    createdAt: raw.created_at ?? raw.createdAt ?? '',
    customerName: raw.customer_name ?? raw.customer?.name ?? '',
  };
}

export function normalizeInvoiceDetail(data) {
  const inv = data?.invoice ?? data;
  const itemsRaw = Array.isArray(data?.items)
    ? data.items
    : Array.isArray(inv?.items)
      ? inv.items
      : [];

  const id = inv?.id ?? inv?._id;
  if (id == null) return null;

  const items = itemsRaw.map((it, idx) => {
    const qty = Number(it.quantity ?? it.qty ?? 0);
    const unitPrice = Number(it.price ?? it.unit_price ?? 0);
    const lineTotal = Number(
      it.total ?? it.line_total ?? (Number.isFinite(unitPrice) && Number.isFinite(qty) ? unitPrice * qty : 0),
    );
    const pid = it.product_id ?? it.productId ?? idx;
    const name =
      it.product_name ?? it.name ?? it.nameSnapshot ?? `Product #${pid}`;
    return {
      productId: String(pid),
      nameSnapshot: String(name),
      unitPrice,
      qty,
      lineTotal,
    };
  });

  const subTotal = items.reduce((s, it) => s + it.lineTotal, 0);
  const total = Number(inv.total_amount ?? inv.total ?? subTotal);

  return {
    id: String(id),
    invoiceNo: inv.invoice_number ?? inv.invoiceNo ?? '',
    customerNameSnapshot:
      inv.customer_name ?? inv.customer?.name ?? '',
    customerId: inv.customer_id ?? inv.customerId,
    shopId: inv.shop_id,
    status: inv.status ?? 'unpaid',
    createdAt: inv.created_at ?? inv.createdAt ?? '',
    items,
    subTotal,
    taxRate: Number(inv.tax_rate ?? inv.taxRate ?? 0),
    taxAmount: Number(inv.tax_amount ?? inv.taxAmount ?? 0),
    total,
    paidTotal:
      inv.paid_total != null ? Number(inv.paid_total) : undefined,
    remaining: inv.remaining != null ? Number(inv.remaining) : undefined,
  };
}

export function normalizePaymentsApiResponse(data) {
  if (Array.isArray(data)) {
    return normalizePaymentsApiResponse({ payments: data });
  }
  const paymentsRaw = Array.isArray(data?.payments) ? data.payments : [];
  const payments = paymentsRaw.map((p, idx) => ({
    id: p?.id ?? idx,
    amount: Number(p?.amount ?? 0),
    method: p?.method != null ? String(p.method) : '',
    paidAt: p?.paid_at ?? p?.paidAt ?? '',
  }));

  const inv = data?.invoice ?? {};
  const summary = {
    totalAmount: Number(inv.total_amount ?? data?.invoice?.total_amount ?? 0),
    paidTotal: Number(data?.paid_total ?? 0),
    remaining: Number(data?.remaining ?? 0),
    status: inv.status ?? data?.invoice?.status ?? '',
  };

  return { payments, summary };
}
