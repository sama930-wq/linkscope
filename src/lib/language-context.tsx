"use client";
import { createContext, useContext, useMemo, useState } from "react";
import type { Lang } from "@/lib/i18n-shared";

type Dict = Record<string, string>;
const dict: Record<Lang, Dict> = {
  en: {
    brand: "LinkScope",
    nav_signin: "Sign in",
    nav_signup: "Create account",
    nav_features: "Features",
    nav_how: "How it works",
    hero_pill: "Link intelligence, not just shortening",
    hero_title_a: "Know what every link",
    hero_title_b: "you share is doing.",
    hero_sub: "LinkScope saves a link, reads the page it points to, shortens it, checks whether it still works, and shows you who clicked it. One dashboard, real data, no trackers.",
    cta_start: "Start free",
    cta_have: "I have an account",
    feat_title: "Everything a link needs, in one place",
    feat_sub: "Built for real workflows: manage, understand, monitor, and measure every link you share.",
    f1_t: "Every link, one shelf", f1_d: "Collections, tags, notes and favourites, with search and filters that stay fast as the list grows.",
    f2_t: "Metadata, extracted", f2_d: "Title, description, preview image, site name and favicon pulled from the page itself.",
    f3_t: "Health that is watched", f3_d: "HEAD/GET checks, redirect tracking, status history, and broken-link alerts.",
    f4_t: "Analytics without trackers", f4_d: "Clicks, unique visitors, top links, countries, devices and referrers. No raw IPs stored.",
    f5_t: "Short links and QR", f5_d: "A stable short URL per link plus a downloadable QR code in SVG or PNG.",
    f6_t: "Admin control", f6_d: "User management, platform stats, reports and an audit log of admin actions.",
    how_title: "From link to insight in seconds",
    how_1: "Paste a link", how_1d: "We validate it, block unsafe targets, and save it to your workspace.",
    how_2: "We read & check it", how_2d: "Metadata is extracted and health is probed automatically.",
    how_3: "Share & measure", how_3d: "Use the short link/QR and watch real clicks roll into analytics.",
    footer: "Built for the Software Team Challenge · Next.js · Prisma · PostgreSQL",
    dashboard: "Dashboard",
    overview: "Overview",
    links: "Links",
    collections: "Collections",
    analytics: "Analytics",
    settings: "Settings",
    admin: "Admin",
    admin_panel: "Admin panel",
    sign_out: "Sign out",
    workspace: "Workspace",
    welcome_back: "Welcome back",
    overview_sub: "What your links have been doing in the last 7 days.",
    total_links: "Total links",
    clicks_7d: "Clicks (7 days)",
    unique_7d: "Unique visitors (7 days)",
    broken_links: "Broken links",
    needs_attention: "Needs attention",
    all_clear: "All clear",
    recent_links: "Recent links",
    view_all: "View all",
    no_links_yet: "No links yet. Add your first link to start tracking.",
    add_link: "Add link",
    manage_links: "Manage links",
    add_new_link: "Add a new link",
    original_url: "Original URL",
    title: "Title",
    notes: "Notes",
    tags: "Tags",
    tags_hint: "Comma separated (e.g. work, docs)",
    collection: "Collection",
    none: "None",
    save: "Save",
    cancel: "Cancel",
    create: "Create",
    creating: "Creating...",
    saving: "Saving...",
    search_links: "Search links...",
    all_status: "All statuses",
    healthy: "Healthy",
    broken: "Broken",
    warning: "Warning",
    unknown: "Unknown",
    all_collections: "All collections",
    sort_newest: "Newest",
    sort_oldest: "Oldest",
    sort_clicks: "Most clicks",
    sort_status: "Status",
    no_results: "No links match your filters.",
    clicks: "Clicks",
    status: "Status",
    actions: "Actions",
    edit: "Edit",
    delete: "Delete",
    check: "Check",
    copy: "Copy",
    copied: "Copied!",
    qr: "QR Code",
    download_svg: "Download SVG",
    download_png: "Download PNG",
    short_link: "Short link",
    last_checked: "Last checked",
    never: "Never",
    open: "Open",
    favorite: "Favorite",
    unfavorite: "Unfavorite",
    active: "Active",
    inactive: "Inactive",
    link_details: "Link details",
    confirm_delete: "Are you sure you want to delete this link?",
    collection_name: "Collection name",
    description: "Description",
    color: "Color",
    add_collection: "Add collection",
    no_collections: "No collections yet.",
    collection_created: "Collection created.",
    collection_deleted: "Collection deleted.",
    links_count: "links",
    delete_collection_confirm: "Delete this collection? Links will remain but become uncategorized.",
    analytics_title: "Analytics",
    analytics_sub: "Real click data from your short links.",
    range_7d: "7 days",
    range_30d: "30 days",
    range_90d: "90 days",
    total_clicks: "Total clicks",
    unique_visitors: "Unique visitors",
    clicks_over_time: "Clicks over time",
    top_links: "Top links",
    devices: "Devices",
    referrers: "Referrers",
    countries: "Countries",
    no_data: "No data yet.",
    settings_title: "Settings",
    settings_sub: "Manage your profile and account.",
    profile: "Profile",
    name: "Name",
    email: "Email",
    bio: "Bio",
    new_password: "New password (optional)",
    save_changes: "Save changes",
    profile_saved: "Profile saved.",
    appearance: "Appearance",
    accent: "Accent color",
    accent_hint: "Used for buttons and highlights. Pick a preset or any color you like.",
    custom_color: "Custom",
    change_photo: "Change photo",
    remove_photo: "Remove",
    photo_hint: "PNG, JPG, WebP or GIF — up to 1.5 MB, stored on your account.",
    admin_overview: "Admin overview",
    admin_overview_sub: "Platform-wide statistics and activity.",
    users: "Users",
    reports: "Reports",
    audit_log: "Audit log",
    platform_users: "Platform users",
    platform_links: "Platform links",
    total_clicks_platform: "Total clicks",
    open_reports: "Open reports",
    recent_activity: "Recent activity",
    role: "Role",
    joined: "Joined",
    make_admin: "Make admin",
    make_user: "Make user",
    user_links: "User's links",
    owner: "Owner",
    created: "Created",
    report_status: "Status",
    reason: "Reason",
    mark_reviewed: "Mark reviewed",
    mark_resolved: "Resolve",
    dismiss: "Dismiss",
    no_reports: "No reports.",
    no_users: "No users found.",
    no_audit: "No audit events yet.",
    admin_links_sub: "Monitor links across the platform.",
    admin_users_sub: "Manage users and roles.",
    admin_reports_sub: "Review and manage reports.",
    search: "Search",
    loading: "Loading...",
    error_generic: "Something went wrong.",
    link_created: "Link created successfully.",
    link_updated: "Link updated.",
    link_deleted: "Link deleted.",
    check_done: "Health check completed.",
    sign_in_title: "Sign in",
    sign_in_sub: "Welcome back. Your links are waiting.",
    password: "Password",
    forgot_password: "Forgot password?",
    create_account: "Create account",
    register_title: "Create your account",
    register_sub: "Start tracking what your links are really doing.",
    have_account: "Already have an account?",
    reset_title: "Reset password",
    reset_sub: "Enter your email and we'll generate a reset link.",
    send_reset: "Send reset link",
    reset_sent: "If that email exists, a reset link was created. In development, check the server console for the link.",
    back_to_signin: "Back to sign in",
    new_password_title: "Choose a new password",
    new_password_sub: "Use at least 8 characters.",
    reset_password_btn: "Reset password",
    missing_token: "Missing reset token. Request a new reset link.",
    invalid_credentials: "Invalid email or password.",
    email_in_use: "Email already in use.",
    registration_failed: "Registration failed.",
    weak_password: "Use at least 8 characters.",
    app_tagline: "Smart link intelligence",
    preview_real: "Real-time data",
    preview_total: "Total links",
    preview_clicks: "Clicks",
    preview_unique: "Unique visitors",
    preview_broken: "Broken links",
    preview_recent: "Recent links",
    start_tracking: "Start tracking links intelligently",
    start_tracking_sub: "Create your account, add your first link, and see real data immediately.",
    privacy_hint: "Privacy-friendly estimate (no raw IPs)",
    admin_note: "From here admins can monitor the platform, manage users, inspect links, and review reports. Use the tabs above.",
    direct_traffic: "Direct",
    device_desktop: "Desktop",
    device_mobile: "Mobile",
    device_tablet: "Tablet",
    device_bot: "Bot",
    device_other: "Other",
    device_unknown: "Unknown",
    role_admin: "Admin",
    role_user: "User",
    report_open: "Open",
    report_reviewed: "Reviewed",
    report_resolved: "Resolved",
    report_dismissed: "Dismissed",
    toggle_theme: "Toggle theme",
    toggle_language: "Toggle language",
    replay_intro: "Replay intro",
    intro_skip: "Skip intro",
    intro_tagline: "LINK INTELLIGENCE",
    err_validation: "Please check the values you entered.",
    err_not_found: "We couldn't find that item.",
    err_forbidden: "You don't have permission to do that.",
    err_unauthorized: "Please sign in to continue.",
    err_conflict: "This item already exists.",
    err_invalid_token: "This reset link is invalid or has expired.",
    err_internal: "Something went wrong on our side. Please try again.",
    err_bad_request: "That request could not be completed.",
  },
  ar: {
    brand: "LinkScope",
    nav_signin: "تسجيل الدخول",
    nav_signup: "إنشاء حساب",
    nav_features: "المميزات",
    nav_how: "كيف يعمل",
    hero_pill: "ذكاء الروابط، مش مجرد اختصار",
    hero_title_a: "اعرف كل لينك بتشاركه",
    hero_title_b: "بيعمل إيه.",
    hero_sub: "LinkScope بيحفظ اللينك، ويقرأ الصفحة اللي بيشاور عليها، ويختصره، ويتأكد إنه شغال، ويوريك مين ضغط عليه. لوحة واحدة، بيانات حقيقية، من غير تتبع.",
    cta_start: "ابدأ مجانًا",
    cta_have: "عندي حساب",
    feat_title: "كل اللي اللينك محتاجه في مكان واحد",
    feat_sub: "مبني لشغل حقيقي: نظّم، افهم، راقب، وقِس كل لينك بتشاركه.",
    f1_t: "كل روابطك في مكان واحد", f1_d: "مجموعات، وسوم، ملاحظات ومفضلة، مع بحث وفلاتر سريعة مهما كبرت القائمة.",
    f2_t: "استخراج بيانات الصفحة", f2_d: "العنوان والوصف والصورة وأيقونة الموقع بتتسحب من الصفحة تلقائيًا.",
    f3_t: "مراقبة مستمرة للحالة", f3_d: "فحص HEAD/GET، تتبع التحويلات، سجل الحالة، وتنبيه لما اللينك يقع.",
    f4_t: "تحليلات بدون تتبع", f4_d: "نقرات، زوار فريدون، أهم الروابط، الدول والأجهزة والمصادر. بدون تخزين IP.",
    f5_t: "رابط مختصر و QR", f5_d: "رابط قصير ثابت لكل لينك مع كود QR قابل للتحميل SVG أو PNG.",
    f6_t: "تحكم الأدمن", f6_d: "إدارة المستخدمين، إحصائيات المنصة، البلاغات وسجل إجراءات الأدمن.",
    how_title: "من لينك إلى نتيجة في ثواني",
    how_1: "الصق اللينك", how_1d: "نتأكد منه، نمنع الأهداف غير الآمنة، ونحفظه في مساحة عملك.",
    how_2: "نقرأه ونفحصه", how_2d: "بنستخرج البيانات ونفحص الحالة تلقائيًا.",
    how_3: "شارك وقِس", how_3d: "استخدم الرابط المختصر/QR وشوف النقرات الحقيقية في التحليلات.",
    footer: "مبني لتحدي فريق السوفتوير · Next.js · Prisma · PostgreSQL",
    dashboard: "لوحة التحكم",
    overview: "نظرة عامة",
    links: "الروابط",
    collections: "المجموعات",
    analytics: "التحليلات",
    settings: "الإعدادات",
    admin: "الأدمن",
    admin_panel: "لوحة الأدمن",
    sign_out: "تسجيل الخروج",
    workspace: "مساحة العمل",
    welcome_back: "مرحبًا بعودتك",
    overview_sub: "ملخص أداء روابطك خلال آخر 7 أيام.",
    total_links: "إجمالي الروابط",
    clicks_7d: "النقرات (7 أيام)",
    unique_7d: "زوار فريدون (7 أيام)",
    broken_links: "روابط معطلة",
    needs_attention: "تحتاج اهتمام",
    all_clear: "كل شيء سليم",
    recent_links: "أحدث الروابط",
    view_all: "عرض الكل",
    no_links_yet: "لا توجد روابط بعد. أضف أول رابط لبدء التتبع.",
    add_link: "إضافة رابط",
    manage_links: "إدارة الروابط",
    add_new_link: "إضافة رابط جديد",
    original_url: "الرابط الأصلي",
    title: "العنوان",
    notes: "ملاحظات",
    tags: "الوسوم",
    tags_hint: "افصل بفاصلة (مثال: عمل، توثيق)",
    collection: "المجموعة",
    none: "بدون",
    save: "حفظ",
    cancel: "إلغاء",
    create: "إنشاء",
    creating: "جارٍ الإنشاء...",
    saving: "جارٍ الحفظ...",
    search_links: "ابحث في الروابط...",
    all_status: "كل الحالات",
    healthy: "سليم",
    broken: "معطل",
    warning: "تحذير",
    unknown: "غير معروف",
    all_collections: "كل المجموعات",
    sort_newest: "الأحدث",
    sort_oldest: "الأقدم",
    sort_clicks: "الأكثر نقرات",
    sort_status: "الحالة",
    no_results: "لا توجد روابط مطابقة للفلاتر.",
    clicks: "النقرات",
    status: "الحالة",
    actions: "إجراءات",
    edit: "تعديل",
    delete: "حذف",
    check: "فحص",
    copy: "نسخ",
    copied: "تم النسخ!",
    qr: "رمز QR",
    download_svg: "تحميل SVG",
    download_png: "تحميل PNG",
    short_link: "الرابط المختصر",
    last_checked: "آخر فحص",
    never: "أبدًا",
    open: "فتح",
    favorite: "مفضلة",
    unfavorite: "إزالة من المفضلة",
    active: "مفعّل",
    inactive: "غير مفعّل",
    link_details: "تفاصيل الرابط",
    confirm_delete: "هل أنت متأكد أنك تريد حذف هذا الرابط؟",
    collection_name: "اسم المجموعة",
    description: "الوصف",
    color: "اللون",
    add_collection: "إضافة مجموعة",
    no_collections: "لا توجد مجموعات بعد.",
    collection_created: "تم إنشاء المجموعة.",
    collection_deleted: "تم حذف المجموعة.",
    links_count: "روابط",
    delete_collection_confirm: "حذف هذه المجموعة؟ ستبقى الروابط لكن بدون تصنيف.",
    analytics_title: "التحليلات",
    analytics_sub: "بيانات نقرات حقيقية من روابطك المختصرة.",
    range_7d: "7 أيام",
    range_30d: "30 يوم",
    range_90d: "90 يوم",
    total_clicks: "إجمالي النقرات",
    unique_visitors: "الزوار الفريدون",
    clicks_over_time: "النقرات عبر الزمن",
    top_links: "أكثر الروابط استخدامًا",
    devices: "الأجهزة",
    referrers: "المصادر",
    countries: "الدول",
    no_data: "لا توجد بيانات بعد.",
    settings_title: "الإعدادات",
    settings_sub: "إدارة ملفك الشخصي وحسابك.",
    profile: "الملف الشخصي",
    name: "الاسم",
    email: "البريد الإلكتروني",
    bio: "نبذة",
    new_password: "كلمة مرور جديدة (اختياري)",
    save_changes: "حفظ التغييرات",
    profile_saved: "تم حفظ الملف الشخصي.",
    appearance: "المظهر",
    accent: "لون التمييز",
    accent_hint: "بيتستخدم في الأزرار والعناصر المميزة. اختار لون جاهز أو أي لون يعجبك.",
    custom_color: "لون مخصص",
    change_photo: "غيّر الصورة",
    remove_photo: "إزالة",
    photo_hint: "PNG أو JPG أو WebP أو GIF لحد 1.5 MB، وبتتخزن على حسابك بأمان.",
    admin_overview: "نظرة عامة للأدمن",
    admin_overview_sub: "إحصائيات المنصة والنشاط العام.",
    users: "المستخدمون",
    reports: "البلاغات",
    audit_log: "سجل الإجراءات",
    platform_users: "مستخدمو المنصة",
    platform_links: "روابط المنصة",
    total_clicks_platform: "إجمالي النقرات",
    open_reports: "بلاغات مفتوحة",
    recent_activity: "آخر النشاطات",
    role: "الدور",
    joined: "تاريخ الانضمام",
    make_admin: "تعيين أدمن",
    make_user: "تعيين مستخدم",
    user_links: "روابط المستخدم",
    owner: "المالك",
    created: "تاريخ الإنشاء",
    report_status: "الحالة",
    reason: "السبب",
    mark_reviewed: "تحديد كمراجع",
    mark_resolved: "حل البلاغ",
    dismiss: "رفض",
    no_reports: "لا توجد بلاغات.",
    no_users: "لم يتم العثور على مستخدمين.",
    no_audit: "لا توجد إجراءات مسجلة بعد.",
    admin_links_sub: "مراقبة الروابط عبر المنصة.",
    admin_users_sub: "إدارة المستخدمين والصلاحيات.",
    admin_reports_sub: "مراجعة البلاغات وإدارتها.",
    search: "بحث",
    loading: "جارٍ التحميل...",
    error_generic: "حدث خطأ ما.",
    link_created: "تم إنشاء الرابط بنجاح.",
    link_updated: "تم تحديث الرابط.",
    link_deleted: "تم حذف الرابط.",
    check_done: "تم فحص الرابط.",
    sign_in_title: "تسجيل الدخول",
    sign_in_sub: "مرحبًا بعودتك. روابطك بانتظارك.",
    password: "كلمة المرور",
    forgot_password: "نسيت كلمة المرور؟",
    create_account: "إنشاء حساب",
    register_title: "أنشئ حسابك",
    register_sub: "ابدأ تتبع ما تفعله روابطك فعليًا.",
    have_account: "لديك حساب بالفعل؟",
    reset_title: "استعادة كلمة المرور",
    reset_sub: "أدخل بريدك الإلكتروني وسننشئ رابط إعادة تعيين.",
    send_reset: "إرسال رابط الاستعادة",
    reset_sent: "إذا كان البريد موجودًا، تم إنشاء رابط إعادة التعيين. في وضع التطوير ستجده في console السيرفر.",
    back_to_signin: "العودة لتسجيل الدخول",
    new_password_title: "اختر كلمة مرور جديدة",
    new_password_sub: "استخدم 8 أحرف على الأقل.",
    reset_password_btn: "إعادة تعيين كلمة المرور",
    missing_token: "رمز إعادة التعيين مفقود. اطلب رابطًا جديدًا.",
    invalid_credentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    email_in_use: "البريد الإلكتروني مستخدم بالفعل.",
    registration_failed: "فشل إنشاء الحساب.",
    weak_password: "استخدم 8 أحرف على الأقل.",
    app_tagline: "ذكاء الروابط",
    preview_real: "بيانات حقيقية",
    preview_total: "إجمالي الروابط",
    preview_clicks: "النقرات",
    preview_unique: "زوار فريدون",
    preview_broken: "روابط معطلة",
    preview_recent: "أحدث الروابط",
    start_tracking: "ابدأ تتبع روابطك بذكاء",
    start_tracking_sub: "أنشئ حسابك، أضف أول لينك، وشوف البيانات الحقيقية فورًا.",
    privacy_hint: "تقدير يحترم الخصوصية بدون تخزين IP",
    admin_note: "من هنا الأدمن يتابع المنصة، يدير المستخدمين، يراقب الروابط، ويراجع البلاغات. استخدم التبويبات بالأعلى.",
    direct_traffic: "مباشر",
    device_desktop: "كمبيوتر",
    device_mobile: "موبايل",
    device_tablet: "تابلت",
    device_bot: "بوت",
    device_other: "أخرى",
    device_unknown: "غير معروف",
    role_admin: "أدمن",
    role_user: "مستخدم",
    report_open: "مفتوح",
    report_reviewed: "قيد المراجعة",
    report_resolved: "تم الحل",
    report_dismissed: "مرفوض",
    toggle_theme: "تبديل المظهر",
    toggle_language: "تبديل اللغة",
    replay_intro: "إعادة المقدمة",
    intro_skip: "تخطي المقدمة",
    intro_tagline: "ذكاء الروابط",
    err_validation: "راجع البيانات اللي دخلتها.",
    err_not_found: "مش لاقيين العنصر ده.",
    err_forbidden: "مالكش صلاحية تعمل كده.",
    err_unauthorized: "سجّل الدخول الأول.",
    err_conflict: "العنصر ده موجود بالفعل.",
    err_invalid_token: "رابط الاستعادة غير صالح أو انتهت صلاحيته.",
    err_internal: "حصل خطأ عندنا. جرّب تاني.",
    err_bad_request: "الطلب ده ماتنفذش.",
  },
};

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: string) => string;
  dir: "ltr" | "rtl";
  locale: string;
  formatNumber: (n: number | null | undefined) => string;
  formatDate: (value: string | number | Date, opts?: Intl.DateTimeFormatOptions) => string;
  formatDateTime: (value: string | number | Date) => string;
  apiError: (payload: unknown, fallbackKey?: string) => string;
  deviceLabel: (value: string | null | undefined) => string;
  countryLabel: (value: string | null | undefined) => string;
};

const LanguageContext = createContext<Ctx | null>(null);

/** Seeded/legacy country names → Arabic. ISO codes are handled by Intl.DisplayNames. */
const COUNTRY_AR: Record<string, string> = {
  Egypt: "مصر",
  "Saudi Arabia": "السعودية",
  "United Arab Emirates": "الإمارات",
  "United States": "الولايات المتحدة",
  Germany: "ألمانيا",
  "United Kingdom": "المملكة المتحدة",
  India: "الهند",
  Turkey: "تركيا",
  France: "فرنسا",
  Spain: "إسبانيا",
  Italy: "إيطاليا",
  Netherlands: "هولندا",
  Canada: "كندا",
  Brazil: "البرازيل",
  Japan: "اليابان",
  China: "الصين",
  Russia: "روسيا",
  Nigeria: "نيجيريا",
  Kenya: "كينيا",
  Morocco: "المغرب",
  Algeria: "الجزائر",
  Tunisia: "تونس",
  Jordan: "الأردن",
  Kuwait: "الكويت",
  Qatar: "قطر",
  Bahrain: "البحرين",
  Oman: "عمان",
  Lebanon: "لبنان",
  Iraq: "العراق",
  Pakistan: "باكستان",
  Indonesia: "إندونيسيا",
};

const API_ERROR_KEYS: Record<string, string> = {
  VALIDATION_ERROR: "err_validation",
  NOT_FOUND: "err_not_found",
  FORBIDDEN: "err_forbidden",
  UNAUTHORIZED: "err_unauthorized",
  CONFLICT: "err_conflict",
  INVALID_TOKEN: "err_invalid_token",
  INTERNAL_ERROR: "err_internal",
  BAD_REQUEST: "err_bad_request",
};

export function LanguageProvider({
  children,
  initialLang = "en",
}: {
  children: React.ReactNode;
  initialLang?: Lang;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  function applyLang(l: Lang) {
    if (typeof document === "undefined") return;
    document.documentElement.lang = l;
    document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
    document.documentElement.classList.toggle("lang-ar", l === "ar");
    document.documentElement.classList.toggle("lang-en", l === "en");
    document.body.classList.remove("ui-mode-transition");
    void document.body.offsetWidth;
    document.body.classList.add("ui-mode-transition");
    window.setTimeout(() => document.body.classList.remove("ui-mode-transition"), 320);
    document.cookie = `ls-lang=${l}; path=/; max-age=31536000; samesite=lax`;
    // Re-assert the theme class: a server re-render can replace the <html>
    // class list, which would otherwise flash the wrong theme. The intro
    // flag is document-scoped and is managed by the Intro component.
    try {
      const theme = localStorage.getItem("ls-theme");
      if (theme) document.documentElement.classList.toggle("dark", theme === "dark");
    } catch {}
    document.title =
      l === "ar"
        ? "LinkScope — ذكاء الروابط"
        : "LinkScope — Smart Link Intelligence";
  }

  function setLang(l: Lang) {
    setLangState(l);
    applyLang(l);
  }

  const value = useMemo<Ctx>(() => {
    const locale = lang === "ar" ? "ar-EG-u-nu-latn" : "en-US";
    const dictForLang = dict[lang];

    const t = (k: string) => dictForLang[k] ?? dict.en[k] ?? k;

    const formatNumber = (n: number | null | undefined) => {
      if (typeof n !== "number" || !Number.isFinite(n)) return "";
      return new Intl.NumberFormat(locale).format(n);
    };

    const formatDate = (
      value: string | number | Date,
      opts?: Intl.DateTimeFormatOptions,
    ) => {
      const d = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(d.getTime())) return "";
      return new Intl.DateTimeFormat(
        locale,
        opts ?? { year: "numeric", month: "short", day: "numeric" },
      ).format(d);
    };

    const formatDateTime = (value: string | number | Date) =>
      formatDate(value, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

    const apiError = (payload: unknown, fallbackKey = "error_generic") => {
      const code = (payload as { error?: { code?: string } } | null)?.error?.code;
      const key = code ? API_ERROR_KEYS[code] : undefined;
      return t(key ?? fallbackKey);
    };

    const deviceLabel = (value: string | null | undefined) => {
      const raw = String(value ?? "").trim().toLowerCase();
      const key = `device_${raw || "unknown"}`;
      return dictForLang[key] ?? dict.en[key] ?? (value ? String(value) : t("device_unknown"));
    };

    const countryLabel = (value: string | null | undefined) => {
      const raw = String(value ?? "").trim();
      if (!raw || raw.toLowerCase() === "unknown") return t("unknown");
      if (/^[A-Za-z]{2}$/.test(raw)) {
        try {
          const display = new Intl.DisplayNames([lang === "ar" ? "ar" : "en"], {
            type: "region",
          });
          return display.of(raw.toUpperCase()) || raw;
        } catch {
          return raw;
        }
      }
      if (lang === "ar" && COUNTRY_AR[raw]) return COUNTRY_AR[raw];
      return raw;
    };

    return {
      lang,
      setLang,
      t,
      dir: lang === "ar" ? "rtl" : "ltr",
      locale,
      formatNumber,
      formatDate,
      formatDateTime,
      apiError,
      deviceLabel,
      countryLabel,
    };
    // setLang is stable enough for this app (no stale state concerns).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
