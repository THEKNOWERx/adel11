/**
 * Synthetic Operational Datasets for MED-RESCUE Internal Operations Dashboard
 *
 * All records strictly use synthetic, authorized test coordinates and identifiers
 * within the Hashemite Kingdom of Jordan (Amman, Zarqa, Irbid, Aqaba, Balqa, Karak).
 * Strictly zero real-world emergency dispatch operations.
 */

export interface IncidentRecord {
  id: string;
  incidentNumber: string;
  category: string;
  severityLevel: 'ESI_1' | 'ESI_2' | 'ESI_3' | 'ESI_4' | 'ESI_5';
  governorate: string;
  latitude: number;
  longitude: number;
  status:
    | 'SUBMITTED'
    | 'PENDING_REVIEW'
    | 'UNDER_REVIEW'
    | 'APPROVED'
    | 'ASSIGNED'
    | 'ACCEPTED'
    | 'EN_ROUTE'
    | 'ARRIVED'
    | 'IN_PROGRESS'
    | 'COMPLETED'
    | 'CANCELLED';
  description: string;
  citizenPhoneMasked: string;
  assignedResponderId: string | null;
  assignedResponderName: string | null;
  assignedOrganizationId: string | null;
  assignedOrganizationName: string | null;
  reportedAt: string;
  resolvedAt?: string | null;
  version: number;
  isSimulated: boolean;
}

export interface ResponderRecord {
  id: string;
  userId: string;
  fullName: string;
  profession: 'PARAMEDIC' | 'PHYSICIAN' | 'NURSE' | 'EMT' | 'CERTIFIED_VOLUNTEER';
  licenseNumber: string;
  phone: string;
  organizationId: string;
  organizationName: string;
  isOnDuty: boolean;
  dutySessionId?: string | null;
  operatingRadiusMeters: number;
  verificationStatus: 'VERIFIED' | 'PENDING' | 'SUSPENDED' | 'REJECTED';
  currentLocation?: {
    latitude: number;
    longitude: number;
    accuracyMeters: number;
    recordedAt: string;
    isLive: boolean;
    freshnessStatus: 'LIVE' | 'STALE' | 'OFFLINE';
  } | null;
}

export interface OrganizationRecord {
  id: string;
  nameAr: string;
  nameEn: string;
  code: string;
  orgType:
    | 'MINISTRY_OF_HEALTH'
    | 'ROYAL_MEDICAL_SERVICES'
    | 'PRIVATE_HOSPITAL'
    | 'RED_CRESCENT'
    | 'DISPATCH_CENTER';
  governorate: string;
  activeRespondersCount: number;
  totalIncidentsHandled: number;
  isActive: boolean;
}

export interface FacilityRecord {
  id: string;
  nameAr: string;
  nameEn: string;
  type: string;
  governorate: string;
  addressAr: string;
  latitude: number;
  longitude: number;
  phone: string;
  isOpen247: boolean;
  emergencyServices: boolean;
  isVerified: boolean;
  occupancyRate?: number;
}

export interface MedicalReviewItem {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  category: string;
  authorName: string;
  reviewerName?: string | null;
  reviewStatus: 'DRAFT' | 'CLINICAL_REVIEW' | 'APPROVED' | 'PUBLISHED' | 'REJECTED';
  version: number;
  lastReviewedAt: string;
  complianceRating: number;
}

export interface UserManagementRecord {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  role: 'system_admin' | 'dispatcher' | 'medical_supervisor' | 'org_admin' | 'facility_admin';
  organizationName: string;
  isActive: boolean;
  lastLoginAt: string;
}

export interface AuditLogRecord {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  correlationId: string;
  ipAddress: string;
  details: string;
}

export interface SecurityEventRecord {
  id: string;
  timestamp: string;
  eventType:
    | 'FAILED_LOGIN'
    | 'BRUTE_FORCE_BLOCK'
    | 'CROSS_TENANT_BLOCKED'
    | 'SESSION_REVOKED'
    | 'TAMPERED_TOKEN';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  sourceIp: string;
  targetedUserPhone?: string;
  description: string;
  isMitigated: boolean;
}

export const SYNTHETIC_INCIDENTS: IncidentRecord[] = [
  {
    id: 'inc-101',
    incidentNumber: 'JO-AMM-2026-0042',
    category: 'CARDIAC',
    severityLevel: 'ESI_1',
    governorate: 'Amman',
    latitude: 31.9566,
    longitude: 35.9122,
    status: 'IN_PROGRESS',
    description: 'اشتباه توقف قلب وتنفس - شخص فاقد للوعي في مبنى تجاري (الدوار الثالث)',
    citizenPhoneMasked: '079****321',
    assignedResponderId: 'resp-001',
    assignedResponderName: 'أحمد النجار (مسعف متقدم)',
    assignedOrganizationId: 'org-moh-01',
    assignedOrganizationName: 'وزارة الصحة - مديرية الإسعاف',
    reportedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    version: 4,
    isSimulated: true,
  },
  {
    id: 'inc-102',
    incidentNumber: 'JO-AMM-2026-0045',
    category: 'CHOKING',
    severityLevel: 'ESI_2',
    governorate: 'Amman',
    latitude: 31.9753,
    longitude: 35.8587,
    status: 'ACCEPTED',
    description: 'انسداد مجرى التنفس لطفل في مطعم - صعوبة تنفس حادة وزرقة في الأطراف',
    citizenPhoneMasked: '078****994',
    assignedResponderId: 'resp-002',
    assignedResponderName: 'سارة العبداللات (EMT)',
    assignedOrganizationId: 'org-moh-01',
    assignedOrganizationName: 'وزارة الصحة - مديرية الإسعاف',
    reportedAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    version: 2,
    isSimulated: true,
  },
  {
    id: 'inc-103',
    incidentNumber: 'JO-ZRQ-2026-0019',
    category: 'TRAUMA',
    severityLevel: 'ESI_2',
    governorate: 'Zarqa',
    latitude: 32.0608,
    longitude: 36.0942,
    status: 'PENDING_REVIEW',
    description: 'حادث تصادم مروري بين مركبتين - إصابة راكب بنزيف في الرأس ورضوض متعددة',
    citizenPhoneMasked: '077****552',
    assignedResponderId: null,
    assignedResponderName: null,
    assignedOrganizationId: null,
    assignedOrganizationName: null,
    reportedAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    version: 1,
    isSimulated: true,
  },
  {
    id: 'inc-104',
    incidentNumber: 'JO-IRB-2026-0028',
    category: 'BURNS',
    severityLevel: 'ESI_3',
    governorate: 'Irbid',
    latitude: 32.5568,
    longitude: 35.8469,
    status: 'APPROVED',
    description: 'حروق ماء ساخن من الدرجة الثانية في الذراع لطفل عمره 5 سنوات',
    citizenPhoneMasked: '079****881',
    assignedResponderId: null,
    assignedResponderName: null,
    assignedOrganizationId: 'org-jrc-01',
    assignedOrganizationName: 'الهلال الأحمر الأردني',
    reportedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    version: 2,
    isSimulated: true,
  },
  {
    id: 'inc-105',
    incidentNumber: 'JO-AMM-2026-0038',
    category: 'STROKE',
    severityLevel: 'ESI_1',
    governorate: 'Amman',
    latitude: 31.9632,
    longitude: 35.9014,
    status: 'COMPLETED',
    description:
      'أعراض جلطة دماغية حادة (FAST) - صعوبة نطق وخزل في الجانب الأيمن، تم الإسعاف والتحويل لمستشفى الأردن',
    citizenPhoneMasked: '079****112',
    assignedResponderId: 'resp-001',
    assignedResponderName: 'أحمد النجار (مسعف متقدم)',
    assignedOrganizationId: 'org-moh-01',
    assignedOrganizationName: 'وزارة الصحة - مديرية الإسعاف',
    reportedAt: new Date(Date.now() - 140 * 60 * 1000).toISOString(),
    resolvedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    version: 6,
    isSimulated: true,
  },
  {
    id: 'inc-106',
    incidentNumber: 'JO-AQB-2026-0009',
    category: 'ALLERGIC',
    severityLevel: 'ESI_2',
    governorate: 'Aqaba',
    latitude: 29.5321,
    longitude: 35.0063,
    status: 'EN_ROUTE',
    description: 'صدمة تحسسية تأقية حادة بعد تناول مأكولات بحرية - ضيق تنفس حاد وتورم في الوجه',
    citizenPhoneMasked: '077****773',
    assignedResponderId: 'resp-004',
    assignedResponderName: 'فيصل الزعبي (مسعف طوارئ)',
    assignedOrganizationId: 'org-rms-01',
    assignedOrganizationName: 'الخدمات الطبية الملكية',
    reportedAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    version: 3,
    isSimulated: true,
  },
];

export const SYNTHETIC_RESPONDERS: ResponderRecord[] = [
  {
    id: 'resp-001',
    userId: 'u-resp-1',
    fullName: 'أحمد النجار',
    profession: 'PARAMEDIC',
    licenseNumber: 'JMA-PARAMEDIC-8821',
    phone: '0791234567',
    organizationId: 'org-moh-01',
    organizationName: 'وزارة الصحة - مديرية الإسعاف',
    isOnDuty: true,
    dutySessionId: 'sess-001',
    operatingRadiusMeters: 5000,
    verificationStatus: 'VERIFIED',
    currentLocation: {
      latitude: 31.9566,
      longitude: 35.9122,
      accuracyMeters: 4.5,
      recordedAt: new Date(Date.now() - 25 * 1000).toISOString(), // 25s ago -> LIVE
      isLive: true,
      freshnessStatus: 'LIVE',
    },
  },
  {
    id: 'resp-002',
    userId: 'u-resp-2',
    fullName: 'سارة العبداللات',
    profession: 'EMT',
    licenseNumber: 'JMA-EMT-9942',
    phone: '0789876543',
    organizationId: 'org-moh-01',
    organizationName: 'وزارة الصحة - مديرية الإسعاف',
    isOnDuty: true,
    dutySessionId: 'sess-002',
    operatingRadiusMeters: 5000,
    verificationStatus: 'VERIFIED',
    currentLocation: {
      latitude: 31.9753,
      longitude: 35.8587,
      accuracyMeters: 6.0,
      recordedAt: new Date(Date.now() - 110 * 1000).toISOString(), // 110s ago -> STALE
      isLive: false,
      freshnessStatus: 'STALE',
    },
  },
  {
    id: 'resp-003',
    userId: 'u-resp-3',
    fullName: 'د. طارق المجالي',
    profession: 'PHYSICIAN',
    licenseNumber: 'JMA-PHYS-1029',
    phone: '0795551234',
    organizationId: 'org-jrc-01',
    organizationName: 'الهلال الأحمر الأردني',
    isOnDuty: false,
    dutySessionId: null,
    operatingRadiusMeters: 8000,
    verificationStatus: 'VERIFIED',
    currentLocation: null,
  },
  {
    id: 'resp-004',
    userId: 'u-resp-4',
    fullName: 'فيصل الزعبي',
    profession: 'PARAMEDIC',
    licenseNumber: 'RMS-EMT-4401',
    phone: '0773339900',
    organizationId: 'org-rms-01',
    organizationName: 'الخدمات الطبية الملكية',
    isOnDuty: true,
    dutySessionId: 'sess-004',
    operatingRadiusMeters: 10000,
    verificationStatus: 'VERIFIED',
    currentLocation: {
      latitude: 29.5321,
      longitude: 35.0063,
      accuracyMeters: 5.0,
      recordedAt: new Date(Date.now() - 40 * 1000).toISOString(),
      isLive: true,
      freshnessStatus: 'LIVE',
    },
  },
  {
    id: 'resp-005',
    userId: 'u-resp-5',
    fullName: 'خالد بني هاني',
    profession: 'CERTIFIED_VOLUNTEER',
    licenseNumber: 'VOL-IRB-2026',
    phone: '0798884422',
    organizationId: 'org-jrc-01',
    organizationName: 'الهلال الأحمر الأردني',
    isOnDuty: false,
    dutySessionId: null,
    operatingRadiusMeters: 3000,
    verificationStatus: 'PENDING',
    currentLocation: null,
  },
];

export const SYNTHETIC_ORGANIZATIONS: OrganizationRecord[] = [
  {
    id: 'org-moh-01',
    nameAr: 'وزارة الصحة الأردنية - مديرية الإسعاف والطوارئ',
    nameEn: 'Ministry of Health - Emergency Directorate',
    code: 'MOH-EMS-01',
    orgType: 'MINISTRY_OF_HEALTH',
    governorate: 'Amman',
    activeRespondersCount: 24,
    totalIncidentsHandled: 412,
    isActive: true,
  },
  {
    id: 'org-rms-01',
    nameAr: 'الخدمات الطبية الملكية - قيادة الطبابة الميدانية',
    nameEn: 'Royal Medical Services - Field Ambulance Command',
    code: 'RMS-FIELD-01',
    orgType: 'ROYAL_MEDICAL_SERVICES',
    governorate: 'Amman',
    activeRespondersCount: 18,
    totalIncidentsHandled: 298,
    isActive: true,
  },
  {
    id: 'org-jrc-01',
    nameAr: 'جمعية الهلال الأحمر الأردني - فرق الإغاثة الميدانية',
    nameEn: 'Jordan Red Crescent Society - Relief Units',
    code: 'JRC-RELIEF-01',
    orgType: 'RED_CRESCENT',
    governorate: 'Irbid',
    activeRespondersCount: 12,
    totalIncidentsHandled: 145,
    isActive: true,
  },
  {
    id: 'org-priv-01',
    nameAr: 'مجموعة مستشفيات القطاع الخاص المعتمدة (عمان)',
    nameEn: 'Private Hospital Emergency Alliance',
    code: 'PVT-HOSP-AMM',
    orgType: 'PRIVATE_HOSPITAL',
    governorate: 'Amman',
    activeRespondersCount: 8,
    totalIncidentsHandled: 89,
    isActive: true,
  },
];

export const SYNTHETIC_FACILITIES: FacilityRecord[] = [
  {
    id: 'fac-001',
    nameAr: 'مستشفى البشير الحكومي',
    nameEn: 'Al-Bashir Hospital',
    type: 'emergency_hospital',
    governorate: 'Amman',
    addressAr: 'الأشرفية، عمان',
    latitude: 31.9392,
    longitude: 35.9405,
    phone: '064772111',
    isOpen247: true,
    emergencyServices: true,
    isVerified: true,
    occupancyRate: 88,
  },
  {
    id: 'fac-002',
    nameAr: 'مدينة الحسين الطبية (مستشفى الحسين)',
    nameEn: 'King Hussein Medical Center',
    type: 'emergency_hospital',
    governorate: 'Amman',
    addressAr: 'شارع الملك عبد الله الثاني، دابوق',
    latitude: 31.9842,
    longitude: 35.8344,
    phone: '065804804',
    isOpen247: true,
    emergencyServices: true,
    isVerified: true,
    occupancyRate: 76,
  },
  {
    id: 'fac-003',
    nameAr: 'مستشفى الأمير حمزة',
    nameEn: 'Prince Hamza Hospital',
    type: 'emergency_hospital',
    governorate: 'Amman',
    addressAr: 'طبربور، الهاشمي الشمالي',
    latitude: 31.9866,
    longitude: 35.9458,
    phone: '065051000',
    isOpen247: true,
    emergencyServices: true,
    isVerified: true,
    occupancyRate: 64,
  },
  {
    id: 'fac-004',
    nameAr: 'مستشفى الملك المؤسس عبد الله الجامعي',
    nameEn: 'King Abdullah University Hospital',
    type: 'emergency_hospital',
    governorate: 'Irbid',
    addressAr: 'الرمثا، جامعة العلوم والتكنولوجيا',
    latitude: 32.4939,
    longitude: 35.9867,
    phone: '027200600',
    isOpen247: true,
    emergencyServices: true,
    isVerified: true,
    occupancyRate: 82,
  },
  {
    id: 'fac-005',
    nameAr: 'مستشفى الأمير هاشم بن عبد الله الثاني العسكري',
    nameEn: 'Prince Hashem Military Hospital',
    type: 'emergency_hospital',
    governorate: 'Aqaba',
    addressAr: 'شارع السلام، العقبة',
    latitude: 29.5489,
    longitude: 35.0139,
    phone: '032092000',
    isOpen247: true,
    emergencyServices: true,
    isVerified: true,
    occupancyRate: 58,
  },
];

export const SYNTHETIC_MEDICAL_REVIEWS: MedicalReviewItem[] = [
  {
    id: 'med-01',
    slug: 'cpr-adult-cardiac-arrest',
    titleAr: 'الإنعاش القلبي الرئوي للبالغين في حالات توقف القلب المفاجئ',
    titleEn: 'Adult CPR for Sudden Cardiac Arrest',
    category: 'cpr-cardiac',
    authorName: 'فريق التحرير الطبي',
    reviewerName: 'د. ليلى قطيشات (نقابة الأطباء)',
    reviewStatus: 'PUBLISHED',
    version: 3,
    lastReviewedAt: '2026-01-15',
    complianceRating: 100,
  },
  {
    id: 'med-02',
    slug: 'choking-foreign-body-airway-obstruction',
    titleAr: 'إسعاف الغصة وانسداد مجرى الهواء ومناورة هايمليخ',
    titleEn: 'Choking & Heimlich Maneuver Protocol',
    category: 'choking',
    authorName: 'فريق التحرير الطبي',
    reviewerName: 'د. ليلى قطيشات (نقابة الأطباء)',
    reviewStatus: 'PUBLISHED',
    version: 2,
    lastReviewedAt: '2026-01-20',
    complianceRating: 100,
  },
  {
    id: 'med-03',
    slug: 'severe-external-hemorrhage-tourniquet',
    titleAr: 'وقف النزيف الشرياني الحاد وتطبيق العاصبة الطبية',
    titleEn: 'Severe Bleeding & Tourniquet Application',
    category: 'severe-bleeding',
    authorName: 'فريق الإسعاف المتقدم',
    reviewerName: 'د. محمود الفايز (استشاري طوارئ)',
    reviewStatus: 'APPROVED',
    version: 2,
    lastReviewedAt: '2026-02-02',
    complianceRating: 98,
  },
  {
    id: 'med-04',
    slug: 'burns-thermal-chemical-management',
    titleAr: 'إسعاف الحروق الحرارية والكيميائية وتصنيف الدرجات',
    titleEn: 'Thermal and Chemical Burn Management',
    category: 'burns',
    authorName: 'د. سامر حداد',
    reviewerName: null,
    reviewStatus: 'CLINICAL_REVIEW',
    version: 1,
    lastReviewedAt: '2026-02-14',
    complianceRating: 92,
  },
];

export const SYNTHETIC_USERS: UserManagementRecord[] = [
  {
    id: 'usr-001',
    fullName: 'عمر القاسم',
    phone: '0790001122',
    email: 'admin.omar@medrescue.jo',
    role: 'system_admin',
    organizationName: 'وزارة الصحة الأردنية',
    isActive: true,
    lastLoginAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  },
  {
    id: 'usr-002',
    fullName: 'رانية النمري',
    phone: '0793334455',
    email: 'dispatch.rania@medrescue.jo',
    role: 'dispatcher',
    organizationName: 'وزارة الصحة - مديرية الإسعاف',
    isActive: true,
    lastLoginAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  },
  {
    id: 'usr-003',
    fullName: 'د. ليث المعايطة',
    phone: '0787778899',
    email: 'supervisor.laith@medrescue.jo',
    role: 'medical_supervisor',
    organizationName: 'الخدمات الطبية الملكية',
    isActive: true,
    lastLoginAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'usr-004',
    fullName: 'يوسف شريم',
    phone: '0772223344',
    email: 'org.yousef@redcrescent.jo',
    role: 'org_admin',
    organizationName: 'الهلال الأحمر الأردني',
    isActive: true,
    lastLoginAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
  },
];

export const SYNTHETIC_AUDIT_LOGS: AuditLogRecord[] = [
  {
    id: 'aud-01',
    timestamp: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    actorName: 'رانية النمري (مرسلة طوارئ)',
    actorRole: 'dispatcher',
    action: 'incident:assign',
    resourceType: 'incident',
    resourceId: 'JO-AMM-2026-0042',
    correlationId: 'inc-asn-0042',
    ipAddress: '212.35.68.10',
    details: 'إسناد بلاغ إنعاش قلبي إلى المسعف أحمد النجار (وحدة دراجة نارية الدوار الثالث)',
  },
  {
    id: 'aud-02',
    timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    actorName: 'عمر القاسم (مدير النظام)',
    actorRole: 'system_admin',
    action: 'responder:verify',
    resourceType: 'responder_profile',
    resourceId: 'resp-001',
    correlationId: 'ver-resp-001',
    ipAddress: '212.35.68.1',
    details: 'اعتماد ترخيص مزاولة المهنة JMA-PARAMEDIC-8821 وتفعيل الحساب الميداني',
  },
  {
    id: 'aud-03',
    timestamp: new Date(Date.now() - 32 * 60 * 1000).toISOString(),
    actorName: 'رانية النمري (مرسلة طوارئ)',
    actorRole: 'dispatcher',
    action: 'responder_location:view',
    resourceType: 'responder_location',
    resourceId: 'resp-001',
    correlationId: 'loc-view-resp-001',
    ipAddress: '212.35.68.10',
    details: 'عرض إحداثيات المسعف الميداني أحمد النجار أثناء التوجه للبلاغ',
  },
  {
    id: 'aud-04',
    timestamp: new Date(Date.now() - 65 * 60 * 1000).toISOString(),
    actorName: 'د. ليث المعايطة (مشرف سريري)',
    actorRole: 'medical_supervisor',
    action: 'medical_content:approve',
    resourceType: 'first_aid_article',
    resourceId: 'med-03',
    correlationId: 'med-appr-03',
    ipAddress: '194.165.132.5',
    details: 'المصادقة السريرية على بروتوكول وقف النزيف الشرياني وتطبيق العاصبة',
  },
];

export const SYNTHETIC_SECURITY_EVENTS: SecurityEventRecord[] = [
  {
    id: 'sec-01',
    timestamp: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    eventType: 'CROSS_TENANT_BLOCKED',
    severity: 'HIGH',
    sourceIp: '192.168.4.15',
    description:
      'تم حظر محاولة استعلام عبر المنظمات: مستخدم من الهلال الأحمر حاول الوصول لبلاغات الخدمات الطبية الملكية',
    isMitigated: true,
  },
  {
    id: 'sec-02',
    timestamp: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
    eventType: 'BRUTE_FORCE_BLOCK',
    severity: 'CRITICAL',
    sourceIp: '82.212.90.11',
    targetedUserPhone: '079****001',
    description:
      'تم حظر عنوان IP تلقائياً لتجاوز الحد الأقصى لمحاولات إدخال رمز التحقق OTP (5 محاولات خاطئة متتالية)',
    isMitigated: true,
  },
  {
    id: 'sec-03',
    timestamp: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
    eventType: 'SESSION_REVOKED',
    severity: 'MEDIUM',
    sourceIp: '212.35.68.10',
    description: 'تم إنهاء الجلسة عن بعد لمسعف ميداني لانتهاء ساعات المناوبة المعتمدة (8 ساعات)',
    isMitigated: true,
  },
];
