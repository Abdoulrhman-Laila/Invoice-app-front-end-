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
  createCustomer,
  deleteCustomer,
  listCustomers,
  updateCustomer,
} from '../features/customers/customersRepo';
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

export function CustomersScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [items, setItems] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [deletingId, setDeletingId] = React.useState(null);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState(null);

  const [name, setName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [address, setAddress] = React.useState('');
  const [notes, setNotes] = React.useState(''); // kept for UI, not sent to API yet

  const reload = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await listCustomers();
      setItems(data);
    } catch (e) {
      const code = String(e?.message || 'unknown');
      const key = `customers.err.${code}`;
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
    setPhone('');
    setEmail('');
    setAddress('');
    setNotes('');
    setModalOpen(true);
  }, []);

  const openEdit = React.useCallback((customer) => {
    setEditingId(customer.id);
    setName(customer.name ?? '');
    setPhone(customer.phone ?? '');
    setEmail(customer.email ?? '');
    setAddress(customer.address ?? '');
    setNotes(customer.notes ?? '');
    setModalOpen(true);
  }, []);

  const closeModal = React.useCallback(() => {
    setModalOpen(false);
  }, []);

  const onSave = React.useCallback(async () => {
    try {
      const payload = {
        name,
        phone: phone.trim() ? phone : undefined,
        email: email.trim() ? email : undefined,
        address: address.trim() ? address : undefined,
      };

      if (editingId) {
        await updateCustomer(editingId, payload);
      } else {
        await createCustomer(payload);
      }

      setModalOpen(false);
      await reload();
    } catch (e) {
      const code = String(e?.message || 'unknown');
      const key = `customers.err.${code}`;
      const translated = t(key);
      const msg = translated === key ? t('common.error') : translated;
      Alert.alert(t('common.error'), msg);
    }
  }, [address, editingId, email, name, phone, reload, t]);

  const onDelete = React.useCallback(
    (customer) => {
      const runDelete = async () => {
        setDeletingId(customer.id);
        try {
          await deleteCustomer(customer.id);
          await reload();
        } catch (e) {
          const code = String(e?.message || 'unknown');
          const key = `customers.err.${code}`;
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
            ? globalThis.confirm(t('customers.deleteMsg', customer.name))
            : true;
        if (ok) runDelete();
        return;
      }

      Alert.alert(t('customers.deleteTitle'), t('customers.deleteMsg', customer.name), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.delete'), style: 'destructive', onPress: runDelete },
      ]);
    },
    [reload, t],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t('customers.title')}</Text>
          <Text style={styles.subtitle}>
            {loading ? t('common.loading') : t('customers.count', items.length)}
          </Text>
        </View>
        <PrimaryButton title={t('common.add')} onPress={openAdd} />
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={items.length === 0 && styles.emptyContainer}
        ListEmptyComponent={
          <Text style={styles.emptyText}>{t('customers.empty')}</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardMeta}>
                {(item.phone
                  ? `${t('customers.phone')}: ${item.phone}`
                  : t('customers.noPhone')) + (item.email ? ` | ${t('customers.email')}: ${item.email}` : '')}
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
          </View>
        )}
      />

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.modalTitle}>
              {editingId ? t('customers.editTitle') : t('customers.addTitle')}
            </Text>

            <Text style={styles.fieldLabel}>{t('customers.name')}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('customers.namePh')}
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={styles.input}
              autoCapitalize="words"
            />

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>{t('customers.phone')}</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder={t('customers.phonePh')}
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={styles.input}
                  keyboardType="phone-pad"
                />
              </View>
              <View style={{ width: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>{t('customers.email')}</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t('customers.emailPh')}
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={styles.input}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <Text style={styles.fieldLabel}>{t('customers.address')}</Text>
            <TextInput
              value={address}
              onChangeText={setAddress}
              placeholder={t('customers.optional')}
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={styles.input}
            />

            {/* Notes not supported by API yet */}

            <View style={styles.actions}>
              <PrimaryButton title={t('common.cancel')} variant="ghost" onPress={closeModal} />
              <View style={{ width: 10 }} />
              <PrimaryButton title={t('common.save')} onPress={onSave} />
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

