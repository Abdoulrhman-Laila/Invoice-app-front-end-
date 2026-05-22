import React from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveInvoiceStatusLabel } from '../features/invoices/invoiceNormalize';
import { deleteInvoice, fetchInvoicePdf, listInvoicesPaged } from '../features/invoices/invoicesRepo';
import { useI18n } from '../i18n/I18nProvider';

function statusBadgeStyle(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'paid') return styles.badgePaid;
  if (s === 'partial') return styles.badgePartial;
  if (s === 'unpaid') return styles.badgeUnpaid;
  return styles.badgeUnknown;
}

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

export function InvoicesScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [items, setItems] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [pdfRowId, setPdfRowId] = React.useState(null);

  const reload = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await listInvoicesPaged({ limit: 50, offset: 0 });
      setItems(data);
    } catch (e) {
      Alert.alert(t('common.error'), e?.message ?? t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useFocusEffect(
    React.useCallback(() => {
      reload();
    }, [reload]),
  );

  const onDelete = React.useCallback(
    (invoice) => {
      Alert.alert(
        t('invoices.deleteTitle'),
        t('invoices.deleteMsg', invoice.invoiceNo),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('common.delete'),
            style: 'destructive',
            onPress: async () => {
              await deleteInvoice(invoice.id);
              await reload();
            },
          },
        ],
      );
    },
    [reload, t],
  );

  const onPdf = React.useCallback(
    async (id) => {
      try {
        setPdfRowId(id);
        await fetchInvoicePdf(String(id));
      } catch (e) {
        Alert.alert(t('common.error'), e?.message ?? t('details.pdfError'));
      } finally {
        setPdfRowId(null);
      }
    },
    [t],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t('invoices.title')}</Text>
          <Text style={styles.subtitle}>
            {loading ? t('common.loading') : t('invoices.count', items.length)}
          </Text>
        </View>
        <PrimaryButton title={t('common.new')} onPress={() => navigation.navigate('NewInvoice')} />
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={items.length === 0 && styles.emptyContainer}
        ListEmptyComponent={
          <Text style={styles.emptyText}>{t('invoices.empty')}</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Pressable
              onPress={() =>
                navigation.navigate('InvoiceDetails', { invoiceId: item.id })
              }
              style={({ pressed }) => [styles.cardTap, pressed && { opacity: 0.85 }]}
            >
              <View style={styles.cardTitleRow}>
                <Text style={styles.cardTitle}>{item.invoiceNo}</Text>
                <View style={[styles.statusBadge, statusBadgeStyle(item.status)]}>
                  <Text style={styles.statusBadgeText}>
                    {resolveInvoiceStatusLabel(t, item.status)}
                  </Text>
                </View>
              </View>
              <Text style={styles.cardMeta}>
                {t('invoices.totalShort')}: {Number(item.totalAmount || 0).toFixed(2)} ·{' '}
                {String(item.createdAt || '').slice(0, 10)}
              </Text>
              {item.customerName ? (
                <Text style={styles.cardMeta}>{item.customerName}</Text>
              ) : null}
            </Pressable>
            <View style={styles.cardSide}>
              <PrimaryButton
                title={t('details.pdf')}
                variant="ghost"
                disabled={pdfRowId === item.id}
                onPress={() => onPdf(item.id)}
              />
              <PrimaryButton
                title={t('common.delete')}
                variant="ghost"
                onPress={() => onDelete(item)}
              />
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: '#0B1220',
  },
  title: { color: 'white', fontSize: 22, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.75)', marginTop: 8 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 10,
  },
  cardTap: { flex: 1, minWidth: 0 },
  cardSide: { justifyContent: 'center', gap: 8 },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: { color: 'white', fontSize: 16, fontWeight: '700', flexShrink: 1 },
  cardMeta: { color: 'rgba(255,255,255,0.75)', marginTop: 4, fontSize: 12 },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusBadgeText: { fontSize: 10, fontWeight: '900', color: 'rgba(255,255,255,0.92)' },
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
  btn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  btnPrimary: {
    backgroundColor: '#1D4ED8',
    borderColor: 'rgba(255,255,255,0.10)',
  },
  btnGhost: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(255,255,255,0.12)',
  },
  btnText: { fontSize: 14, fontWeight: '700' },
  btnTextPrimary: { color: 'white' },
  btnTextGhost: { color: 'rgba(255,255,255,0.85)' },
  emptyContainer: { flexGrow: 1, justifyContent: 'center', paddingBottom: 40 },
  emptyText: { color: 'rgba(255,255,255,0.6)', textAlign: 'center' },
});

