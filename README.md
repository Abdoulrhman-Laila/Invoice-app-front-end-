<div align="center">

# 📄 Invoice App

**تطبيق فواتير متعدد المنصات (Expo) — عربي/إنجليزي مع دعم RTL**

[![Expo](https://img.shields.io/badge/Expo-~54.0-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![React Native](https://img.shields.io/badge/React%20Native-0.81-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactnative.dev/)
[![React](https://img.shields.io/badge/React-19.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20iOS%20%7C%20Web-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://expo.dev/)
[![License](https://img.shields.io/badge/License-Private-lightgrey?style=for-the-badge)](./LICENSE)

[الميزات](#-الميزات) •
[التثبيت](#-التثبيت-والتشغيل) •
[الـ API](#-تكامل-الـ-api) •
[هيكل المشروع](#-هيكل-المشروع) •
[English](#-english)

</div>

---

## 📌 نبذة

**Invoice App** واجهة موبايل/ويب لإدارة **العملاء**، **المنتجات**، **الفواتير**، **المدفوعات**، وتصدير **PDF** — متصلة بخادم REST عبر **Bearer Token** بعد تسجيل الدخول.

| | |
|---|---|
| 🔐 **المصادقة** | تسجيل / دخول / خروج — جلسة محفوظة في `AsyncStorage` |
| 🌐 **اللغات** | العربية (RTL) والإنجليزية (LTR) |
| 📱 **المنصات** | Android · iOS · Web (Expo) |

---

## ✨ الميزات

| القسم | الوصف |
|--------|--------|
| 🔑 **المصادقة** | `POST /api/auth/register` · `POST /api/auth/login` |
| 👥 **العملاء** | قائمة · إضافة · تعديل · حذف |
| 📦 **المنتجات** | CRUD + عرض تفاصيل المنتج |
| 🧾 **الفواتير** | إنشاء فاتورة (عميل + بنود) · قائمة · تفاصيل · حذف |
| 💳 **المدفوعات** | إضافة دفعة · عرض المدفوع/المتبقي · حالات `unpaid` / `partial` / `paid` |
| 📑 **PDF** | تحميل/مشاركة فاتورة PDF مع `Authorization` |
| ⚙️ **الإعدادات** | تبديل اللغة والاتجاه |

---

## 🛠️ التقنيات

<p>
  <img src="https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/React%20Navigation-7-6C63FF?logo=react&logoColor=white" alt="Navigation" />
  <img src="https://img.shields.io/badge/AsyncStorage-2.2-43853D?logo=react&logoColor=white" alt="AsyncStorage" />
  <img src="https://img.shields.io/badge/Expo%20File%20System-PDF-000020?logo=expo&logoColor=white" alt="File System" />
  <img src="https://img.shields.io/badge/Ionicons%20%2B%20MCI-Icons-007ACC?logo=ionic&logoColor=white" alt="Icons" />
</p>

- **Expo** ~54 · **React Native** 0.81 · **React** 19  
- **React Navigation** (Tabs + Stack)  
- **@expo/vector-icons** — `Ionicons` · `MaterialCommunityIcons`  
- **AsyncStorage** — الجلسة والإعدادات  
- **expo-file-system** + **expo-sharing** — PDF على الجهاز  

---

## 📋 المتطلبات

- [Node.js](https://nodejs.org/) **18+** (يُفضّل LTS)
- [npm](https://www.npmjs.com/) أو [yarn](https://yarnpkg.com/)
- [Expo Go](https://expo.dev/go) (للتجربة على الجوال) أو محاكي Android/iOS
- خادم **REST API** يعمل (افتراضيًا `http://localhost:3000`)

---

## 🚀 التثبيت والتشغيل

```bash
# 1) استنساخ المستودع
git clone https://github.com/YOUR_USERNAME/invoice-app.git
cd invoice-app

# 2) تثبيت الاعتماديات
npm install

# 3) ضبط عنوان الـ API (انظر القسم التالي)
# أنشئ ملف .env في جذر المشروع

# 4) تشغيل Expo
npx expo start
```

| أمر | الوظيفة |
|-----|---------|
| `npm start` | تشغيل Expo (QR + محاكي) |
| `npm run android` | Android |
| `npm run ios` | iOS |
| `npm run web` | متصفح |

> 💡 للتجربة على جهاز حقيقي: استخدم IP الشبكة بدل `localhost` في متغير البيئة.

---

## 🔧 متغيرات البيئة

أنشئ ملف **`.env`** في مجلد `invoice-app`:

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.10:3000
```

| المتغير | الوصف |
|---------|--------|
| `EXPO_PUBLIC_API_BASE_URL` | عنوان الخادم (بدون `/` في النهاية) |
| `REACT_APP_API_BASE_URL` | بديل مدعوم في `client.js` |

بعد تغيير `.env` أعد التشغيل:

```bash
npx expo start --clear
```

---

## 🔌 تكامل الـ API

جميع الطلبات المحمية ترسل:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

### 🔑 المصادقة

| Method | Endpoint | Body |
|--------|----------|------|
| `POST` | `/api/auth/register` | `{ email, password, ... }` |
| `POST` | `/api/auth/login` | `{ email, password }` |

### 👥 العملاء · 📦 المنتجات

| Method | Endpoint |
|--------|----------|
| `GET` / `POST` | `/api/customers` |
| `GET` / `PATCH` / `DELETE` | `/api/customers/:id` |
| `GET` / `POST` | `/api/products` |
| `GET` / `PATCH` / `DELETE` | `/api/products/:id` |

### 🧾 الفواتير

| Method | Endpoint | ملاحظات |
|--------|----------|---------|
| `GET` | `/api/invoices?limit=50&offset=0` | `{ invoices, limit, offset }` |
| `POST` | `/api/invoices` | `{ customerId, items: [{ productId, quantity, price }] }` |
| `GET` | `/api/invoices/:id` | تفاصيل + بنود |
| `DELETE` | `/api/invoices/:id` | |
| `GET` | `/api/invoices/:id/pdf` | ملف PDF (ثنائي) |

### 💳 المدفوعات

| Method | Endpoint | Body |
|--------|----------|------|
| `GET` | `/api/invoices/:id/payments` | `{ payments, paid_total, remaining }` |
| `POST` | `/api/invoices/:id/payments` | `{ amount, method?, paidAt? }` |

> ⚠️ **اسم العميل في التفاصيل:** الواجهة تعرض الاسم إذا أرجع الخادم `customer_name` أو `customer.name` ضمن استجابة `GET /api/invoices/:id`. إذا وُجد `customer_id` فقط بدون اسم، تظهر «بدون عميل» حتى يُوسَّع الـ API أو يُجلب العميل من `/api/customers/:id`.

---

## 📁 هيكل المشروع

```
invoice-app/
├── App.js                 # Auth + i18n + Navigation
├── app.json
├── assets/
└── src/
    ├── api/
    │   └── client.js      # fetch + Bearer + timeout
    ├── features/
    │   ├── auth/          # تسجيل الدخول والجلسة
    │   ├── customers/
    │   ├── products/
    │   └── invoices/      # API + normalize + PDF
    ├── i18n/              # strings (ar / en)
    ├── navigation/
    │   └── AppRouter.js   # Tabs + Stack + أيقونات
    ├── screens/
    └── storage/
```

---

## 🗺️ التنقل (Navigation)

```mermaid
flowchart TB
  subgraph auth [غير مسجل]
    Login[Login]
    Register[Register]
  end
  subgraph app [مسجل]
    Home[Home]
    Invoices[Invoices]
    Customers[Customers]
    Products[Products]
    Settings[Settings]
    NewInvoice[New Invoice]
    Details[Invoice Details]
  end
  Login --> app
  Register --> app
  Invoices --> NewInvoice
  Invoices --> Details
```

---

## 🌍 اللغة والاتجاه

- الملف: `src/i18n/strings.js` — مفاتيح عربية وإنجليزية  
- التبديل من **الإعدادات**  
- RTL عبر `src/utils/rtl.js` و`I18nProvider`

---

## 📸 لقطات الشاشة

<!-- أضف صورك هنا بعد الرفع على GitHub -->
<!-- ![Home](./docs/screenshots/home.png) -->
<!-- ![Invoices](./docs/screenshots/invoices.png) -->

> 📎 ضع الصور في `docs/screenshots/` ثم أزل التعليق عن أسطر الصور أعلاه.

---

## 🐛 استكشاف الأخطاء

| المشكلة | الحل المقترح |
|---------|----------------|
| `network_error` / `timeout` | تحقق من `EXPO_PUBLIC_API_BASE_URL` والشبكة |
| `unauthorized` | سجّل الدخول من جديد |
| PDF لا يفتح على الويب | يُفتح عبر Blob + Bearer (مدمج في التطبيق) |
| `localhost` على الجوال | استخدم IP الحاسوب على نفس الـ Wi‑Fi |

---

## 🤝 المساهمة

1. Fork المستودع  
2. أنشئ فرعًا: `git checkout -b feature/my-feature`  
3. Commit + Push  
4. افتح **Pull Request**

---

## 📄 الترخيص

هذا المشروع **خاص** (`private: true` في `package.json`). حدّث هذا القسم إذا نشرته بترخيص مفتوح.

---

## 🌐 English

**Invoice App** is an Expo/React Native client for invoice management with JWT auth, bilingual UI (AR/EN, RTL), customers/products CRUD, invoices with line items, partial payments, and PDF export.

**Quick start:** `npm install` → set `EXPO_PUBLIC_API_BASE_URL` in `.env` → `npx expo start`.

---

<div align="center">

**صُنع بـ ❤️ باستخدام Expo و React Native**

⭐ إذا أعجبك المشروع، لا تنسَ النجمة على GitHub

</div>
