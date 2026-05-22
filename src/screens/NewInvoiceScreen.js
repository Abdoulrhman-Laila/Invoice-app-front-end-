import React from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { listCustomers } from '../features/customers/customersRepo';
import { listProducts } from '../features/products/productsRepo';
import { computeTotals, createInvoice } from '../features/invoices/invoicesRepo';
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

function toQty(text) {
  const n = Number(text);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.floor(n));
}

function clampQty(qty, maxStock) {
  const max = Math.max(0, Math.floor(Number(maxStock || 0)));
  if (!Number.isFinite(max)) return 0;
  return Math.min(Math.max(0, qty), max);
}

export function NewInvoiceScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [customers, setCustomers] = React.useState([]);
  const [products, setProducts] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  const [customerPickerOpen, setCustomerPickerOpen] = React.useState(false);
  const [selectedCustomer, setSelectedCustomer] = React.useState(null);

  const [taxRate, setTaxRate] = React.useState('0');

  // { [productId]: qty }
  const [qtyById, setQtyById] = React.useState({});
  const [saving, setSaving] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [c, p] = await Promise.all([listCustomers(), listProducts()]);
      setCustomers(c);
      setProducts(p);
      // Clear draft quantities when reopening so counts match latest stock.
      setQtyById({});
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const items = React.useMemo(() => {
    const result = [];
    for (const p of products) {
      const qty = qtyById[p.id] ?? 0;
      if (qty > 0) {
        const unitPrice = Number(p.price || 0);
        result.push({
          productId: p.id,
          qty,
          unitPrice,
        });
      }
    }
    return result;
  }, [products, qtyById]);

  const totals = React.useMemo(() => {
    const computedItems = items.map((it) => ({
      ...it,
      lineTotal: Number(it.unitPrice || 0) * Number(it.qty || 0),
    }));
    return computeTotals(computedItems, Number(taxRate || 0) / 100);
  }, [items, taxRate]);

  const setQty = React.useCallback((productId, nextQty, maxStock) => {
    const capped = clampQty(nextQty, maxStock);
    setQtyById((prev) => {
      const next = { ...prev };
      if (!capped) {
        delete next[productId];
      } else {
        next[productId] = capped;
      }
      return next;
    });
  }, []);

  const onSave = React.useCallback(async () => {
    if (items.length === 0) {
      Alert.alert(t('common.error'), t('newInvoice.missingItems'));
      return;
    }

    try {
      setSaving(true);
      for (const it of items) {
        const p = products.find((x) => x.id === it.productId);
        const max = Math.max(0, Math.floor(Number(p?.stockQty || 0)));
        if (it.qty > max) {
          Alert.alert(
            t('newInvoice.notEnough'),
            t('newInvoice.notEnoughMsg', p?.name ?? '—', max),
          );
          return;
        }
      }
      await createInvoice({
        customerId: selectedCustomer?.id,
        items: items.map((it) => ({
          productId: it.productId,
          quantity: it.qty,
          price: it.unitPrice,
        })),
      });
      navigation.goBack();
    } catch (e) {
      Alert.alert(t('common.error'), e?.message ?? t('common.error'));
    } finally {
      setSaving(false);
    }
  }, [items, navigation, products, selectedCustomer, t, taxRate]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t('newInvoice.title')}</Text>
          <Text style={styles.subtitle}>
            {loading ? t('common.loading') : t('newInvoice.subtitle')}
          </Text>
        </View>
        <PrimaryButton title={t('common.save')} onPress={onSave} disabled={saving || loading} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('newInvoice.customer')}</Text>
          <Pressable
            onPress={() => setCustomerPickerOpen(true)}
            style={({ pressed }) => [styles.picker, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.pickerText}>
              {selectedCustomer ? selectedCustomer.name : t('newInvoice.customerPick')}
            </Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('newInvoice.taxPct')}</Text>
          <TextInput
            value={taxRate}
            onChangeText={setTaxRate}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={styles.input}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('newInvoice.products')}</Text>
          {products.length === 0 ? (
            <Text style={styles.helperText}>{t('newInvoice.noProducts')}</Text>
          ) : (
            <FlatList
              data={products}
              keyExtractor={(p) => p.id}
              scrollEnabled={false}
              renderItem={({ item }) => {
                const stock = Math.max(0, Math.floor(Number(item.stockQty || 0)));
                const qty = qtyById[item.id] ?? 0;
                return (
                  <View style={styles.productRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.productName}>{item.name}</Text>
                      <Text style={styles.productMeta}>
                        {t('newInvoice.priceShort')}: {Number(item.price || 0).toFixed(2)} | {t('newInvoice.stockShort')}:{' '}
                        {stock}
                      </Text>
                    </View>
                    <TextInput
                      value={qty ? String(qty) : ''}
                      onChangeText={(txt) => setQty(item.id, toQty(txt), stock)}
                      placeholder="0"
                      placeholderTextColor="rgba(255,255,255,0.35)"
                      keyboardType="numeric"
                      style={styles.qtyInput}
                    />
                  </View>
                );
              }}
            />
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('newInvoice.totals')}</Text>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{t('newInvoice.subtotal')}</Text>
            <Text style={styles.totalValue}>{Number(totals.subTotal).toFixed(2)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{t('newInvoice.taxLine')}</Text>
            <Text style={styles.totalValue}>{Number(totals.taxAmount).toFixed(2)}</Text>
          </View>
          <View style={[styles.totalRow, { marginTop: 6 }]}>
            <Text style={[styles.totalLabel, { fontWeight: '800', color: 'white' }]}>
              {t('newInvoice.total')}
            </Text>
            <Text style={[styles.totalValue, { fontWeight: '800', color: 'white' }]}>
              {Number(totals.total).toFixed(2)}
            </Text>
          </View>
        </View>
      </ScrollView>

      <Modal visible={customerPickerOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('newInvoice.selectCustomer')}</Text>
              <PrimaryButton
                title={t('common.close')}
                variant="ghost"
                onPress={() => setCustomerPickerOpen(false)}
              />
            </View>

            {customers.length === 0 ? (
              <Text style={styles.helperText}>{t('newInvoice.noCustomerList')}</Text>
            ) : (
              <FlatList
                data={customers}
                keyExtractor={(c) => c.id}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => {
                      setSelectedCustomer(item);
                      setCustomerPickerOpen(false);
                    }}
                    style={({ pressed }) => [styles.customerRow, pressed && { opacity: 0.85 }]}
                  >
                    <Text style={styles.customerName}>{item.name}</Text>
                    <Text style={styles.customerMeta}>
                      {item.phone ? item.phone : '—'}
                    </Text>
                  </Pressable>
                )}
              />
            )}

            <View style={{ marginTop: 10 }}>
              <PrimaryButton
                title={t('newInvoice.noCustomer')}
                variant="ghost"
                onPress={() => {
                  setSelectedCustomer(null);
                  setCustomerPickerOpen(false);
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, backgroundColor: '#0B1220' },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  title: { color: 'white', fontSize: 22, fontWeight: '800' },
  subtitle: { color: 'rgba(255,255,255,0.75)', marginTop: 4, fontSize: 12 },
  section: {
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
  },
  sectionTitle: { color: 'white', fontSize: 14, fontWeight: '800', marginBottom: 8 },
  helperText: { color: 'rgba(255,255,255,0.65)' },
  picker: {
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  pickerText: { color: 'rgba(255,255,255,0.9)', fontWeight: '700' },
  input: {
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: 'white',
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  productName: { color: 'white', fontSize: 14, fontWeight: '800' },
  productMeta: { color: 'rgba(255,255,255,0.65)', fontSize: 12, marginTop: 2 },
  qtyInput: {
    width: 72,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    color: 'white',
    fontWeight: '800',
  },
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#0B1220',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    maxHeight: '70%',
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  modalTitle: { color: 'white', fontSize: 16, fontWeight: '900', flex: 1 },
  customerRow: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  customerName: { color: 'white', fontWeight: '800' },
  customerMeta: { color: 'rgba(255,255,255,0.65)', marginTop: 4, fontSize: 12 },
});

