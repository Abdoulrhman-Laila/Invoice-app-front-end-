import React from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  updateProduct,
} from '../features/products/productsRepo';
import { useI18n } from '../i18n/I18nProvider';

function PrimaryButton({ title, onPress, variant = 'primary', disabled }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        variant === 'primary' ? styles.btnPrimary : styles.btnGhost,
        disabled ? { opacity: 0.55 } : pressed && { opacity: 0.85 },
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

export function ProductsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [items, setItems] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [deletingId, setDeletingId] = React.useState(null);

  const [addOpen, setAddOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState(null);
  const [name, setName] = React.useState('');
  const [price, setPrice] = React.useState('');
  const [stockQty, setStockQty] = React.useState('');

  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [detailsLoading, setDetailsLoading] = React.useState(false);
  const [detailsItem, setDetailsItem] = React.useState(null);
  const [detailsError, setDetailsError] = React.useState('');

  const reload = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await listProducts();
      setItems(data);
    } catch (e) {
      const code = String(e?.message || 'unknown');
      const key = `products.err.${code}`;
      const translated = t(key);
      const msg = translated === key ? t('common.error') : translated;
      Alert.alert(t('common.error'), msg);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useFocusEffect(
    React.useCallback(() => {
      reload();
    }, [reload]),
  );

  const openAdd = React.useCallback(() => {
    setEditingId(null);
    setName('');
    setPrice('');
    setStockQty('');
    setAddOpen(true);
  }, []);

  const openEdit = React.useCallback((product) => {
    setEditingId(product.id);
    setName(product.name ?? '');
    setPrice(product.price != null ? String(product.price) : '');
    setStockQty(product.stockQty != null ? String(product.stockQty) : '');
    setAddOpen(true);
  }, []);

  const closeModal = React.useCallback(() => {
    setAddOpen(false);
  }, []);

  const onSave = React.useCallback(async () => {
    try {
      if (editingId) {
        await updateProduct(editingId, {
          name,
          price: price === '' ? 0 : Number(price),
          stockQty: stockQty === '' ? 0 : Number(stockQty),
        });
      } else {
        await createProduct({
          name,
          price: price === '' ? 0 : Number(price),
          stockQty: stockQty === '' ? 0 : Number(stockQty),
        });
      }
      setAddOpen(false);
      await reload();
    } catch (e) {
      const code = String(e?.message || 'unknown');
      const key = `products.err.${code}`;
      const translated = t(key);
      const msg = translated === key ? t('common.error') : translated;
      Alert.alert(t('common.error'), msg);
    }
  }, [editingId, name, price, reload, stockQty, t]);

  const onDelete = React.useCallback(
    (product) => {
      const runDelete = async () => {
        setDeletingId(product.id);
        try {
          await deleteProduct(product.id);
          await reload();
        } catch (e) {
          const code = String(e?.message || 'unknown');
          const key = `products.err.${code}`;
          const translated = t(key);
          const msg = translated === key ? t('common.error') : translated;
          Alert.alert(t('common.error'), msg);
        } finally {
          setDeletingId(null);
        }
      };

      if (Platform.OS === 'web') {
        const ok =
          typeof globalThis?.confirm === 'function'
            ? globalThis.confirm(t('products.deleteMsg', product.name))
            : true;
        if (ok) runDelete();
        return;
      }

      Alert.alert(t('products.deleteTitle'), t('products.deleteMsg', product.name), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.delete'), style: 'destructive', onPress: runDelete },
      ]);
    },
    [reload, t],
  );

  const openDetails = React.useCallback(
    async (product) => {
      setDetailsOpen(true);
      setDetailsLoading(true);
      setDetailsItem(null);
      setDetailsError('');
      try {
        const p = await getProductById(product.id);
        if (!p) {
          setDetailsError(t('products.err.not_found'));
        } else {
          setDetailsItem(p);
        }
      } catch (e) {
        const code = String(e?.message || 'unknown');
        const key = `products.err.${code}`;
        const translated = t(key);
        const msg = translated === key ? t('common.error') : translated;
        setDetailsError(msg);
      } finally {
        setDetailsLoading(false);
      }
    },
    [t],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t('products.title')}</Text>
          <Text style={styles.subtitle}>
            {loading ? t('common.loading') : t('products.count', items.length)}
          </Text>
        </View>
        <PrimaryButton title={t('common.add')} onPress={openAdd} />
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={items.length === 0 && styles.emptyContainer}
        ListEmptyComponent={
          <Text style={styles.emptyText}>{t('products.empty')}</Text>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => openDetails(item)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardMeta}>
                {t('products.price')}: {Number(item.price || 0).toFixed(2)} | {t('products.stock')}:{' '}
                {Number(item.stockQty || 0)}
              </Text>
            </View>
            <View style={styles.cardActions}>
              <PrimaryButton
                title={t('common.edit')}
                variant="ghost"
                onPress={() => openEdit(item)}
              />
              <View style={{ width: 10 }} />
              <PrimaryButton
                title={t('common.delete')}
                variant="ghost"
                onPress={() => onDelete(item)}
                disabled={deletingId === item.id}
              />
            </View>
          </Pressable>
        )}
      />

      <Modal visible={addOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.modalTitle}>
              {editingId ? t('products.editTitle') : t('products.addTitle')}
            </Text>

            <Text style={styles.fieldLabel}>{t('products.name')}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('products.namePh')}
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={styles.input}
              autoCapitalize="words"
            />

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>{t('products.price')}</Text>
                <TextInput
                  value={price}
                  onChangeText={setPrice}
                  placeholder="0"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={styles.input}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ width: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>{t('products.stock')}</Text>
                <TextInput
                  value={stockQty}
                  onChangeText={setStockQty}
                  placeholder="0"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={styles.input}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.actions}>
              <PrimaryButton title={t('common.cancel')} variant="ghost" onPress={closeModal} />
              <View style={{ width: 10 }} />
              <PrimaryButton title={t('common.save')} onPress={onSave} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={detailsOpen} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.modalTitle}>{t('products.detailsTitle')}</Text>

            {detailsLoading ? (
              <Text style={styles.detailsMuted}>{t('common.loading')}</Text>
            ) : detailsError ? (
              <Text style={styles.detailsError}>{detailsError}</Text>
            ) : detailsItem ? (
              <View style={{ gap: 10 }}>
                <View style={styles.kvRow}>
                  <Text style={styles.kvKey}>{t('products.id')}</Text>
                  <Text style={styles.kvVal}>{detailsItem.id}</Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={styles.kvKey}>{t('products.name')}</Text>
                  <Text style={styles.kvVal}>{detailsItem.name}</Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={styles.kvKey}>{t('products.price')}</Text>
                  <Text style={styles.kvVal}>{Number(detailsItem.price || 0).toFixed(2)}</Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={styles.kvKey}>{t('products.stock')}</Text>
                  <Text style={styles.kvVal}>{Number(detailsItem.stockQty || 0)}</Text>
                </View>
              </View>
            ) : null}

            <View style={[styles.actions, { marginTop: 14 }]}>
              <PrimaryButton
                title={t('common.close')}
                variant="ghost"
                onPress={() => setDetailsOpen(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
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
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 10,
  },
  cardTitle: { color: 'white', fontSize: 16, fontWeight: '700' },
  cardMeta: { color: 'rgba(255,255,255,0.75)', marginTop: 4, fontSize: 12 },
  cardActions: { flexDirection: 'row', alignItems: 'center' },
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#0B1220',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  modalTitle: { color: 'white', fontSize: 18, fontWeight: '800', marginBottom: 10 },
  fieldLabel: { color: 'rgba(255,255,255,0.75)', marginTop: 10, marginBottom: 6 },
  detailsMuted: { color: 'rgba(255,255,255,0.70)', marginTop: 6 },
  detailsError: { color: '#FCA5A5', fontWeight: '900', marginTop: 6, lineHeight: 18 },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  kvKey: { color: 'rgba(255,255,255,0.70)' },
  kvVal: { color: 'white', fontWeight: '900', maxWidth: '70%' },
  input: {
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: 'white',
  },
  row: { flexDirection: 'row' },
  actions: { flexDirection: 'row', marginTop: 16 },
});

