export const DEFAULT_CATEGORIES = [
  'COVER',
  'POUCH',
  'JEWELERY POUCH',
  'PUJA BAG'
];

export const DEFAULT_PRODUCTS = [
  {
    id: 'prod-1785170619226',
    name: 'Preet Shah',
    description: 'Handcrafted premium cover',
    price: 37363,
    category: 'COVER',
    imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=600',
    imageUrls: ['https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=600'],
    inStock: true
  },
  {
    id: 'prod-1785170560000',
    name: 'Kurta Cover',
    description: 'Designer protective saree/kurta bag',
    price: 250,
    category: 'COVER',
    imageUrl: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&q=80&w=600',
    imageUrls: ['https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&q=80&w=600'],
    inStock: true
  }
];

export const DEFAULT_SETTINGS = {
  storeName: 'SACHIN NOVELTY ',
  whatsappNumber: '9869468143',
  currency: '₹',
  tagline: '🙏',
  description: '🙏',
  heroTitle: '',
  heroSubtitle: 'Premium Saree Covers, Jewelry Pouches & Puja Bags',
  heroDescription: 'Add multiple bags & covers to your cart, check distance-based shipping, and order online with transparent shop pricing.',
  heroCtaText: 'Shop All Products',
  heroAppBtnText: 'Install App',
  heroImage: '/logo.png',
  apkUrl: '',
  businessAddress: 'Avishkar Towers, Borivali West, Mumbai, Maharashtra 400092, India',
  businessEmail: 'bagscovers1978@gmail.com',
  grievanceOfficerName: 'Sachin Novelty Grievance Desk',
  grievanceOfficerHours: 'Mon – Sat, 10:00 AM – 7:00 PM IST',
  grievanceSlaNote: 'In accordance with the Information Technology Act, 2000 and Consumer Protection (E-Commerce) Rules, 2020, we acknowledge complaints within 48 hours and work to resolve them promptly.',
  shippingNote: 'Pan-India & international delivery available. Shipping charges are calculated automatically based on your delivery address/pincode at checkout (Free Store Pickup in Borivali West, Mumbai).',
  gstNote: 'Transparent pricing with zero hidden charges.',

  // Editable About Us copy
  aboutHeadline: 'Thoughtfully crafted protective bags, covers, and organizers from Borivali West, Mumbai.',
  aboutWhatWeMake: 'We offer durable, well-finished saree & kurta covers, jewelry pouches, puja bags, travel organizers, and custom protective packaging for everyday storage, gifting, and retail needs.',
  aboutServiceNote: 'Customers in India and abroad can browse live stock, inspect detailed product photos, and confirm custom sizing, bulk pricing, and delivery directly with our team before paying — with zero hidden fees.',

  // Editable Pricing & Shipping copy
  pricingProductNote: 'Every item in our catalog displays its current price upfront. No extra packaging or platform surcharges are added without your confirmation.',
  pricingBulkNote: 'Looking for bulk wedding gifting, custom dimensions, or shop wholesale quantities? Contact us via our Inquiry Form or WhatsApp for a written quote before ordering.',
  pricingShippingDetails: 'We ship across India and internationally from Borivali West, Mumbai. Delivery charges are automatically calculated at checkout as soon as you enter your shipping address & pincode (Free for Borivali West store pickup).',
  pricingPaymentNote: 'Prepaid orders only (UPI, GPay/PhonePe, Bank Transfer, or verified online payment links). Cash on Delivery (COD) is not available.',

  // Editable Privacy Policy copy
  privacyIntro: 'We follow the Digital Personal Data Protection (DPDP) Act, 2023. You can browse our catalog and shop as a Guest without creating an account. When you place an online order, submit an inquiry, or create an optional customer account, we collect only details strictly necessary to verify prepaid payments, calculate delivery charges, ship your order, and provide order tracking.',
  privacyThirdPartyNote: 'We do not run ad-tracking pixels (no Meta Pixel or third-party ad networks) and never sell or rent your personal data. Promotional messages are sent only if you separately opt in, and you may withdraw consent anytime.',
  privacyCookiesNote: 'We do not use advertising or cross-site tracking cookies. Our site uses essential browser storage (localStorage and sessionStorage) strictly to keep your shopping cart, wishlist, delivery pincode estimate, local order IDs, and optional signed-in customer session.',
  privacyRightsNote: 'You may update your saved delivery details in your optional Customer Account, or request access to, correction of, or deletion of your inquiry/order records (or withdraw promotional consent) at any time by emailing our Grievance Officer.',

  // Editable Terms & Conditions copy
  termsAcceptance: 'By accessing sachinnov.com, creating an optional customer account, or placing an order as a guest or signed-in customer, you agree to these Terms & Conditions and our Privacy Policy.',
  termsPricing: 'All listed product prices are shown clearly with zero hidden charges. Shipping charges are automatically calculated at checkout by delivery distance (Mumbai local courier from Borivali West 400092) or regional/international zones (Store Pickup is free). Orders are prepaid only (UPI, Bank Transfer, or verified payment links); Cash on Delivery (COD) is not available.',
  termsProducts: 'We display actual product photos and accurate descriptions. Slight colour variations may occur due to screen calibration or lighting.',
  termsNoRefund: 'All confirmed orders are final. We do not offer monetary or cash refunds once an order is confirmed. If an item arrives damaged or incorrect, contact us within 7 days of delivery with an unboxing photo/video for replacement assistance.',
  termsLaw: 'These terms are governed by the laws of India, including the Consumer Protection Act, 2019 and Information Technology Act, 2000. Any disputes shall be subject to the exclusive jurisdiction of courts in Mumbai, Maharashtra.',

  // Feature Toggles
  showInquiryForm: true,
  showMapEmbed: true,
  showInstallAppBtn: true,
  showShareBtn: true,
  showHoverZoom: true,

  // E-Commerce Checkout, Distance-Based Mumbai & Zone Shipping Settings
  upiId: '',
  paymentLinkUrl: '',
  localBaseShippingFee: 30,
  localPerKmFee: 3,
  localMaxShippingFee: 150,
  maharashtraShippingFee: 90,
  indiaShippingFee: 130,
  internationalShippingFee: 1200,
  freeShippingAbove: 0,
  enablePickup: true,
  showQuickWhatsappOrder: true,
  emailjsServiceId: '',
  emailjsTemplateId: '',
  emailjsPublicKey: '',
  orderWebhookUrl: ''
};
