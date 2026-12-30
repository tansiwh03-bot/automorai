#!/usr/bin/env python3
"""Static SEO landing pages for automorai.com (2026-11-17).
Writes public/<slug>.html (served before the SPA rewrite; vercel.json "routes" map /<slug> → /<slug>.html) + public/sitemap.xml.
Every claim must stay true to what Automorai really does (see /root/automorai/CLAUDE.md). Prices: 990 (coming soon) / 2,490 / 4,990.
Run:  python3 seo/build_pages.py   then commit + push (Vercel deploys).
"""
import json, html, os, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, 'public')
SITE = 'https://automorai.com'
FB_PAGE = 'https://www.facebook.com/profile.php?id=61596766284683'
YT_CHANNEL = 'https://www.youtube.com/@automorai'
WA = 'https://wa.me/8801615763484?text=' + 'Automorai%20%E0%A6%B8%E0%A6%AE%E0%A7%8D%E0%A6%AA%E0%A6%B0%E0%A7%8D%E0%A6%95%E0%A7%87%20%E0%A6%9C%E0%A6%BE%E0%A6%A8%E0%A6%A4%E0%A7%87%20%E0%A6%9A%E0%A6%BE%E0%A6%87'
DEMO = 'https://arisha-fashion-world-723365.tansiwh03.workers.dev/'
e = html.escape

COMMON_SHOP = ['পণ্যের তালিকা, ক্যাটাগরি আর সার্চ', 'প্রতিটা পণ্যের নিজের পাতা — ছবি, দাম, ছাড়, সাইজ ও রঙ',
               'কার্ট, ক্যাশ অন ডেলিভারি, bKash/Nagad (Transaction ID সহ)', 'ঢাকা ও ঢাকার বাইরের ডেলিভারি চার্জ নিজে যোগ হয়',
               'দোকানেই AI চ্যাট — ক্রেতার প্রশ্নের উত্তর দেয়, পণ্যের ছবি দেখায়', 'নতুন অর্ডার এলে আপনার WhatsApp-এ খবর',
               'কার্টে রেখে চলে যাওয়া ক্রেতাকে মনে করানো', 'বাংলা / English — ক্রেতা নিজে বদলাতে পারে']

PAGES = [
  dict(slug='facebook-auto-reply', kw='Facebook Auto Reply',
       title='Facebook অটো রিপ্লাই বাংলায় — কমেন্ট ও Messenger-এ AI উত্তর | Automorai',
       h1='Facebook পেজে অটো রিপ্লাই — বাংলায়, ৩ সেকেন্ডে',
       desc='Facebook পেজের কমেন্ট আর Messenger-এ AI নিজে উত্তর দেয় — দাম, স্টক, ডেলিভারি। বাংলা, English, Banglish বোঝে। খারাপ কমেন্ট সরিয়ে দেয়। বাংলাদেশের দোকানদারদের জন্য।',
       lead='"দাম কত?", "আছে?", "inbox plz" — দিনে শত বার একই উত্তর আর টাইপ করতে হবে না। Automorai-র AI আপনার পেজের কমেন্ট আর Messenger-এ নিজে উত্তর দেয়, রাত ২টায়ও।',
       pts=['কমেন্টে স্বয়ংক্রিয় উত্তর', 'Messenger-এ AI উত্তর — আপনার পণ্যের তালিকা দেখে', 'বাংলা, English আর Banglish বোঝে', 'Messenger-এ পণ্যের ছবিও পাঠায়', 'গালাগালি বা খারাপ কমেন্ট নিজে সরিয়ে দেয়', 'দরদাম করলে আপনাকে জানায়'],
       img='shop-products.jpg',
       faq=[('AI কি আমার পণ্যের দাম জানবে?', 'হ্যাঁ। আপনার দোকানের পণ্যের তালিকা থেকে দাম আর স্টক দেখে উত্তর দেয়। তালিকায় না থাকলে বানিয়ে বলে না।'),
            ('Facebook পেজ যুক্ত করতে কতক্ষণ লাগে?', 'Dashboard থেকে "Connect Facebook Page" চাপলেই কয়েক মিনিটে হয়ে যায়।'),
            ('Facebook-এর নিজের অটো রিপ্লাই থেকে পার্থক্য কী?', 'Automorai শুধু উত্তর দেয় না — আপনার অনলাইন দোকান, অর্ডার, WhatsApp আর সব মেসেজ এক জায়গায় চালায়।')]),
  dict(slug='whatsapp-auto-reply', kw='WhatsApp Auto Reply',
       title='WhatsApp অটো রিপ্লাই — WhatsApp Business-এ AI দিয়ে বিক্রি | Automorai',
       h1='WhatsApp-এ AI — ক্রেতার প্রশ্নের উত্তর আর অর্ডার',
       desc='দোকানের WhatsApp নম্বরে ক্রেতা লিখলে AI বাংলায় উত্তর দেয় — দাম, স্টক, পণ্যের ছবি, অর্ডার। ছবি আর ভয়েস মেসেজ বোঝে। বাংলাদেশের দোকানদারদের জন্য।',
       lead='ক্রেতা WhatsApp-এ পণ্যের ছবি পাঠাল বা ভয়েসে জিজ্ঞেস করল — AI বুঝে দাম বলে, পণ্যের ছবি পাঠায়, নাম-মোবাইল-ঠিকানা নিয়ে অর্ডার নেয়।',
       pts=['ক্রেতার ছবি দেখে পণ্য চেনে', 'ভয়েস মেসেজ বোঝে', 'পণ্যের ছবি পাঠায়', 'নাম, মোবাইল, ঠিকানা নিয়ে অর্ডার নেয়', 'দরদাম বেশি হলে আপনাকে জানায়', 'সব কথা এক Inbox-এ'],
       img='shop-buy.jpg',
       faq=[('আমার নিজের WhatsApp নম্বরেই চলবে?', 'হ্যাঁ, দোকানের নম্বরে। Meta-র যাচাইয়ের জন্য সাধারণত ১-২ দিন লাগে। এটা Business আর Big প্যাকেজে আছে।'),
            ('মাসে কতগুলো উত্তর দেবে?', 'Business প্যাকেজে মাসে ১,০০০ আর Big প্যাকেজে ৫,০০০ AI উত্তর পর্যন্ত।'),
            ('অর্ডারের খবর কোথায় পাব?', 'নতুন অর্ডার এলে আপনার WhatsApp-এ সাথে সাথে খবর যায়, আর Dashboard-এর Orders-এ জমা থাকে।')]),
  dict(slug='online-shop-website', kw='Online Shop Website',
       title='অনলাইন দোকানের ওয়েবসাইট তৈরি — কয়েক মিনিটে, কোড ছাড়া | Automorai',
       h1='নিজের অনলাইন দোকানের ওয়েবসাইট — কয়েক মিনিটে',
       desc='বাংলাদেশে ই-কমার্স ওয়েবসাইট তৈরি — পণ্য, কার্ট, ক্যাশ অন ডেলিভারি, bKash/Nagad, ডেলিভারি চার্জ, AI চ্যাট। কোড জানতে হয় না। মাসে ৯৯০ টাকা থেকে।',
       lead='দোকানের নাম আর ধরন দিন — ক্যাটাগরি, স্লাইডার, চেকআউট আর AI চ্যাট সহ সাজানো দোকান তৈরি। তারপর Dashboard থেকে নিজের পণ্য দিন, লিংক Facebook-এ শেয়ার করুন।',
       pts=COMMON_SHOP, img='shop-desktop.jpg',
       faq=[('ওয়েবসাইট বানাতে কি টাকা লাগে?', 'account খোলা আর দোকানের প্রিভিউ বানানো বিনামূল্যে। দোকান লাইভ করতে প্যাকেজ লাগে — Starter মাসে ৯৯০, Business ২,৪৯০ টাকা।'),
            ('ডোমেইন বা হোস্টিং কিনতে হবে?', 'না। দোকান আমাদের সার্ভারে চলে, আলাদা হোস্টিং লাগে না।'),
            ('পেমেন্ট কীভাবে নেব?', 'ক্যাশ অন ডেলিভারি, আর bKash/Nagad/ব্যাংক — ক্রেতা টাকা পাঠিয়ে Transaction ID দেয়, আপনি দেখে নিশ্চিত করেন।')]),
  dict(slug='f-commerce', kw='F-commerce',
       title='F-commerce ব্যবসার জন্য সব এক জায়গায় — Facebook পেজ থেকে অনলাইন দোকান | Automorai',
       h1='Facebook পেজের ব্যবসা (F-commerce) — এখন আরও সহজ',
       desc='Facebook পেজে বিক্রি করেন? কমেন্ট-ইনবক্সের উত্তর AI দেবে, নিজের অনলাইন দোকান আর অর্ডারের তালিকা — সব এক জায়গায়। বাংলাদেশের F-commerce উদ্যোক্তাদের জন্য।',
       lead='কমেন্টে "দাম কত", ইনবক্সে "আছে?", WhatsApp-এ অর্ডার, খাতায় হিসাব — সব আলাদা জায়গায়। Automorai সব এক জায়গায় আনে।',
       pts=['কমেন্ট আর Messenger-এ AI উত্তর', 'নিজের অনলাইন দোকান — লিংক পোস্টে দিন', 'সব মেসেজ এক Inbox-এ', 'সব অর্ডার এক তালিকায় — Pending থেকে Delivered', 'Facebook Pixel, GA4 ও GTM নিজেই বসান — বিজ্ঞাপনে আবার ক্রেতা আনুন', 'bKash/Nagad-এ মাসিক টাকা, ডলার কার্ড লাগে না'],
       img='shop-products.jpg',
       faq=[('আমি তো শুধু Facebook-এ বিক্রি করি, ওয়েবসাইট লাগবে কেন?', 'পোস্টে দোকানের লিংক দিলে ক্রেতা নিজেই সব পণ্য আর দাম দেখে অর্ডার করে — বারবার "দাম কত" উত্তর দিতে হয় না।'),
            ('Pixel কী কাজে লাগে?', 'কে দোকান দেখে চলে গেল, Facebook জানবে — তাদেরকেই আবার বিজ্ঞাপন দেখানো যায়। Dashboard-এর Settings-এ নিজের Pixel ID দিলেই দোকানে বসে যায়।')]),
]
NICHES = [('fashion', 'ফ্যাশন ও পোশাক', 'পাঞ্জাবি, শাড়ি, থ্রি-পিস, শার্ট — সাইজ আর রঙ সহ'),
          ('kids-wear', 'শিশুদের পোশাক', 'ফ্রক, বেবি সেট, শিশুদের জামা — সাইজ সহ'),
          ('cosmetics', 'কসমেটিক্স ও বিউটি', 'মেকআপ, স্কিন কেয়ার, পারফিউম'),
          ('food', 'খাবার ও গ্রোসারি', 'মাছ, মাংস, ঘি, মধু, অর্গানিক খাবার'),
          ('electronics', 'ইলেকট্রনিক্স ও গ্যাজেট', 'মোবাইল এক্সেসরিজ, গ্যাজেট, ছোট ইলেকট্রনিক্স'),
          ('jewelry', 'গয়না', 'অলংকার, ইমিটেশন জুয়েলারি, ঘড়ি'),
          ('home-decor', 'ঘর সাজানো ও আসবাব', 'ঘর সাজানোর জিনিস, আসবাবপত্র, কিচেন'),
          ('general-store', 'জেনারেল স্টোর', 'যেকোনো ধরনের পণ্য — এক দোকানে')]
for slug, bn, ex in NICHES:
    PAGES.append(dict(slug=f'{slug}-online-shop', kw=f'{bn} অনলাইন দোকান',
        title=f'{bn}-এর অনলাইন দোকান তৈরি — ওয়েবসাইট + AI উত্তর | Automorai',
        h1=f'{bn}-এর জন্য নিজের অনলাইন দোকান',
        desc=f'{bn}-এর ব্যবসার জন্য অনলাইন দোকানের ওয়েবসাইট — {ex}। কার্ট, ক্যাশ অন ডেলিভারি, bKash/Nagad, Facebook ও WhatsApp-এ বাংলায় AI উত্তর।',
        lead=f'{ex} — আপনার পণ্য সুন্দর করে সাজানো দোকানে। ক্রেতা নিজে দেখে অর্ডার করে, প্রশ্ন করলে AI উত্তর দেয়।',
        pts=COMMON_SHOP[:6], img='shop-products.jpg',
        faq=[(f'{bn}-এর জন্য আলাদা ডিজাইন আছে?', f'দোকান বানানোর সময় ধরন বেছে নিলে সেই অনুযায়ী ক্যাটাগরি আর সাজানো শুরুর পণ্য আসে — পরে নিজের পণ্য দিয়ে বদলে নেবেন।'),
             ('সাইজ আর রঙ দেওয়া যায়?', 'হ্যাঁ, প্রতিটা পণ্যে সাইজ আর রঙ দেওয়া যায় — ক্রেতা বেছে নিয়ে কার্টে যোগ করে।')]))


for p in PAGES: p.setdefault('lang', 'bn')

# ---------- 2026-11-29: English comparison / intent pages (truthful; no competitor prices, no fake claims) ----------
DIFF_EN = [('Billing', 'Monthly in Taka — pay with bKash or Nagad, no dollar card'),
           ('Cash on Delivery', 'Built into checkout, plus bKash / Nagad / bank with Transaction ID'),
           ('Delivery charge', 'Dhaka and outside-Dhaka charges added to the total automatically'),
           ('Courier', 'Steadfast booking from the order, status sync, fake-order check'),
           ('Buyer messages', 'AI replies in Bangla, English and Banglish on Facebook, Messenger, WhatsApp and store chat'),
           ('Setup', 'Store ready in minutes — no hosting, plugins or developer')]
PAGES += [
  dict(lang='en', slug='ecommerce-platform-bangladesh', kw='Ecommerce Platform Bangladesh',
       title='Ecommerce Platform in Bangladesh — bKash, COD, Courier | Automorai',
       h1='The ecommerce platform built for Bangladesh',
       desc='Launch your online store in minutes: COD, bKash & Nagad checkout, Steadfast booking, fake-order check and Bangla AI replies on Facebook & WhatsApp. From ৳990/month.',
       lead='Selling online in Bangladesh is different: buyers pay cash on delivery, send money by bKash, ask "dam koto?" in the inbox and sometimes never pick up the parcel. Automorai puts your store, messages, orders and courier in one place — built for exactly that.',
       pts=['Your own online store: categories, search, product pages with sizes & colors', 'Checkout with Cash on Delivery, bKash, Nagad and bank transfer', 'Dhaka / outside-Dhaka delivery charges, mobile-number validation', 'AI replies to buyers on Facebook, Messenger, WhatsApp and store chat', 'One inbox, one order list, stock that updates with every order', 'Steadfast booking, delivery status sync and fake-order check', 'Abandoned-cart reminders and Meta Pixel / GA4 / GTM', 'Bangla / English store — the buyer can switch'],
       img='shop-desktop.jpg', table=('', 'Automorai', DIFF_EN),
       faq=[('Which is the best ecommerce platform in Bangladesh?', 'It depends on your business. If you want a store that already handles Cash on Delivery, bKash/Nagad, local delivery charges, Steadfast and Bangla buyer chat — and you pay in Taka — Automorai is built for that. If you sell mainly abroad in dollars, a global platform may fit better.'),
            ('How fast can I go live?', 'You can build a free preview in a few minutes. Choose a plan in the dashboard, pay by bKash or Nagad, and the same store goes live.'),
            ('Do I need a domain or hosting?', 'No. Your store runs on our servers with its own link. Domain costs, if you want one, are separate.')]),
  dict(lang='en', slug='shopify-alternative-bangladesh', kw='Shopify Alternative Bangladesh',
       title='Shopify Alternative in Bangladesh — Taka, COD, bKash | Automorai',
       h1='A Shopify alternative made for Bangladesh',
       desc='A Shopify alternative for Bangladesh: pay in Taka by bKash/Nagad, with Cash on Delivery, Steadfast booking, fake-order check and Bangla AI replies built in.',
       lead='Shopify is an excellent global platform. But in Bangladesh, the plan is billed in US dollars, local payments and couriers need extra apps, and your buyers want answers in Bangla on Facebook and WhatsApp. Automorai starts from what Bangladeshi sellers need.',
       pts=['Monthly fee in Taka — bKash or Nagad, no international card', 'Cash on Delivery and bKash/Nagad Transaction ID at checkout', 'Steadfast parcel booking and fake-order check from the order page', 'AI replies in Bangla on Facebook, Messenger and WhatsApp', 'Abandoned-cart reminders by email (and WhatsApp on Big)', 'Simple editor and AI designer — no theme coding'],
       img='shop-product-page.jpg', table=('Shopify', 'Automorai', [
            ('Billing currency', 'US dollars, card', 'Taka, bKash / Nagad'),
            ('Cash on Delivery & bKash/Nagad', 'COD as manual payment; bKash/Nagad via apps', 'Built in'),
            ('Bangladeshi couriers', 'Via third-party apps', 'Steadfast built in, Pathao beta'),
            ('Fake-order check', 'Via third-party apps', 'Built in (Business, Big)'),
            ('AI replies on Facebook & WhatsApp', 'Via third-party apps', 'Built in, Bangla / Banglish'),
            ('App store & global scale', 'Huge', 'Focused feature set'),
       ]),
       extra=[('When Shopify is the better choice', 'If you sell internationally in dollars, need thousands of apps, or run a very large catalog with a big team, Shopify is a strong choice. Automorai is for sellers whose buyers are in Bangladesh.')],
       faq=[('Can I move my products from Shopify?', 'You can add products from the dashboard. A bulk import tool is not available yet — contact us on WhatsApp and we will help.'),
            ('Is there a free trial?', 'Signing up and building a full preview of your store is free. You pay only when you go live.'),
            ('Is this comparison up to date?', 'Shopify features and prices change; check shopify.com for their current offer. This page compares how each platform handles typical Bangladeshi needs.')]),
  dict(lang='en', slug='woocommerce-bangladesh', kw='WooCommerce Bangladesh',
       title='WooCommerce Bangladesh — Fake-Order Check & Steadfast | Automorai',
       h1='Run WooCommerce in Bangladesh — without the plugin pile',
       desc='Connect WooCommerce to Automorai: each order arrives with the buyer\'s delivery history, one-click Steadfast booking and WhatsApp & email alerts. No site changes.',
       lead='Already selling on WooCommerce? Keep your site. Add one REST API key and every new order lands in Automorai with a fake-order check, one-click Steadfast booking and alerts on WhatsApp and email. Starting fresh? Automorai gives you a ready store without hosting, WordPress or plugins.',
       pts=['New WooCommerce orders arrive automatically (signed webhook)', 'Buyer\'s past deliveries and returns next to each order', 'Book Steadfast parcels in one click, status syncs back', 'Owner alerts on WhatsApp and email', 'Messages from Facebook, Messenger and WhatsApp in one inbox', 'Your WooCommerce site and theme stay untouched'],
       img='shop-products.jpg', table=('WooCommerce alone', 'Automorai', [
            ('Hosting & updates', 'You manage WordPress, hosting, backups', 'Managed for you'),
            ('bKash / Nagad / COD', 'Plugins', 'Built in'),
            ('Steadfast booking', 'Plugin', 'Built in'),
            ('Fake-order check', 'Plugin', 'Built in'),
            ('AI replies on Facebook & WhatsApp', 'Not included', 'Built in'),
            ('Full code control', 'Yes', 'Editor + blocks, no code'),
       ]),
       faq=[('Which plan has WooCommerce connection?', 'The Big plan (৳4,990/month). Steadfast booking and fake-order check are on Business and Big.'),
            ('Do I have to change my WooCommerce site?', 'No. Automorai only reads new orders through the WooCommerce REST API and a webhook. You can disconnect any time, and the webhook is removed.'),
            ('Is my API key safe?', 'Keys are stored encrypted and used only to read orders and manage the order webhook.')]),
  dict(lang='en', slug='bigcommerce-alternative-bangladesh', kw='BigCommerce Alternative Bangladesh',
       title='BigCommerce Alternative in Bangladesh — Pay in Taka | Automorai',
       h1='A BigCommerce alternative for Bangladeshi sellers',
       desc='BigCommerce-style ecommerce for Bangladesh without dollar billing: online store, COD & bKash/Nagad, Steadfast, fake-order check and Bangla AI. From ৳990/month.',
       lead='BigCommerce is built for growing brands in global markets. Automorai is built for sellers whose buyers are in Bangladesh — Taka billing, Cash on Delivery, local couriers and buyer chat in Bangla, ready in minutes.',
       pts=['Store, orders, stock and analytics in one dashboard', 'Up to 3 stores and 2,000 products on Big', 'COD, bKash, Nagad, bank transfer at checkout', 'Steadfast booking and fake-order check', 'AI replies on Facebook, Messenger, WhatsApp', 'Pay monthly in Taka, cancel any time'],
       img='shop-desktop.jpg', table=('BigCommerce', 'Automorai', [
            ('Billing currency', 'US dollars, card', 'Taka, bKash / Nagad'),
            ('Main market', 'Global, mid-to-large brands', 'Bangladesh, small & growing sellers'),
            ('Cash on Delivery & local couriers', 'Via integrations', 'Built in'),
            ('AI replies in Bangla', 'Not included', 'Built in'),
            ('B2B & multi-currency', 'Strong', 'Not offered'),
       ]),
       extra=[('When BigCommerce is the better choice', 'For B2B wholesale, multi-currency international selling or a large enterprise catalog, BigCommerce is the stronger tool.')],
       faq=[('Is this comparison up to date?', 'BigCommerce plans change; check bigcommerce.com for current details. This page compares how each handles typical Bangladeshi needs.'),
            ('Can I start free?', 'Yes — sign up and build a preview of your store for free. Pay when you go live.')]),
  dict(lang='en', slug='steadfast-courier-integration', kw='Steadfast Courier Integration',
       title='Steadfast Courier Integration — Book Parcels in 1 Click | Automorai',
       h1='Book Steadfast parcels straight from your orders',
       desc='Connect your Steadfast merchant account: book a parcel from any order in one click, save the tracking code and sync delivery status automatically.',
       lead='No more copying names, phone numbers and addresses into the courier panel. Save your Steadfast API key once — then one click on an order books the parcel, stores the tracking code and marks the order shipped. Delivered or cancelled status comes back on its own.',
       pts=['Uses your own Steadfast merchant account (API key + secret)', 'One-click booking with COD amount from the order', 'Tracking code saved on the order', 'Status sync every 2 hours: delivered / cancelled update the order', 'Buyer\'s delivery and return history before you ship', 'Pathao booking in beta'],
       img='shop-buy.jpg',
       faq=[('Which plan includes it?', 'Business (৳2,490/month) and Big (৳4,990/month).'),
            ('Are my Steadfast keys safe?', 'They are stored encrypted and never shown back in the dashboard.'),
            ('Who pays the courier charge?', 'Your normal Steadfast account and rates are used — courier charges are between you and Steadfast.')]),
]
PAGES += [
  dict(slug='fake-order-check', kw='ফেক অর্ডার চেক',
       title='ফেক অর্ডার চেক — কুরিয়ারে পাঠানোর আগে ক্রেতার ডেলিভারি ইতিহাস | Automorai',
       h1='পার্সেল পাঠানোর আগে ফেক অর্ডার চেক করুন',
       desc='ক্রেতার মোবাইল নম্বর দিয়ে দেখুন আগে কতগুলো পার্সেল নিয়েছে আর কতগুলো ফেরত দিয়েছে — Steadfast ও Pathao-র তথ্য সহ। ফেক অর্ডারে কুরিয়ার খরচ বাঁচান।',
       lead='পার্সেল ফেরত মানে ডেলিভারি চার্জ লোকসান, পণ্য আটকে থাকা। Automorai প্রতিটা অর্ডারের পাশে ক্রেতার নম্বরের ডেলিভারি ইতিহাস দেখায় — কতবার নিয়েছে, কতবার ফেরত দিয়েছে, ঝুঁকি কম না বেশি। সন্দেহ হলে ফোন করুন বা অগ্রিম নিন।',
       pts=['প্রতিটা অর্ডারের পাশে ক্রেতার delivered / ফেরত সংখ্যা', 'ঝুঁকির মাত্রা: নতুন, কম তথ্য, ভালো, মাঝারি, বেশি', 'আপনার নিজের Steadfast ও Pathao account থেকে লাইভ তথ্য', 'ফোন নম্বর গোপন রাখা হয় — শুধু hash রাখা হয়', 'এক ক্লিকে Steadfast-এ পার্সেল বুক', 'WooCommerce অর্ডারেও কাজ করে (Big)'],
       img='shop-buy.jpg',
       faq=[('এই তথ্য কোথা থেকে আসে?', 'Automorai ব্যবহারকারী দোকানগুলোর Steadfast ডেলিভারি রেকর্ড থেকে, আর আপনার নিজের courier account-এর লাইভ চেক থেকে। কোনো তথ্য বানিয়ে দেখানো হয় না — না পেলে "তথ্য নেই" দেখায়।'),
            ('কোন প্যাকেজে পাব?', 'Business (মাসে ২,৪৯০) আর Big (মাসে ৪,৯৯০) প্যাকেজে।'),
            ('নতুন ক্রেতা হলে?', '"নতুন" দেখাবে — তখন ছোট অগ্রিম বা ফোনে নিশ্চিত হয়ে নেওয়া ভালো।')]),
  dict(slug='ecommerce-website-cost-bangladesh', kw='ই-কমার্স ওয়েবসাইটের খরচ',
       title='ই-কমার্স ওয়েবসাইট বানাতে কত টাকা লাগে? বাংলাদেশে ২০২৬ সালের হিসাব | Automorai',
       h1='বাংলাদেশে ই-কমার্স ওয়েবসাইট বানাতে কত খরচ?',
       desc='ডেভেলপার দিয়ে বানানো, WooCommerce, Shopify নাকি Automorai — বাংলাদেশে ই-কমার্স ওয়েবসাইটের আসল খরচ কোথায় কোথায়, আর মাসে ৯৯০ টাকায় কীভাবে শুরু করবেন।',
       lead='ই-কমার্স ওয়েবসাইটের খরচ শুধু বানানোর টাকা না — হোস্টিং, ডোমেইন, প্লাগইন, আপডেট, পেমেন্ট আর কুরিয়ার সংযোগ, আর কিছু ভাঙলে ঠিক করার খরচও আছে। নিচে সহজ ভাষায় হিসাব।',
       pts=['account খোলা আর দোকানের প্রিভিউ — বিনামূল্যে', 'Starter — মাসে ৯৯০ টাকা: অনলাইন দোকান, ১০০ পণ্য', 'Business — মাসে ২,৪৯০: AI উত্তর, Inbox, Steadfast, ফেক অর্ডার চেক', 'Big — মাসে ৪,৯৯০: ৩টা দোকান, WooCommerce সংযোগ', 'হোস্টিং, আপডেট, নিরাপত্তা — আলাদা খরচ নেই', 'bKash/Nagad-এ মাসিক, যেকোনো সময় বন্ধ'],
       img='shop-desktop.jpg', table=('খরচের জায়গা', 'Automorai', [
            ('ডেভেলপার দিয়ে বানানো', 'এককালীন বড় খরচ + পরে ঠিক করাতে আবার খরচ', 'লাগে না — নিজে কয়েক মিনিটে'),
            ('হোস্টিং ও আপডেট', 'প্রতি বছর আলাদা, নিজে দেখতে হয়', 'মাসিক ফি-তেই'),
            ('bKash/Nagad/COD, কুরিয়ার', 'প্লাগইন বা কাস্টম কাজ', 'তৈরি আছে'),
            ('Shopify-র মতো বিদেশি প্ল্যাটফর্ম', 'ডলারে বিল, কার্ড লাগে', 'টাকায়, bKash/Nagad-এ'),
       ]),
       extra=[('কোনটা আপনার জন্য?', 'খুব বিশেষ ধরনের ফিচার লাগলে (নিজস্ব সিস্টেম, বড় টিম) ডেভেলপার দিয়ে বানানো ঠিক। দ্রুত শুরু করে বিক্রি বাড়াতে চাইলে, আর Facebook/WhatsApp থেকে অর্ডার আসে এমন ব্যবসায় Automorai-র মাসিক প্যাকেজ সাধারণত কম খরচের ও ঝামেলাহীন।')],
       faq=[('আলাদা কোন খরচ আছে?', 'WhatsApp/Meta-র মেসেজ চার্জ, SMS, কুরিয়ারের ডেলিভারি চার্জ আর নিজের ডোমেইন নিলে তার খরচ আলাদা।'),
            ('কোনো চুক্তি আছে?', 'না, মাসিক — যেকোনো সময় বন্ধ করা যায়।')]),
]

STYLE = """:root{--teal:#0f766e;--ink:#0f172a;--muted:#475569;--line:#e2e8f0}*{box-sizing:border-box}body{margin:0;font-family:'Hind Siliguri','Inter',system-ui,sans-serif;color:var(--ink);background:#fff;line-height:1.65}a{color:inherit;text-decoration:none}img{max-width:100%;height:auto;display:block}.shot img{max-height:640px;width:auto;margin:auto}
.w{max-width:1080px;margin:0 auto;padding:0 18px}.nav{position:sticky;top:0;background:rgba(255,255,255,.92);backdrop-filter:blur(8px);border-bottom:1px solid #f1f5f9;z-index:5}.nav .w{display:flex;justify-content:space-between;align-items:center;height:60px}
.logo{font-weight:700;font-size:1.3rem;display:inline-flex;align-items:center;gap:9px}.lm{width:30px;height:30px;border-radius:9px;background:linear-gradient(180deg,#3366ff,#0ab4f5);display:grid;place-items:center;overflow:hidden}.logo span{color:#14b8a6}.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;font-weight:600;padding:12px 22px;white-space:nowrap;transition:transform .2s}.btn:hover{transform:translateY(-2px)}
.bt{background:var(--teal);color:#fff}.bw{border:2px solid #16a34a;color:#15803d}.bs{padding:8px 16px;font-size:.95rem}
.hero{background:linear-gradient(180deg,#f0fdfa,#fff);padding:46px 0 40px}.hero .w{display:grid;gap:34px;align-items:center}@media(min-width:900px){.hero .w{grid-template-columns:1.1fr .9fr}}
.crumb{font-size:.85rem;color:var(--muted)}.crumb a{color:var(--teal)}h1{font-size:clamp(1.9rem,4.6vw,2.9rem);line-height:1.2;margin:10px 0 14px}.lead{font-size:1.12rem;color:var(--muted);margin:0 0 24px}.ctas{display:flex;flex-wrap:wrap;gap:10px}
.shot{border-radius:22px;overflow:hidden;max-width:520px;justify-self:center;box-shadow:0 30px 60px -30px rgba(15,23,42,.45);border:1px solid var(--line)}.sec{padding:46px 0}.alt{background:#f8fafc;border-top:1px solid #f1f5f9;border-bottom:1px solid #f1f5f9}
h2{font-size:clamp(1.4rem,3.4vw,2rem);margin:0 0 18px}.pts{list-style:none;padding:0;margin:0;display:grid;gap:12px}@media(min-width:760px){.pts{grid-template-columns:1fr 1fr}}
.pts li{display:flex;gap:10px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px}.pts li:before{content:"✓";color:#fff;background:var(--teal);border-radius:50%;width:22px;height:22px;flex:none;display:grid;place-items:center;font-size:.8rem;margin-top:2px}
.price{display:grid;gap:14px}@media(min-width:760px){.price{grid-template-columns:repeat(3,1fr)}}.pc{border:1px solid var(--line);border-radius:18px;padding:20px;background:#fff}.pc.pop{border:2px solid var(--teal)}.pc b{font-size:1.9rem;display:block}.pc small{color:var(--muted)}.soon{color:#92400e;font-size:.85rem;font-weight:600}
details{border-bottom:1px solid var(--line);padding:4px 0}summary{cursor:pointer;font-weight:600;padding:12px 0;font-size:1.05rem}details p{margin:0 0 14px;color:var(--muted)}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chips a{border:1px solid var(--line);border-radius:999px;padding:7px 14px;font-size:.95rem}.chips a:hover{border-color:var(--teal);color:var(--teal)}
.cta{background:linear-gradient(135deg,#0f766e,#059669);color:#fff;border-radius:24px;padding:34px 22px;text-align:center}.cta h2{color:#fff}.cta .btn{background:#fff;color:var(--teal)}
.tw{overflow-x:auto;border:1px solid var(--line);border-radius:16px}table{width:100%;border-collapse:collapse;min-width:520px;font-size:.97rem}th,td{padding:12px 14px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}thead th{background:#f8fafc}tbody th{font-weight:600}td.us,th.us{background:#f0fdfa;color:#0f766e;font-weight:600}tr:last-child th,tr:last-child td{border-bottom:0}
footer{background:#020617;color:#94a3b8;padding:34px 0;margin-top:40px;font-size:.92rem}footer a{color:#cbd5e1}footer .w{display:flex;flex-wrap:wrap;gap:18px;justify-content:space-between}"""

IMG_SIZE = {'shop-desktop.jpg': (1280, 800), 'shop-products.jpg': (585, 1266), 'shop-buy.jpg': (585, 1266), 'shop-product-page.jpg': (585, 1266)}

UI = {
 'bn': dict(start='বিনামূল্যে শুরু', build='বিনামূল্যে দোকান বানান', wa='WhatsApp-এ কথা বলুন', alt='Automorai দিয়ে বানানো নমুনা অনলাইন দোকান',
            demo='নমুনা দোকান দেখুন', get='যা যা পাবেন', cmp='তুলনা', price='দাম — মাসিক, যেকোনো সময় বন্ধ', faq='সাধারণ প্রশ্ন',
            cta='আজই নিজের অনলাইন দোকান খুলুন', ctap='account খোলা বিনামূল্যে। প্রশ্ন থাকলে WhatsApp-এ লিখুন।', ctab='বিনামূল্যে শুরু করুন',
            more='আরও দেখুন', home='Automorai হোম', tag='আপনি ঘুমান, ব্যবসা চলুক।', loc='ঢাকা, বাংলাদেশ', yr='২০২৬', og='bn_BD',
            pay='bKash বা Nagad-এ পেমেন্ট — ডলার কার্ড লাগে না।',
            plans=[('Starter', '৳৯৯০', 'অনলাইন দোকান, ১০০ পণ্য, COD + bKash/Nagad চেকআউট, Pixel ও GA4'),
                   ('Business', '৳২,৪৯০', 'সব + Facebook, Messenger, WhatsApp-এ AI (মাসে ১,০০০ উত্তর), এক Inbox, Steadfast বুকিং ও ফেক অর্ডার চেক, কার্ট রিমাইন্ডার'),
                   ('Big', '৳৪,৯৯০', 'সব + ৩টা দোকান, মাসে ৫,০০০ AI উত্তর, WooCommerce সংযোগ, WhatsApp-এ কার্ট রিমাইন্ডার')]),
 'en': dict(start='Start free', build='Build your store free', wa='Chat on WhatsApp', alt='Sample online store built with Automorai',
            demo='See a live demo store', get='What you get', cmp='How it compares', price='Pricing — monthly, cancel any time', faq='Frequently asked questions',
            cta='Open your online store today', ctap='Sign up free. Questions? Message us on WhatsApp.', ctab='Start free',
            more='Explore more', home='Automorai home', tag='You sleep, your business runs.', loc='Dhaka, Bangladesh', yr='2026', og='en_US',
            pay='Pay with bKash or Nagad — no dollar card needed.',
            plans=[('Starter', '৳990', 'Online store, 100 products, COD + bKash/Nagad checkout, Pixel & GA4'),
                   ('Business', '৳2,490', 'Everything + AI replies on Facebook, Messenger & WhatsApp (1,000/month), unified inbox, Steadfast booking & fake-order check, cart reminders'),
                   ('Big', '৳4,990', 'Everything + 3 stores, 5,000 AI replies/month, WooCommerce connection, WhatsApp cart reminders')]),
}

def page(p, others):
    L = UI[p['lang']]
    url = f'{SITE}/{p["slug"]}'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebPage', 'name': p['title'], 'url': url, 'inLanguage': p['lang'], 'description': p['desc'],
         'isPartOf': {'@type': 'WebSite', 'name': 'Automorai', 'url': SITE + '/', '@id': SITE + '/#website'},
         'about': {'@type': 'SoftwareApplication', 'name': 'Automorai', 'applicationCategory': 'BusinessApplication', 'operatingSystem': 'Web',
                   'offers': [{'@type': 'Offer', 'name': n, 'price': pr, 'priceCurrency': 'BDT'} for n, pr in [('Starter', '990'), ('Business', '2490'), ('Big', '4990')]]},
         'publisher': {'@type': 'Organization', 'name': 'Automorai', 'url': SITE + '/', 'logo': SITE + '/logo-512.png', 'sameAs': [FB_PAGE, YT_CHANNEL]}},
        {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Automorai', 'item': SITE + '/'},
                                                         {'@type': 'ListItem', 'position': 2, 'name': p['kw'], 'item': url}]},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in p['faq']]}]}
    pts = ''.join(f'<li>{e(x)}</li>' for x in p['pts'])
    faq = ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in p['faq'])
    links = ''.join(f'<a href="/{o["slug"]}" hreflang="{o["lang"]}">{e(o["kw"])}</a>' for o in others if o['slug'] != p['slug'])
    table = ''
    if p.get('table'):
        other, ours, rows = p['table']
        if other:
            body = ''.join(f'<tr><th scope="row">{e(a)}</th><td>{e(b)}</td><td class="us">{e(c)}</td></tr>' for a, b, c in rows)
            thead = f'<tr><th></th><th scope="col">{e(other)}</th><th scope="col" class="us">{e(ours)}</th></tr>'
        else:
            body = ''.join(f'<tr><th scope="row">{e(a)}</th><td class="us">{e(b)}</td></tr>' for a, b in rows)
            thead = f'<tr><th></th><th scope="col" class="us">{e(ours)}</th></tr>'
        table = f'<section class="sec"><div class="w"><h2>{e(L["cmp"])}</h2><div class="tw"><table><thead>{thead}</thead><tbody>{body}</tbody></table></div></div></section>'
    extra = ''.join(f'<section class="sec" style="padding-top:0"><div class="w"><h2>{e(h)}</h2><p class="lead">{e(t)}</p></div></section>' for h, t in p.get('extra', []))
    plans = ''.join(f'<div class="pc{" pop" if n == "Business" else ""}"><h3>{n}</h3><b>{pr}</b><small>{e(d)}</small></div>' for n, pr, d in L['plans'])
    return f"""<!doctype html>
<html lang="{p['lang']}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(p['title'])}</title><meta name="description" content="{e(p['desc'])}"><link rel="canonical" href="{url}"><meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:site_name" content="Automorai"><meta property="og:title" content="{e(p['title'])}"><meta property="og:description" content="{e(p['desc'])}"><meta property="og:url" content="{url}"><meta property="og:type" content="website"><meta property="og:locale" content="{L['og']}"><meta property="og:image" content="{SITE}/showcase/{p['img']}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{e(p['title'])}"><meta name="twitter:description" content="{e(p['desc'])}"><meta name="twitter:image" content="{SITE}/showcase/{p['img']}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#0f766e">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>{STYLE}</style><script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script></head><body>
<header class="nav"><div class="w"><a class="logo" href="/"><span class="lm"><svg viewBox="0 0 100 100" width="24" height="24" aria-hidden="true"><path transform="translate(50 50) scale(0.9) translate(-50.35 -49.86)" d="M51.88 57.80 L43.90 70.50 A11.75 11.75 0 0 1 24.00 58.00 L42.65 28.31 Q48.50 19.00 53.92 28.57 L78.50 72.00" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg></span><b style="font-weight:inherit">Automorai<span>.</span></b></a><a class="btn bt bs" href="/signup">{e(L['start'])}</a></div></header>
<main>
<section class="hero"><div class="w"><div><nav class="crumb" aria-label="breadcrumb"><a href="/">Automorai</a> › {e(p['kw'])}</nav><h1>{e(p['h1'])}</h1><p class="lead">{e(p['lead'])}</p>
<div class="ctas"><a class="btn bt" href="/signup">{e(L['build'])}</a><a class="btn bw" href="{WA}" target="_blank" rel="noopener noreferrer">{e(L['wa'])}</a></div></div>
<a class="shot" href="{DEMO}" target="_blank" rel="noopener" title="{e(L['demo'])}"><img src="/showcase/{p['img']}" alt="{e(L['alt'])}" width="{IMG_SIZE[p['img']][0]}" height="{IMG_SIZE[p['img']][1]}" fetchpriority="high"></a></div></section>
<section class="sec"><div class="w"><h2>{e(L['get'])}</h2><ul class="pts">{pts}</ul></div></section>
{table}{extra}
<section class="sec alt"><div class="w"><h2>{e(L['price'])}</h2><div class="price">{plans}</div>
<p style="color:#475569;margin-top:14px">{e(L['pay'])} <a href="{DEMO}" target="_blank" rel="noopener" style="color:#0f766e;font-weight:600">{e(L['demo'])} ↗</a></p></div></section>
<section class="sec"><div class="w"><h2>{e(L['faq'])}</h2>{faq}</div></section>
<section class="sec"><div class="w"><div class="cta"><h2>{e(L['cta'])}</h2><p>{e(L['ctap'])}</p><a class="btn" href="/signup">{e(L['ctab'])}</a></div></div></section>
<section class="sec" style="padding-top:0"><div class="w"><h2>{e(L['more'])}</h2><div class="chips"><a href="/">{e(L['home'])}</a>{links}</div></div></section>
</main>
<footer><div class="w"><div><b style="color:#fff">Automorai.</b> — {e(L['tag'])}</div><div><a href="/blog">Blog</a> · WhatsApp <a href="{WA}">01615-763484</a> · <a href="mailto:info@automorai.com">info@automorai.com</a> · <a href="{FB_PAGE}" rel="noopener">Facebook</a> · <a href="{YT_CHANNEL}" rel="noopener">YouTube</a> · <a href="/privacy">Privacy</a></div><div>© {L['yr']} Automorai · {e(L['loc'])}</div></div></footer>
</body></html>"""


# ---------------- Blog (/blog, /blog/<slug>) — posts live in seo/blog_posts.py ----------------
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blog_posts import POSTS
BN_DIG = str.maketrans('0123456789', '০১২৩৪৫৬৭৮৯')
BN_MON = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর']
def bn_date(d): y, m, dd = d.split('-'); return f'{int(dd)} {BN_MON[int(m)-1]} {y}'.translate(BN_DIG)
BLOG_CSS = """.art{max-width:760px;margin:0 auto;padding:34px 18px 10px}.art h1{margin-top:8px}.meta{color:var(--muted);font-size:.92rem;margin-bottom:18px}
.art h2{font-size:1.45rem;margin:34px 0 10px}.art p,.art li{font-size:1.08rem;color:#1e293b}.art ul,.art ol{padding-left:22px}.art li{margin:6px 0}
.tip{background:#f0fdfa;border-left:4px solid var(--teal);border-radius:10px;padding:14px 16px;font-weight:600;margin:24px 0}
.cover{border-radius:18px;overflow:hidden;border:1px solid var(--line);margin:10px 0 6px;max-height:340px}.cover img{width:100%;height:340px;object-fit:cover;object-position:top}
.rel{border:1px solid var(--line);border-radius:16px;padding:18px;margin:30px 0}.rel a{color:var(--teal);font-weight:600}
.cards{display:grid;gap:16px}@media(min-width:760px){.cards{grid-template-columns:repeat(3,1fr)}}.card{border:1px solid var(--line);border-radius:18px;padding:18px;background:#fff;display:block}.card:hover{border-color:var(--teal)}.card h2{font-size:1.15rem;margin:6px 0}.card p{color:var(--muted);margin:0;font-size:.95rem}"""

def shell(lang, title, desc, url, img, ld, body):
    return f"""<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{url}"><meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:site_name" content="Automorai"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}"><meta property="og:type" content="article"><meta property="og:locale" content="bn_BD"><meta property="og:image" content="{SITE}/showcase/{img}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{e(title)}"><meta name="twitter:description" content="{e(desc)}"><meta name="twitter:image" content="{SITE}/showcase/{img}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#0f766e">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>{STYLE}{BLOG_CSS}</style><script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script></head><body>
<header class="nav"><div class="w"><a class="logo" href="/"><span class="lm"><svg viewBox="0 0 100 100" width="24" height="24" aria-hidden="true"><path transform="translate(50 50) scale(0.9) translate(-50.35 -49.86)" d="M51.88 57.80 L43.90 70.50 A11.75 11.75 0 0 1 24.00 58.00 L42.65 28.31 Q48.50 19.00 53.92 28.57 L78.50 72.00" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg></span><b style="font-weight:inherit">Automorai<span>.</span></b></a><a class="btn bt bs" href="/signup">বিনামূল্যে শুরু</a></div></header>
<main>{body}
<section class="sec"><div class="w"><div class="cta"><h2>আজই নিজের অনলাইন দোকান খুলুন</h2><p>account খোলা আর দোকানের প্রিভিউ বিনামূল্যে। প্রশ্ন থাকলে WhatsApp-এ লিখুন।</p><a class="btn" href="/signup">বিনামূল্যে শুরু করুন</a></div></div></section>
</main>
<footer><div class="w"><div><b style="color:#fff">Automorai.</b> — আপনি ঘুমান, ব্যবসা চলুক।</div><div><a href="/blog">ব্লগ</a> · WhatsApp <a href="{WA}">01615-763484</a> · <a href="mailto:info@automorai.com">info@automorai.com</a> · <a href="{FB_PAGE}" rel="noopener">Facebook</a> · <a href="{YT_CHANNEL}" rel="noopener">YouTube</a> · <a href="/privacy">Privacy</a></div><div>© ২০২৬ Automorai · ঢাকা, বাংলাদেশ</div></div></footer>
</body></html>"""

def blocks(bs):
    out = []
    for k, v in bs:
        if k == 'p': out.append(f'<p>{e(v)}</p>')
        elif k == 'h2': out.append(f'<h2>{e(v)}</h2>')
        elif k in ('ul', 'ol'): out.append(f'<{k}>' + ''.join(f'<li>{e(x)}</li>' for x in v) + f'</{k}>')
        elif k == 'tip': out.append(f'<p class="tip">{e(v)}</p>')
        else: raise ValueError(k)
    return ''.join(out)

ORG = {'@type': 'Organization', 'name': 'Automorai', 'url': SITE + '/', 'logo': {'@type': 'ImageObject', 'url': SITE + '/logo-512.png'}, 'sameAs': [FB_PAGE, YT_CHANNEL]}
def blog_post(b):
    url = f'{SITE}/blog/{b["slug"]}'
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BlogPosting', 'headline': b['h1'], 'description': b['desc'], 'inLanguage': 'bn', 'url': url, 'mainEntityOfPage': url,
         'datePublished': b['date'], 'dateModified': b.get('updated', b['date']), 'image': f'{SITE}/showcase/{b["img"]}',
         'author': {'@type': 'Organization', 'name': 'Automorai টিম', 'url': SITE + '/'}, 'publisher': ORG},
        {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Automorai', 'item': SITE + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': 'ব্লগ', 'item': SITE + '/blog'}, {'@type': 'ListItem', 'position': 3, 'name': b['kw'], 'item': url}]}]}
    others = ''.join(f'<li><a href="/blog/{o["slug"]}">{e(o["h1"])}</a></li>' for o in POSTS if o['slug'] != b['slug'])
    ru, rt = b['related']
    body = f"""<article class="art"><nav class="crumb" aria-label="breadcrumb"><a href="/">Automorai</a> › <a href="/blog">ব্লগ</a></nav>
<h1>{e(b['h1'])}</h1><div class="meta">Automorai টিম · <time datetime="{b['date']}">{bn_date(b['date'])}</time></div>
<div class="cover"><img src="/showcase/{b['img']}" alt="{e(b['kw'])}" width="{IMG_SIZE[b['img']][0]}" height="{IMG_SIZE[b['img']][1]}" fetchpriority="high"></div>
{blocks(b['body'])}
<div class="rel">আরও জানুন: <a href="{ru}">{e(rt)} →</a></div>
{f'<h2>আরও পড়ুন</h2><ul>{others}</ul>' if others else ''}</article>"""
    return shell('bn', b['title'], b['desc'], url, b['img'], ld, body)

def blog_index():
    url = f'{SITE}/blog'
    ps = sorted(POSTS, key=lambda x: x['date'], reverse=True)
    ld = {'@context': 'https://schema.org', '@type': 'Blog', 'name': 'Automorai ব্লগ', 'url': url, 'inLanguage': 'bn', 'publisher': ORG,
          'blogPost': [{'@type': 'BlogPosting', 'headline': b['h1'], 'url': f'{SITE}/blog/{b["slug"]}', 'datePublished': b['date']} for b in ps]}
    cards = ''.join(f'<a class="card" href="/blog/{b["slug"]}"><small class="meta">{bn_date(b["date"])}</small><h2>{e(b["h1"])}</h2><p>{e(b["desc"])}</p></a>' for b in ps)
    body = f'<section class="sec"><div class="w"><nav class="crumb"><a href="/">Automorai</a> › ব্লগ</nav><h1>অনলাইন ব্যবসার গাইড</h1><p class="lead">ফেসবুক পেজ, অনলাইন দোকান, পেমেন্ট, কুরিয়ার আর ফেক অর্ডার — বাংলাদেশের বিক্রেতাদের জন্য সহজ বাংলায়।</p><div class="cards">{cards}</div></div></section>'
    return shell('bn', 'ব্লগ — অনলাইন ব্যবসার গাইড বাংলায় | Automorai', 'ফেসবুক পেজ থেকে অনলাইন দোকান, bKash/Nagad পেমেন্ট, কুরিয়ার আর ফেক অর্ডার কমানো — বাংলাদেশের অনলাইন বিক্রেতাদের জন্য সহজ বাংলা গাইড।', url, 'shop-desktop.jpg', ld, body)

def main():
    for p in PAGES: p.setdefault("lang", "bn")
    for p in PAGES:
        with open(os.path.join(PUB, p['slug'] + '.html'), 'w') as f: f.write(page(p, PAGES))
    os.makedirs(os.path.join(PUB, 'blog'), exist_ok=True)
    with open(os.path.join(PUB, 'blog.html'), 'w') as f: f.write(blog_index())
    for b in POSTS:
        with open(os.path.join(PUB, 'blog', b['slug'] + '.html'), 'w') as f: f.write(blog_post(b))
    today = datetime.date.today().isoformat()
    TOOLS = ['cod-return-calculator']   # hand-written tool pages in public/ (not generated here)
    urls = [('', '1.0')] + [(p['slug'], '0.8') for p in PAGES] + [(t, '0.8') for t in TOOLS] + [('blog', '0.7')] + [('blog/' + b['slug'], '0.6') for b in POSTS]
    with open(os.path.join(PUB, 'sitemap.xml'), 'w') as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
        for u, pr in urls: f.write(f'  <url><loc>{SITE}/{u}</loc><lastmod>{today}</lastmod><priority>{pr}</priority></url>\n')
        f.write('</urlset>\n')
    # vercel.json uses "routes" (live "/" → home-v12.html). Rebuild the page routes, keep "/" and the SPA fallback.
    # NEVER add cleanUrls, and never mix "rewrites" with "routes" (2026-11-17 outage).
    vp = os.path.join(ROOT, 'vercel.json'); v = json.load(open(vp)); v.pop('cleanUrls', None); v.pop('rewrites', None)
    # security headers on every response; keep this first
    v['routes'] = [{'src': '/(.*)', 'headers': {'X-Frame-Options': 'SAMEORIGIN', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'geolocation=(), payment=(), usb=()'}, 'continue': True}] \
                  + [{'src': '/', 'dest': '/home-v12.html'}] + [{'src': f'/{p["slug"]}', 'dest': f'/{p["slug"]}.html'} for p in PAGES] \
                  + [{'src': f'/{t}', 'dest': f'/{t}.html'} for t in TOOLS] \
                  + [{'src': '/blog', 'dest': '/blog.html'}] + [{'src': f'/blog/{b["slug"]}', 'dest': f'/blog/{b["slug"]}.html'} for b in POSTS] \
                  + [{'handle': 'filesystem'}, {'src': '/.*', 'dest': '/index.html'}]
    with open(vp, 'w') as f: json.dump(v, f, indent=2); f.write('\n')
    print(len(PAGES), 'pages,', len(POSTS), 'posts')

if __name__ == '__main__': main()
