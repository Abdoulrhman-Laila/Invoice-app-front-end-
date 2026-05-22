import React from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveInvoiceStatusLabel } from '../features/invoices/invoiceNormalize';
import { createInvoicePayment, fetchInvoicePdf, getInvoiceById, listInvoicePayments } from '../features/invoices/invoicesRepo';
import { useI18n } from '../i18n/I18nProvider';

function PrimaryButton({ title, onPress, variant = 'primary', disabled }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        variant === 'primary' ? styles.btnPrimary : styles.btnGhost,
        disabled && { opacity: 0.45 },
        pressed && !disabled && { opacity: 0.85 },
      ]}
    >
      <Text
        style={[
          styles.btnText,
          variant === 'primary' ? styles.btnTextPrimary : styles.btnTextGhost,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

function statusBadgeStyle(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'paid') return styles.badgePaid;
  if (s === 'partial') return styles.badgePartial;
  if (s === 'unpaid') return styles.badgeUnpaid;
  return styles.badgeUnknown;
}

export function InvoiceDetailsScreen({ route }) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const invoiceId = route?.params?.invoiceId;
  const [invoice, setInvoice] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);

  const [payments, setPayments] = React.useState([]);
  const [paymentSummary, setPaymentSummary] = React.useState(null);
  const [paymentsLoading, setPaymentsLoading] = React.useState(true);
  const [payOpen, setPayOpen] = React.useState(false);
  const [payAmount, setPayAmount] = React.useState('');
  const [payMethod, setPayMethod] = React.useState('');

  const reloadInvoice = React.useCallback(async () => {
    const inv = await getInvoiceById(String(invoiceId));
    setInvoice(inv);
  }, [invoiceId]);

  React.useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        await reloadInvoice();
      } catch {
        if (alive) setInvoice(null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [invoiceId, reloadInvoice]);

  const reloadPayments = React.useCallback(async () => {
    setPaymentsLoading(true);
    try {
      const bundle = await listInvoicePayments(String(invoiceId));
      setPayments(bundle?.payments ?? []);
      setPaymentSummary(bundle?.summary ?? null);
    } catch (e) {
      const code = String(e?.message || 'unknown');
      const key = `details.payments.err.${code}`;
      const translated = t(key);
      const msg = translated === key ? t('common.error') : translated;
      Alert.alert(t('common.error'), msg);
    } finally {
      setPaymentsLoading(false);
    }
  }, [invoiceId, t]);

  React.useEffect(() => {
    reloadPayments();
  }, [reloadPayments]);

  const onExportPdf = React.useCallback(async () => {
    if (!invoice) return;
    try {
      setExporting(true);
      // Use route param id to avoid shape differences from API (id vs _id)
      await fetchInvoicePdf(String(invoiceId));
    } catch (e) {
      Alert.alert(t('common.error'), e?.message ?? t('details.pdfError'));
    } finally {
      setExporting(false);
    }
  }, [invoice, invoiceId, t]);

  const onAddPayment = React.useCallback(async () => {
    try {
      const trimmed = payMethod.trim();
      await createInvoicePayment(String(invoiceId), {
        amount: Number(payAmount),
        ...(trimmed ? { method: trimmed } : {}),
      });
      setPayOpen(false);
      setPayAmount('');
      setPayMethod('');
      try {
        await reloadInvoice();
      } catch {
        /* payment succeeded; header refresh is best-effort */
      }
      await reloadPayments();
    } catch (e) {
      const code = String(e?.message || 'unknown');
      const key = `details.payments.err.${code}`;
      const translated = t(key);
      const msg = translated === key ? t('common.error') : translated;
      Alert.alert(t('common.error'), msg);
    }
  }, [invoiceId, payAmount, payMethod, reloadInvoice, reloadPayments, t]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
      <View style={styles.topRow}>
        <Text style={styles.title}>{t('details.title')}</Text>
        <PrimaryButton
          title={exporting ? t('details.exporting') : t('details.pdf')}
          onPress={onExportPdf}
          disabled={loading || !invoice || exporting}
        />
      </View>

      {loading ? (
        <Text style={styles.subtitle}>{t('common.loading')}</Text>
      ) : !invoice ? (
        <Text style={styles.subtitle}>{t('details.notFound')}</Text>
      ) : (
        <>
          <View style={styles.section}>
            <View style={styles.invoiceTitleRow}>
              <Text style={styles.sectionTitle}>{invoice.invoiceNo}</Text>
              <View style={[styles.statusBadge, statusBadgeStyle(paymentSummary?.status || invoice.status)]}>
                <Text style={styles.statusBadgeText}>
                  {resolveInvoiceStatusLabel(t, paymentSummary?.status || invoice.status)}
                </Text>
              </View>
            </View>
            <Text style={styles.meta}>
              {invoice.customerNameSnapshot
                ? `${t('details.customer')}: ${invoice.customerNameSnapshot}`
                : t('details.noCustomer')}
            </Text>
            <Text style={styles.meta}>
              {t('details.date')}: {String(invoice.createdAt).slice(0, 10)}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('details.items')}</Text>
            <FlatList
              data={invoice.items || []}
              keyExtractor={(it, idx) => `${it.productId}-${idx}`}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <View style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{item.nameSnapshot}</Text>
                    <Text style={styles.itemMeta}>
                      {Number(item.unitPrice || 0).toFixed(2)} × {Number(item.qty || 0)}
                    </Text>
                  </View>
                  <Text style={styles.itemTotal}>
                    {Number(item.lineTotal || 0).toFixed(2)}
                  </Text>
                </View>
              )}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('details.totals')}</Text>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>{t('details.subtotal')}</Text>
              <Text style={styles.totalValue}>{Number(invoice.subTotal || 0).toFixed(2)}</Text>
            </View>
            {(Number(invoice.taxAmount || 0) !== 0 || Number(invoice.taxRate || 0) !== 0) && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>
                  {t('details.taxLine', Math.round(Number(invoice.taxRate || 0) * 100))}
                </Text>
                <Text style={styles.totalValue}>{Number(invoice.taxAmount || 0).toFixed(2)}</Text>
              </View>
            )}
            <View style={[styles.totalRow, { marginTop: 6 }]}>
              <Text style={[styles.totalLabel, { fontWeight: '900', color: 'white' }]}>
                {t('details.total')}
              </Text>
              <Text style={[styles.totalValue, { fontWeight: '900', color: 'white' }]}>
                {Number(invoice.total || 0).toFixed(2)}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.paymentsHeader}>
              <Text style={styles.sectionTitle}>{t('details.payments.title')}</Text>
              <PrimaryButton title={t('details.payments.add')} variant="ghost" onPress={() => setPayOpen(true)} />
            </View>
            {paymentSummary && !paymentsLoading ? (
              <View style={styles.paymentSummaryBox}>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>{t('details.payments.summaryPaid')}</Text>
                  <Text style={styles.totalValue}>{Number(paymentSummary.paidTotal || 0).toFixed(2)}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>{t('details.payments.summaryRemaining')}</Text>
                  <Text style={styles.totalValue}>{Number(paymentSummary.remaining || 0).toFixed(2)}</Text>
                </View>
              </View>
            ) : null}
            {paymentsLoading ? (
              <Text style={styles.meta}>{t('common.loading')}</Text>
            ) : payments.length === 0 ? (
              <Text style={styles.meta}>{t('details.payments.empty')}</Text>
            ) : (
              <FlatList
                data={payments}
                keyExtractor={(p, idx) => String(p?.id ?? `${idx}`)}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <View style={styles.paymentRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName}>
                        {String(item?.method ?? '-')}
                      </Text>
                      <Text style={styles.itemMeta}>{String(item?.paidAt ?? '').slice(0, 10)}</Text>
                    </View>
                    <Text style={styles.itemTotal}>{Number(item?.amount || 0).toFixed(2)}</Text>
                  </View>
                )}
              />
            )}
          </View>
        </>
      )}

      <Modal visible={payOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.modalTitle}>{t('details.payments.addTitle')}</Text>

            <Text style={styles.fieldLabel}>{t('details.payments.amount')}</Text>
            <TextInput
              value={payAmount}
              onChangeText={setPayAmount}
              placeholder="100"
              placeholderTextColor="rgba(255,255,255,0.35)"
              keyboardType="numeric"
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>{t('details.payments.method')}</Text>
            <TextInput
              value={payMethod}
              onChangeText={setPayMethod}
              placeholder={t('details.payments.methodPh')}
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={styles.input}
            />

            <View style={styles.actions}>
              <PrimaryButton title={t('common.cancel')} variant="ghost" onPress={() => setPayOpen(false)} />
              <View style={{ width: 10 }} />
              <PrimaryButton title={t('common.save')} onPress={onAddPayment} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, backgroundColor: '#0B1220' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  title: { color: 'white', fontSize: 22, fontWeight: '800', flex: 1 },
  subtitle: { color: 'rgba(255,255,255,0.75)' },
  section: {
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  sectionTitle: { color: 'white', fontSize: 14, fontWeight: '900', marginBottom: 6 },
  invoiceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusBadgeText: { fontSize: 11, fontWeight: '900', color: 'rgba(255,255,255,0.92)' },
  badgeUnpaid: {
    backgroundColor: 'rgba(245,158,11,0.15)',
    borderColor: 'rgba(245,158,11,0.35)',
  },
  badgePartial: {
    backgroundColor: 'rgba(59,130,246,0.15)',
    borderColor: 'rgba(59,130,246,0.35)',
  },
  badgePaid: {
    backgroundColor: 'rgba(34,197,94,0.15)',
    borderColor: 'rgba(34,197,94,0.35)',
  },
  badgeUnknown: {
    backgroundColor: 'rgba(148,163,184,0.15)',
    borderColor: 'rgba(148,163,184,0.35)',
  },
  meta: { color: 'rgba(255,255,255,0.75)', marginTop: 2, fontSize: 12 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  itemName: { color: 'white', fontWeight: '800' },
  itemMeta: { color: 'rgba(255,255,255,0.65)', fontSize: 12, marginTop: 2 },
  itemTotal: { color: 'rgba(255,255,255,0.9)', fontWeight: '900' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  totalLabel: { color: 'rgba(255,255,255,0.75)' },
  totalValue: { color: 'rgba(255,255,255,0.9)' },
  btn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  btnPrimary: { backgroundColor: '#1D4ED8', borderColor: 'rgba(255,255,255,0.10)' },
  btnGhost: { backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.12)' },
  btnText: { fontSize: 14, fontWeight: '800' },
  btnTextPrimary: { color: 'white' },
  btnTextGhost: { color: 'rgba(255,255,255,0.85)' },
  paymentsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  paymentSummaryBox: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginBottom: 8,
    gap: 4,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: '#0B1220',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  modalTitle: { color: 'white', fontSize: 18, fontWeight: '900', marginBottom: 10 },
  fieldLabel: { color: 'rgba(255,255,255,0.75)', marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: 'white',
  },
  actions: { flexDirection: 'row', marginTop: 16 },
});

