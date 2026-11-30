import React, { useState, useEffect } from 'react';
import { api, type MembershipPlan, type PaymentSettingResponse, type PaymentData, type DonationRegistrationData } from '../../services/api';
import { imageUrl } from '../../services/galleryApi';
import ConfirmModal, { type ConfirmState } from '../../components/ConfirmModal';
import {
  CreditCard,
  QrCode,
  Users,
  CheckCircle2,
  XCircle,
  Pencil,
  Save,
  Upload,
  Search,
  Filter,
  Eye,
  ChevronDown,
  ChevronUp,
  Calendar,
  X,
  RefreshCw,
  Crown,
  AlertCircle,
  Loader2
} from 'lucide-react';

type EnrichedPaymentData = PaymentData & {
  donationDetails?: DonationRegistrationData;
};

const isDonationPayment = (p: PaymentData): boolean => {
  const regType = (p.registrationType || '').toUpperCase();
  const memType = (p.membershipType || '').toLowerCase();
  return regType === 'DONATION' || memType.includes('donation') || memType.includes('देणगी');
};

const extractDonorMessage = (rawMessage?: string | null): string => {
  if (!rawMessage) return '';
  if (rawMessage.startsWith('उद्देश:')) {
    const nl = rawMessage.indexOf('\n');
    return nl >= 0 ? rawMessage.slice(nl + 1).trim() : '';
  }
  return rawMessage.trim();
};

const convertDigitsToMarathi = (str: string | number): string => {
  const marathiDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(str).replace(/[0-9]/g, (w) => marathiDigits[parseInt(w, 10)]);
};

const DONATION_FILTER_TYPES = [
  { code: 'GENERAL', label: 'सर्वसाधारण निधी / समाजोपयोगी कार्य' },
  { code: 'EDUCATION', label: 'शिक्षण सहाय्य व शिष्यवृत्ती' },
  { code: 'MEDICAL', label: 'वैद्यकीय मदत व आरोग्य शिबीर' },
  { code: 'DISASTER', label: 'आपत्ती व्यवस्थापन व मदत निधी' },
  { code: 'CULTURAL', label: 'सांस्कृतिक व सामाजिक कार्यक्रम' },
  { code: 'OTHER', label: 'इतर देणगी उद्देश (Other)' },
];

const normalizeDonationPurposeCode = (code?: string | null): string => {
  const c = (code || '').trim().toUpperCase();
  if (c === 'GENERAL_FUND') return 'GENERAL';
  return c;
};

export const AdminPaymentsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'plans' | 'qr' | 'list'>('list');

  // Plans state
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [editingPlanCode, setEditingPlanCode] = useState<string | null>(null);
  const [editingAmount, setEditingAmount] = useState<string>('');
  const [planSuccessMsg, setPlanSuccessMsg] = useState<string | null>(null);

  // QR & UPI Settings state
  const [qrSettings, setQrSettings] = useState<PaymentSettingResponse | null>(null);
  const [newUpiId, setNewUpiId] = useState<string>('');

  const [newPayeeName, setNewPayeeName] = useState<string>('');
  const [newQrFile, setNewQrFile] = useState<File | null>(null);
  const [qrPreview, setQrPreview] = useState<string | null>(null);
  const [savingQr, setSavingQr] = useState<boolean>(false);
  const [qrSuccessMsg, setQrSuccessMsg] = useState<string | null>(null);

  // Payments Table state
  const initialCached = api.getCachedPayments();
  const [payments, setPayments] = useState<EnrichedPaymentData[]>(initialCached || []);
  const [donations, setDonations] = useState<DonationRegistrationData[]>([]);
  const [loading, setLoading] = useState<boolean>(!initialCached);
  const [paymentCategoryTab, setPaymentCategoryTab] = useState<'marriage' | 'member' | 'shibir' | 'donation'>('marriage');
  const [donationPurposeFilter, setDonationPurposeFilter] = useState<string>('ALL');
  const [expandedDonationId, setExpandedDonationId] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<string>('सर्व');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  // Modals state
  const [viewScreenshotUrl, setViewScreenshotUrl] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});
  const [rejectModalPaymentId, setRejectModalPaymentId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, message: '', onConfirm: () => { } });
  const closeConfirm = () => setConfirmState(prev => ({ ...prev, open: false }));

  // Load Data
  const loadPlans = async () => {
    try {
      const data = await api.getMembershipPlans();
      setPlans(data);
    } catch (err: any) {
      console.error('Error loading plans:', err);
    }
  };

  const loadQrSettings = async () => {
    try {
      const data = await api.getPaymentQrSettings();
      setQrSettings(data);
      setNewUpiId(data.upiId || '');
      setNewPayeeName(data.payeeName || '');
    } catch (err: any) {
      console.error('Error loading QR settings:', err);
    }
  };

  const loadPayments = async () => {
    try {
      const [allPay, allMem, allMar, allShi, allDon] = await Promise.all([
        api.getAllPayments(true).catch(() => []),
        api.getAllMembers().catch(() => []),
        api.getAllMarriages().catch(() => []),
        api.getAllShibirs().catch(() => []),
        api.getAllDonations().catch(() => []),
      ]);

      const enriched: EnrichedPaymentData[] = allPay.map((p) => {
        let name = p.memberName;
        let mobile = p.memberMobile;
        let screenshotUrl = p.screenshotUrl;
        let donationPurposeId = p.donationPurposeId;
        let donationPurposeCode = p.donationPurposeCode;
        let donationPurposeNameMr = p.donationPurposeNameMr;
        let donationCustomPurpose = p.donationCustomPurpose;
        let donationDetails: DonationRegistrationData | undefined;
        const regType = (p.registrationType || '').toUpperCase();
        const regId = p.registrationId || p.memberId;

        if (regType === 'DONATION' || (p.membershipType || '').toLowerCase().includes('donation')) {
          const foundDon = allDon.find(d => d.id === regId);
          if (foundDon) {
            donationDetails = foundDon;
            if (!name || name.startsWith('सदस्य #')) name = foundDon.fullName;
            if (!mobile) mobile = foundDon.mobile;
            if (foundDon.donationPurpose) {
              donationPurposeId = donationPurposeId ?? foundDon.donationPurpose.id;
              donationPurposeCode = donationPurposeCode || foundDon.donationPurpose.code;
              donationPurposeNameMr = donationPurposeNameMr || foundDon.donationPurpose.nameMr;
            }
            if (!donationCustomPurpose && foundDon.message && foundDon.message.startsWith('उद्देश:')) {
              const nl = foundDon.message.indexOf('\n');
              const extracted = (nl >= 0 ? foundDon.message.slice(0, nl) : foundDon.message)
                .replace(/^उद्देश:\s*/, '')
                .trim();
              if (extracted) donationCustomPurpose = extracted;
            }
          }
        } else if (!name || name.startsWith('सदस्य #')) {
          if (regType === 'MARRIAGE' || (p.membershipType || '').toLowerCase().includes('marriage')) {
            const found = allMar.find(m => m.id === regId);
            if (found) {
              name = found.fullName;
              mobile = found.mobile;
            }
          } else if (regType === 'SHIBIR' || (p.membershipType || '').toLowerCase().includes('shibir')) {
            const found = allShi.find(s => s.id === regId);
            if (found) {
              name = found.fullName;
              mobile = found.mobile;
              if (!screenshotUrl && found.screenshotUrl) {
                screenshotUrl = found.screenshotUrl;
              }
            }
          } else {
            const found = allMem.find(m => m.id === regId);
            if (found) {
              name = found.fullName;
              mobile = found.mobile;
            }
          }
        } else if (!screenshotUrl && (regType === 'SHIBIR' || (p.membershipType || '').toLowerCase().includes('shibir'))) {
          const found = allShi.find(s => s.id === regId);
          if (found?.screenshotUrl) {
            screenshotUrl = found.screenshotUrl;
          }
        }

        return {
          ...p,
          screenshotUrl,
          donationPurposeId,
          donationPurposeCode,
          donationPurposeNameMr,
          donationCustomPurpose,
          donationDetails,
          memberName: name || 'अर्जदार #' + (regId || p.id),
          memberMobile: mobile || p.memberMobile || '-',
        };
      });

      setBrokenImages({});
      setDonations(allDon);
      setPayments(enriched);
    } catch (err: any) {
      console.error('Error loading payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlans();
    loadQrSettings();
    loadPayments();
  }, []);

  // Save Plan Amount
  const handleSavePlan = async (planCode: string) => {
    const val = parseFloat(editingAmount);
    if (isNaN(val) || val <= 0) {
      alert('कृपया धनात्मक (Positive) रक्कम प्रविष्ट करा.');
      return;
    }

    try {
      await api.updateMembershipPlan(planCode, val);
      setEditingPlanCode(null);
      setPlanSuccessMsg('दर यशस्वीरित्या जतन केला!');
      setTimeout(() => setPlanSuccessMsg(null), 3000);
      loadPlans();
    } catch (err: any) {
      alert('दर जतन करताना त्रुटी आली: ' + (err.message || err));
    }
  };

  // Save QR Code & UPI Settings
  const handleSaveQrSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUpiId.trim()) {
      alert('UPI आयडी आवश्यक आहे.');
      return;
    }

    setSavingQr(true);
    try {
      const fd = new FormData();
      fd.append('upiId', newUpiId.trim());
      fd.append('payeeName', newPayeeName.trim());
      if (newQrFile) {
        fd.append('file', newQrFile);
      }

      const updated = await api.updatePaymentQrSettings(fd);
      setQrSettings(updated);
      setNewQrFile(null);

      setQrPreview(null);
      setQrSuccessMsg('QR कोड आणि UPI तपशील जतन केले!');
      setTimeout(() => setQrSuccessMsg(null), 3000);
    } catch (err: any) {
      alert('QR माहिती जतन करताना त्रुटी आली: ' + (err.message || err));
    } finally {
      setSavingQr(false);
    }
  };

  // Verify Payment Action
  const handleVerifyPayment = (id: number) => {
    setConfirmState({
      open: true,
      variant: 'approve',
      message: 'सदर पेमेंट पडताळलेले म्हणून चिन्हांकित करायचे का?',
      confirmText: 'मंजूर करा',
      cancelText: 'नाकारा',
      onConfirm: async () => {
        setActionLoadingId(id);
        try {
          await api.updatePaymentStatus(id, 'पडताळलेले');
          loadPayments();
        } catch (err: any) {
          alert('त्रुटी आली: ' + (err.message || err));
        } finally {
          setActionLoadingId(null);
        }
      },
      onCancel: () => {
        setRejectModalPaymentId(id);
        setRejectionReason('');
      },
    });
  };

  // Reject Payment Action
  const handleConfirmReject = async () => {
    if (!rejectModalPaymentId) return;
    setActionLoadingId(rejectModalPaymentId);
    try {
      await api.updatePaymentStatus(rejectModalPaymentId, 'नाकारलेले', rejectionReason.trim());
      setRejectModalPaymentId(null);
      setRejectionReason('');
      loadPayments();
    } catch (err: any) {
      alert('त्रुटी आली: ' + (err.message || err));
    } finally {
      setActionLoadingId(null);
    }
  };

  // Category Counts & Section Filter
  const marriagePaymentsCount = payments.filter((p) => {
    const regType = (p.registrationType || '').toUpperCase();
    const memType = (p.membershipType || '').toLowerCase();
    return regType === 'MARRIAGE' || memType.includes('marriage') || memType.includes('विवाह');
  }).length;

  const shibirPaymentsCount = payments.filter((p) => {
    const regType = (p.registrationType || '').toUpperCase();
    const memType = (p.membershipType || '').toLowerCase();
    return regType === 'SHIBIR' || memType.includes('shibir') || memType.includes('शिबीर');
  }).length;

  const donationPaymentsCount = payments.filter((p) => {
    const regType = (p.registrationType || '').toUpperCase();
    const memType = (p.membershipType || '').toLowerCase();
    return regType === 'DONATION' || memType.includes('donation') || memType.includes('देणगी');
  }).length;

  const memberPaymentsCount = payments.filter((p) => {
    const regType = (p.registrationType || '').toUpperCase();
    const memType = (p.membershipType || '').toLowerCase();
    return regType === 'MEMBER' || memType === 'annual' || memType === 'lifetime' || (
      regType !== 'MARRIAGE' && regType !== 'SHIBIR' && regType !== 'DONATION' &&
      !memType.includes('marriage') && !memType.includes('shibir') && !memType.includes('donation')
    );
  }).length;

  const sectionFilteredPayments = payments.filter((p) => {
    const regType = (p.registrationType || '').toUpperCase();
    const memType = (p.membershipType || '').toLowerCase();
    if (paymentCategoryTab === 'marriage') {
      return regType === 'MARRIAGE' || memType.includes('marriage') || memType.includes('विवाह');
    } else if (paymentCategoryTab === 'shibir') {
      return regType === 'SHIBIR' || memType.includes('shibir') || memType.includes('शिबीर');
    } else if (paymentCategoryTab === 'donation') {
      return regType === 'DONATION' || memType.includes('donation') || memType.includes('देणगी');
    } else {
      return regType === 'MEMBER' || memType === 'annual' || memType === 'lifetime' || (
        regType !== 'MARRIAGE' && regType !== 'SHIBIR' && regType !== 'DONATION' &&
        !memType.includes('marriage') && !memType.includes('shibir') && !memType.includes('donation')
      );
    }
  });

  // Filter Payments
  const filteredPayments = sectionFilteredPayments.filter((p) => {
    // Donation Type Filter (when Donation tab is active)
    if (paymentCategoryTab === 'donation' && donationPurposeFilter !== 'ALL') {
      const code = normalizeDonationPurposeCode(p.donationPurposeCode);
      const selectedMeta = DONATION_FILTER_TYPES.find(t => t.code === donationPurposeFilter);
      const codeMatches = code === donationPurposeFilter;
      const nameMatches = selectedMeta && p.donationPurposeNameMr === selectedMeta.label;
      if (!codeMatches && !nameMatches) {
        return false;
      }
    }
    // Status Filter
    if (statusFilter !== 'सर्व' && p.status !== statusFilter) {
      return false;
    }
    // Search Query (Name, Mobile, Txn ID, or Donation Purpose)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const nameMatch = p.memberName ? p.memberName.toLowerCase().includes(q) : false;
      const mobileMatch = p.memberMobile ? p.memberMobile.toLowerCase().includes(q) : false;
      const txnMatch = p.upiTxnId ? p.upiTxnId.toLowerCase().includes(q) : false;
      const purposeMatch = p.donationPurposeNameMr ? p.donationPurposeNameMr.toLowerCase().includes(q) : false;
      const customPurposeMatch = p.donationCustomPurpose ? p.donationCustomPurpose.toLowerCase().includes(q) : false;
      if (!nameMatch && !mobileMatch && !txnMatch && !purposeMatch && !customPurposeMatch) return false;
    }
    // Date Range Filter
    if (fromDate) {
      const pDate = new Date(p.paymentDate).getTime();
      const fDate = new Date(fromDate).getTime();
      if (pDate < fDate) return false;
    }
    if (toDate) {
      const pDate = new Date(p.paymentDate).getTime();
      const tDate = new Date(toDate).getTime() + 86400000; // end of day
      if (pDate > tDate) return false;
    }
    return true;
  });

  const getDonationPurposeCount = (code: string) => {
    const selectedMeta = DONATION_FILTER_TYPES.find(t => t.code === code);
    return sectionFilteredPayments.filter((p) => {
      const pCode = normalizeDonationPurposeCode(p.donationPurposeCode);
      return pCode === code || (selectedMeta && p.donationPurposeNameMr === selectedMeta.label);
    }).length;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'पडताळलेले':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 whitespace-nowrap inline-block">पडताळलेले</span>;
      case 'नाकारलेले':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 whitespace-nowrap inline-block">नाकारले</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 whitespace-nowrap inline-block">सादर केले</span>;
    }
  };

  const getMembershipTypeBadge = (p: PaymentData) => {
    const regType = (p.registrationType || '').toUpperCase();
    const memType = (p.membershipType || '').toLowerCase();

    if (regType === 'DONATION' || memType.includes('donation')) {
      return (
        <div className="flex flex-col gap-1">
          <span className="px-3 py-1 rounded-lg md:rounded-full text-[11px] font-bold bg-saffron/10 text-saffron-dark border border-saffron/25 inline-block w-fit md:whitespace-nowrap leading-snug">
            {p.donationPurposeNameMr || 'देणगी'}
          </span>
          {p.donationCustomPurpose && (
            <span className="text-[11px] text-charcoal/75 font-semibold leading-snug">
              ({p.donationCustomPurpose})
            </span>
          )}
        </div>
      );
    }
    if (regType === 'MARRIAGE' || memType.includes('marriage')) {
      return (
        <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-saffron/10 text-saffron-dark border border-saffron/20 inline-block whitespace-nowrap">
          विवाह नोंदणी
        </span>
      );
    }
    if (regType === 'SHIBIR' || memType.includes('shibir')) {
      return (
        <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-saffron/10 text-saffron-dark border border-saffron/20 inline-block whitespace-nowrap">
          शिबीर नोंदणी
        </span>
      );
    }
    return (
      <span className={`px-3 py-1 rounded-full text-[11px] font-bold inline-block whitespace-nowrap ${p.membershipType === 'lifetime' ? 'bg-amber-100 text-amber-900 border border-amber-300/40' : 'bg-saffron/10 text-saffron-dark border border-saffron/20'}`}>
        {p.membershipType === 'lifetime' ? 'आजीवन' : 'वार्षिक'}
      </span>
    );
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('mr-IN');
    } catch {
      return dateStr;
    }
  };

  const renderDonorDetails = (p: EnrichedPaymentData) => {
    const regId = p.registrationId || p.memberId;
    const d = p.donationDetails || donations.find((item) => item.id === regId);
    const donorMessage = extractDonorMessage(d?.message);

    return (
      <div className="bg-amber-50/40 border-t border-b border-saffron/20 p-4 sm:p-5 space-y-5 text-xs">
        {/* वैयक्तिक माहिती */}
        <div>
          <h5
            className="text-xs font-bold text-saffron-dark mb-3 border-b border-saffron/20 pb-1.5"
            style={{ fontFamily: "'Baloo 2', sans-serif" }}
          >
            वैयक्तिक माहिती
          </h5>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">पूर्ण नाव</span>
              <span className="font-normal text-charcoal">{d?.fullName || p.memberName || '-'}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">मोबाईल</span>
              <span className="font-normal text-charcoal">{d?.mobile || p.memberMobile || '-'}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">ईमेल</span>
              <span className="font-normal text-charcoal break-all">{d?.email || '-'}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">जन्मतारीख</span>
              <span className="font-normal text-charcoal">{formatDate(d?.birthDate)}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">लिंग</span>
              <span className="font-normal text-charcoal">{d?.gender || '-'}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">पॅन कार्ड क्रमांक</span>
              <span className="font-mono font-normal text-charcoal">{d?.panNumber || '-'}</span>
            </div>
          </div>
        </div>

        {/* पत्ता व ठिकाण */}
        <div>
          <h5
            className="text-xs font-bold text-saffron-dark mb-3 border-b border-saffron/20 pb-1.5"
            style={{ fontFamily: "'Baloo 2', sans-serif" }}
          >
            पत्ता व ठिकाण
          </h5>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="col-span-2">
              <span className="text-charcoal/50 font-semibold block mb-0.5">संपूर्ण पत्ता</span>
              <span className="font-normal text-charcoal">{d?.address || '-'}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">शहर / गाव</span>
              <span className="font-normal text-charcoal">{d?.city || '-'}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">तालुका</span>
              <span className="font-normal text-charcoal">{d?.taluka?.nameMr || '-'}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">जिल्हा</span>
              <span className="font-normal text-charcoal">{d?.district?.nameMr || '-'}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">राज्य & पिनकोड</span>
              <span className="font-normal text-charcoal">
                {d?.state?.nameMr || '-'}{d?.pincode ? ` (${d.pincode})` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* देणगी माहिती */}
        <div>
          <h5
            className="text-xs font-bold text-saffron-dark mb-3 border-b border-saffron/20 pb-1.5"
            style={{ fontFamily: "'Baloo 2', sans-serif" }}
          >
            देणगी माहिती
          </h5>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">पावती क्रमांक</span>
              <span className="font-mono font-bold text-charcoal">{d?.receiptNumber || '-'}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">देणगी प्रकार</span>
              <span className="font-normal text-charcoal">{d?.donationType?.nameMr || '-'}</span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">देणगी उद्देश</span>
              <span className="font-normal text-charcoal">
                {d?.donationPurpose?.nameMr || p.donationPurposeNameMr || '-'}
                {p.donationCustomPurpose ? ` (${p.donationCustomPurpose})` : ''}
              </span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">स्मरणार्थ / सन्मानार्थ</span>
              <span className="font-normal text-charcoal">
                {d?.inMemoryOfToggle ? `होय (${d.inMemoryOfName || '-'})` : 'नाही'}
              </span>
            </div>
            <div>
              <span className="text-charcoal/50 font-semibold block mb-0.5">निनावी देणगी (Anonymous)</span>
              <span className="font-normal text-charcoal">{d?.isAnonymous ? 'होय' : 'नाही'}</span>
            </div>
            {donorMessage && (
              <div className="col-span-2 md:col-span-5">
                <span className="text-charcoal/50 font-semibold block mb-0.5">संदेश / अभिप्राय</span>
                <span className="font-normal text-charcoal whitespace-pre-line">{donorMessage}</span>
              </div>
            )}
          </div>
        </div>

        {/* पेमेंट व जमा माहिती */}
        <div>
          <h5
            className="text-xs font-bold text-saffron-dark mb-3 border-b border-saffron/20 pb-1.5"
            style={{ fontFamily: "'Baloo 2', sans-serif" }}
          >
            पेमेंट व जमा माहिती (स्क्रीनशॉट)
          </h5>
          <div className="bg-white/90 p-3.5 rounded-xl border border-saffron/20 flex flex-wrap items-center justify-between gap-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 flex-1">
              <div>
                <span className="text-charcoal/50 font-semibold block mb-0.5">पेमेंट माध्यम</span>
                <span className="font-bold text-charcoal">{p.paymentMode || d?.paymentMethod || '-'}</span>
              </div>
              <div>
                <span className="text-charcoal/50 font-semibold block mb-0.5">देणगी रक्कम</span>
                <span className="font-bold text-saffron-dark font-mono">₹{p.amount || d?.amount || 0}</span>
              </div>
              <div>
                <span className="text-charcoal/50 font-semibold block mb-0.5">ट्रान्झॅक्शन आयडी</span>
                <span className="font-mono font-bold text-charcoal break-all select-all">
                  {p.upiTxnId || d?.transactionId || '-'}
                </span>
              </div>
              <div>
                <span className="text-charcoal/50 font-semibold block mb-0.5">तारीख & स्थिती</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-charcoal">{formatDate(p.paymentDate || d?.paymentDate)}</span>
                  {getStatusBadge(p.status)}
                </div>
              </div>
              <div>
                <span className="text-charcoal/50 font-semibold block mb-0.5">स्क्रीनशॉट</span>
                {p.screenshotUrl ? (
                  <button
                    type="button"
                    onClick={() => setViewScreenshotUrl(imageUrl(p.screenshotUrl))}
                    className="inline-flex items-center gap-1.5 px-2 py-1 bg-amber-100 hover:bg-amber-200 text-saffron-dark font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    {!brokenImages[p.id] && (
                      <img
                        src={imageUrl(p.screenshotUrl)}
                        alt="स्क्रीनशॉट"
                        onError={() => setBrokenImages((prev) => ({ ...prev, [p.id]: true }))}
                        className="w-8 h-8 object-cover rounded border border-saffron/30"
                      />
                    )}
                    <span>बघा</span>
                  </button>
                ) : (
                  <span className="text-charcoal/40">नाही</span>
                )}
              </div>
              {p.rejectionReason && (
                <div className="col-span-2 md:col-span-5">
                  <span className="text-rose-700 font-semibold block mb-0.5">नाकारण्याचे कारण</span>
                  <span className="font-normal text-rose-800">{p.rejectionReason}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full space-y-6">

      {/* Module Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-card border border-amber-200/60 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-saffron/10 border border-saffron/20 flex items-center justify-center text-saffron shrink-0">
            <CreditCard size={22} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-saffron-dark" style={{ fontFamily: "'Baloo 2', sans-serif" }}>
              पेमेंट व्यवस्थापन
            </h2>
            <p className="text-xs text-charcoal/60 font-semibold">
              दर पत्रक बदला, QR कोड अद्ययावत करा आणि प्राप्त झालेली पेमेंट्स पडताळून पहा.
            </p>
          </div>
        </div>

        {/* Sub-tab Switcher Buttons & Right Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-cream/40 p-1 rounded-xl border border-amber-200/60 self-start sm:self-auto">
            <button
              onClick={() => setActiveTab('list')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'list'
                ? 'bg-saffron text-white shadow-xs'
                : 'text-charcoal/70 hover:text-saffron'
                }`}
            >
              <Users size={15} />
              <span>पेमेंट यादी ({payments.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('plans')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'plans'
                ? 'bg-saffron text-white shadow-xs'
                : 'text-charcoal/70 hover:text-saffron'
                }`}
            >
              <CreditCard size={15} />
              <span>दर पत्रक</span>
            </button>
            <button
              onClick={() => setActiveTab('qr')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'qr'
                ? 'bg-saffron text-white shadow-xs'
                : 'text-charcoal/70 hover:text-saffron'
                }`}
            >
              <QrCode size={15} />
              <span>QR / UPI कोड</span>
            </button>
          </div>

          {activeTab === 'list' && (
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm border ${
                showFilters
                  ? 'bg-saffron text-white border-saffron'
                  : 'bg-amber-50 hover:bg-amber-100 text-charcoal border-amber-200/80'
              }`}
              title="फिल्टर पर्याय"
            >
              <Filter size={15} />
              <span>फिल्टर</span>
            </button>
          )}
        </div>
      </div>

      {/* SECTION A: Membership Plans Pricing Manager */}
      {activeTab === 'plans' && (
        <div className="bg-white rounded-card border border-amber-200/60 shadow-soft p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-amber-200/60 pb-4">
            <div>
              <h3 className="text-sm font-extrabold text-saffron-dark flex items-center gap-2" style={{ fontFamily: "'Baloo 2', sans-serif" }}>
                <Crown size={18} className="text-saffron" />
                सदस्यत्व दर पत्रक
              </h3>
              <p className="text-xs text-charcoal/60">
                येथे बदललेला दर सदस्य नोंदणी फॉर्मवर त्वरित दिसेल.
              </p>
            </div>
            {planSuccessMsg && (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full animate-fade-in">
                ✓ {planSuccessMsg}
              </span>
            )}
          </div>

          {loading && plans.length === 0 ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-6 h-6 text-saffron animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="border-2 border-amber-200/60 hover:border-saffron/40 rounded-card-lg p-5 bg-gradient-to-b from-amber-50/20 to-white transition-all space-y-4 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white ${plan.planCode === 'lifetime' ? 'bg-amber-600' : 'bg-saffron'
                        }`}>
                        {plan.planCode === 'lifetime' ? <Crown size={20} /> : <RefreshCw size={20} />}
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-saffron-dark" style={{ fontFamily: "'Baloo 2', sans-serif" }}>
                          {plan.planNameMr}
                        </h4>
                        <span className="text-[11px] font-semibold text-charcoal/50 uppercase">
                          कोड: {plan.planCode}
                        </span>
                      </div>
                    </div>

                    {editingPlanCode !== plan.planCode && (
                      <button
                        onClick={() => {
                          setEditingPlanCode(plan.planCode);
                          setEditingAmount(plan.amount.toString());
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-saffron/10 hover:bg-saffron text-saffron hover:text-white rounded-full text-xs font-bold transition-all border border-saffron/20"
                      >
                        <Pencil size={14} />
                        <span>बदला</span>
                      </button>
                    )}
                  </div>

                  {/* Amount Display or Edit Form */}
                  {editingPlanCode === plan.planCode ? (
                    <div className="space-y-3 bg-white p-3.5 rounded-card border border-saffron/30">
                      <label className="block text-xs font-bold text-charcoal/70">
                        नवीन रक्कम प्रविष्ट करा (₹):
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={editingAmount}
                          onChange={(e) => setEditingAmount(e.target.value)}
                          className="w-full px-3 py-2 rounded-card border border-amber-200 focus:border-saffron outline-none text-base font-bold font-mono"
                          placeholder="रक्कम टाका"
                        />
                        <button
                          onClick={() => handleSavePlan(plan.planCode)}
                          className="flex items-center gap-1 px-4 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-card font-bold text-xs shadow-sm shrink-0"
                        >
                          <Save size={15} />
                          <span>जतन करा</span>
                        </button>
                        <button
                          onClick={() => setEditingPlanCode(null)}
                          className="px-3 py-2 bg-cream text-charcoal/60 rounded-card font-bold text-xs hover:bg-cream-dark"
                        >
                          रद्द
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-amber-50/30 rounded-card border border-amber-200/40 flex items-center justify-between">
                      <span className="text-xs font-bold text-charcoal/60">वर्तमान रक्कम:</span>
                      <span className="text-2xl font-extrabold text-saffron-dark font-mono">
                        ₹{plan.amount}
                      </span>
                    </div>
                  )}

                  {/* Metadata */}
                  <div className="pt-2 border-t border-charcoal/5 flex items-center justify-between text-[11px] text-charcoal/50 font-semibold">
                    <span>शेवटचा बदल: {plan.updatedBy || 'admin'}</span>
                    <span>
                      दिनांक: {formatDate(plan.updatedAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION B: QR Code & UPI Details Settings */}
      {activeTab === 'qr' && (
        <div className="bg-white rounded-card border border-amber-200/60 shadow-soft p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-amber-200/60 pb-4">
            <div>
              <h3 className="text-sm font-extrabold text-saffron-dark flex items-center gap-2" style={{ fontFamily: "'Baloo 2', sans-serif" }}>
                <QrCode size={18} className="text-saffron" />
                QR कोड आणि UPI व्यवस्थापन
              </h3>
              <p className="text-xs text-charcoal/60">
                नवीन QR फोटो अपलोड केल्यास जुना QR निष्क्रिय होऊन नवीन QR लगेच सक्रिय होईल (कमाल १ QR सक्रिय राहतो).
              </p>
            </div>
            {qrSuccessMsg && (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full animate-fade-in">
                ✓ {qrSuccessMsg}
              </span>
            )}
          </div>

          {loading && !qrSettings ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-6 h-6 text-saffron animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">

              {/* Active QR Preview */}
              <div className="bg-amber-50/30 border-2 border-amber-200/60 rounded-card-lg p-6 flex flex-col items-center text-center space-y-4">
                <h4 className="text-xs font-extrabold text-saffron-dark uppercase tracking-wider" style={{ fontFamily: "'Baloo 2', sans-serif" }}>
                  सध्या सक्रिय QR कोड
                </h4>

                {qrSettings?.qrImageUrl ? (
                  <div className="p-3 bg-white rounded-2xl border-2 border-saffron/20 shadow-md">
                    <img
                      src={imageUrl(qrSettings.qrImageUrl)}
                      alt="Active Payment QR"
                      className="w-56 h-56 object-contain rounded-xl"
                    />
                  </div>
                ) : (
                  <div className="w-56 h-56 bg-rose-50 border-2 border-dashed border-rose-200 rounded-2xl flex flex-col items-center justify-center p-4 text-rose-700 space-y-2">
                    <AlertCircle size={32} />
                    <p className="text-xs font-bold text-center">सध्या कोणताही QR कोड जोडलेला नाही.</p>
                  </div>
                )}

                <div className="w-full text-left bg-white p-3.5 rounded-card border border-amber-200/60 space-y-1">
                  <p className="text-xs font-bold text-charcoal/80">
                    पेई नाव: <span className="text-saffron-dark" style={{ fontFamily: "'Baloo 2', sans-serif" }}>{qrSettings?.payeeName || '-'}</span>
                  </p>
                  <p className="text-xs font-bold text-charcoal/80">
                    UPI आयडी: <code className="text-saffron font-mono text-xs">{qrSettings?.upiId || '-'}</code>
                  </p>
                </div>
              </div>

              {/* Edit QR Form */}
              <form onSubmit={handleSaveQrSettings} className="space-y-4 bg-white p-5 rounded-card-lg border border-amber-200/60 shadow-xs">
                <h4 className="text-xs font-extrabold text-saffron-dark border-b border-amber-200/60 pb-2" style={{ fontFamily: "'Baloo 2', sans-serif" }}>
                  QR कोड व UPI तपशील अद्ययावत करा
                </h4>

                <div>
                  <label className="block text-xs font-bold text-charcoal/75 mb-1">
                    UPI आयडी <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newUpiId}
                    onChange={(e) => setNewUpiId(e.target.value)}
                    required
                    placeholder="उदा. 9823456789@upi"
                    className="w-full px-3.5 py-2 rounded-card border border-charcoal/20 focus:border-saffron text-sm outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-charcoal/75 mb-1">
                    पेई नाव
                  </label>
                  <input
                    type="text"
                    value={newPayeeName}
                    onChange={(e) => setNewPayeeName(e.target.value)}
                    placeholder="उदा. दापोली मडणगड सेवाभावी संस्था"
                    className="w-full px-3.5 py-2 rounded-card border border-charcoal/20 focus:border-saffron text-sm outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-charcoal/75 mb-1">
                    नवीन QR कोड फोटो निवडा
                  </label>
                  <input
                    type="file"
                    id="new-qr-file-input"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setNewQrFile(file);
                        const reader = new FileReader();
                        reader.onloadend = () => setQrPreview(reader.result as string);
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => document.getElementById('new-qr-file-input')?.click()}
                    className="flex items-center gap-2 px-4 py-2.5 bg-cream hover:bg-cream-dark border border-amber-200/80 text-saffron-dark font-bold text-xs rounded-card shadow-xs transition-colors"
                  >
                    <Upload size={16} />
                    <span>{newQrFile ? 'फोटो निवडला आहे (बदला)' : 'QR फोटो निवडा (+)'}</span>
                  </button>

                  {qrPreview && (
                    <div className="mt-3 relative w-32 h-32 rounded-card overflow-hidden border-2 border-saffron">
                      <img src={qrPreview} alt="New QR Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>

                <div className="pt-3">
                  <button
                    type="submit"
                    disabled={savingQr}
                    className="w-full flex items-center justify-center gap-2 px-6 py-2.5 bg-saffron hover:bg-saffron-dark text-white rounded-full font-bold text-xs shadow-md transition-all"
                  >
                    {savingQr ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    <span>{savingQr ? 'जतन होत आहे...' : 'QR कोड बदला & जतन करा'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* SECTION C: Payments List & Verification Table */}
      {activeTab === 'list' && (
        <div className="bg-white rounded-card border border-amber-200/60 shadow-soft p-6 space-y-5">

          {/* 3 Payment Section Tabs: Marriage Registrations, Member Payments, Shibir Payments */}
          <div className="flex flex-wrap items-center gap-2 border-b border-amber-200/60 pb-3">
            <button
              onClick={() => setPaymentCategoryTab('marriage')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                paymentCategoryTab === 'marriage'
                  ? 'bg-saffron text-white shadow-md'
                  : 'bg-cream/60 text-charcoal/70 hover:bg-amber-100/60 hover:text-saffron-dark'
              }`}
            >
              <span>💍 विवाह नोंदणी पेमेंट्स</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                paymentCategoryTab === 'marriage' ? 'bg-white/20 text-white' : 'bg-saffron/10 text-saffron-dark'
              }`}>
                {marriagePaymentsCount}
              </span>
            </button>

            <button
              onClick={() => setPaymentCategoryTab('member')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                paymentCategoryTab === 'member'
                  ? 'bg-saffron text-white shadow-md'
                  : 'bg-cream/60 text-charcoal/70 hover:bg-amber-100/60 hover:text-saffron-dark'
              }`}
            >
              <span>👥 सदस्य नोंदणी पेमेंट्स</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                paymentCategoryTab === 'member' ? 'bg-white/20 text-white' : 'bg-saffron/10 text-saffron-dark'
              }`}>
                {memberPaymentsCount}
              </span>
            </button>

            <button
              onClick={() => setPaymentCategoryTab('shibir')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                paymentCategoryTab === 'shibir'
                  ? 'bg-saffron text-white shadow-md'
                  : 'bg-cream/60 text-charcoal/70 hover:bg-amber-100/60 hover:text-saffron-dark'
              }`}
            >
              <span>🎪 शिबीर नोंदणी पेमेंट्स</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                paymentCategoryTab === 'shibir' ? 'bg-white/20 text-white' : 'bg-saffron/10 text-saffron-dark'
              }`}>
                {shibirPaymentsCount}
              </span>
            </button>

            <button
              onClick={() => setPaymentCategoryTab('donation')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                paymentCategoryTab === 'donation'
                  ? 'bg-saffron text-white shadow-md'
                  : 'bg-cream/60 text-charcoal/70 hover:bg-amber-100/60 hover:text-saffron-dark'
              }`}
            >
              <span>🎁 देणगी पेमेंट्स</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                paymentCategoryTab === 'donation' ? 'bg-white/20 text-white' : 'bg-saffron/10 text-saffron-dark'
              }`}>
                {donationPaymentsCount}
              </span>
            </button>
          </div>

          {/* Search and Filters Bar */}
          {showFilters && (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-amber-50/20 p-4 rounded-card border border-amber-200/60">

              {/* Search Input */}
              <div className="relative flex-1 min-w-[220px]">
                <Search size={16} className="absolute left-3.5 top-3 text-charcoal/40" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="नावानुसार किंवा ट्रान्झॅक्शन आयडीने शोधा..."
                  className="w-full pl-9 pr-3.5 py-2 bg-white rounded-card border border-charcoal/20 focus:border-saffron text-xs outline-none font-semibold"
                />
              </div>

              {/* Filters Group */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Status Filter */}
                <div className="flex items-center gap-1.5">
                  <Filter size={14} className="text-charcoal/50" />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 bg-white rounded-card border border-charcoal/20 text-xs font-bold outline-none cursor-pointer"
                  >
                    <option value="सर्व">सर्व स्थिती</option>
                    <option value="सादर केले">सादर केले</option>
                    <option value="पडताळलेले">पडताळलेले</option>
                    <option value="नाकारलेले">नाकारलेले</option>
                  </select>
                </div>

                {/* Date Filters */}
                <div className="flex items-center gap-1 text-xs">
                  <Calendar size={14} className="text-charcoal/50" />
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="px-2 py-1.5 bg-white border border-charcoal/20 rounded-card text-xs outline-none font-semibold"
                  />
                  <span>ते</span>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="px-2 py-1.5 bg-white border border-charcoal/20 rounded-card text-xs outline-none font-semibold"
                  />
                </div>

                {(searchQuery || statusFilter !== 'सर्व' || fromDate || toDate || donationPurposeFilter !== 'ALL') && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('सर्व');
                      setFromDate('');
                      setToDate('');
                      setDonationPurposeFilter('ALL');
                    }}
                    className="text-[11px] font-bold text-red-600 hover:underline px-2"
                  >
                    फिल्टर हटवा
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Donation Category Filter Pills & Search Bar (Visible in Donation Tab) */}
          {paymentCategoryTab === 'donation' && (
            <div className="bg-amber-50/40 p-4 rounded-card border border-saffron/20 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search size={16} className="absolute left-3.5 top-2.5 text-saffron-dark/60" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="देणगीदाराचे नाव, मोबाईल, ट्रान्झॅक्शन आयडी किंवा देणगी प्रकाराने शोधा..."
                    className="w-full pl-9 pr-8 py-2 bg-white rounded-xl border border-saffron/25 focus:border-saffron text-xs outline-none font-semibold"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-2 text-charcoal/40 hover:text-charcoal"
                      title="शोध साफ करा"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                {(searchQuery || donationPurposeFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setDonationPurposeFilter('ALL');
                    }}
                    className="text-xs font-bold text-saffron-dark hover:underline shrink-0 self-start sm:self-center"
                  >
                    सर्व देणगी पहा
                  </button>
                )}
              </div>

              {/* 6 Donation Type Filter Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDonationPurposeFilter('ALL')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    donationPurposeFilter === 'ALL'
                      ? 'bg-saffron text-white shadow-xs'
                      : 'bg-white text-charcoal/80 border border-saffron/20 hover:bg-saffron/10 hover:text-saffron-dark'
                  }`}
                >
                  <span>सर्व प्रकार</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      donationPurposeFilter === 'ALL' ? 'bg-white/25 text-white' : 'bg-saffron/10 text-saffron-dark'
                    }`}
                  >
                    {donationPaymentsCount}
                  </span>
                </button>

                {DONATION_FILTER_TYPES.map((type) => {
                  const count = getDonationPurposeCount(type.code);
                  const isActive = donationPurposeFilter === type.code;
                  return (
                    <button
                      key={type.code}
                      type="button"
                      onClick={() => setDonationPurposeFilter(type.code)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-saffron text-white shadow-xs'
                          : 'bg-white text-charcoal/80 border border-saffron/20 hover:bg-saffron/10 hover:text-saffron-dark'
                      }`}
                    >
                      <span>{type.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                          isActive ? 'bg-white/25 text-white' : 'bg-saffron/10 text-saffron-dark'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Table View */}
          {loading && payments.length === 0 ? (
            <div className="bg-white rounded-card border border-amber-200/60 shadow-soft p-12 text-center">
              <div className="w-8 h-8 border-3 border-saffron border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-charcoal/50 font-semibold">माहिती लोड होत आहे...</p>
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="text-center py-12 bg-cream/10 rounded-card border border-dashed border-amber-200/60">
              <CreditCard className="mx-auto w-12 h-12 text-charcoal/30 mb-2" />
              <p className="text-sm font-bold text-saffron-dark">कोणतेही पेमेंट सापडले नाही.</p>
            </div>
          ) : (
            <div className="bg-white rounded-card border border-amber-200/60 shadow-soft overflow-hidden">
              {/* MOBILE: stacked cards */}
              <div className="md:hidden divide-y divide-amber-100/80">
                {filteredPayments.map((p, index) => (
                  <div key={p.id} className="p-4 space-y-2.5 hover:bg-amber-50/20 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-amber-100/80 text-amber-900 text-[11px] font-bold rounded-lg shrink-0">
                          #{convertDigitsToMarathi(index + 1)}
                        </span>
                        <p className="text-base font-normal text-charcoal truncate" style={{ fontFamily: "'Baloo 2', sans-serif" }}>{p.memberName || 'सदस्य #' + p.memberId}</p>
                      </div>
                      {getStatusBadge(p.status)}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {getMembershipTypeBadge(p)}
                      <span className="font-extrabold text-saffron-dark font-mono">₹{p.amount}</span>
                      <span className="text-charcoal/50">· {formatDate(p.paymentDate)}</span>
                      {p.paymentMode && <span className="text-charcoal/60 font-semibold">· {p.paymentMode}</span>}
                    </div>

                    {p.upiTxnId && (
                      <div className="text-xs font-mono bg-amber-50/50 p-2 rounded-xl border border-amber-200/50 text-charcoal select-all">
                        <span className="text-[10px] text-charcoal/50 block font-sans">ट्रान्झॅक्शन आयडी:</span>
                        {p.upiTxnId}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {isDonationPayment(p) && (
                        <button
                          type="button"
                          onClick={() => setExpandedDonationId(expandedDonationId === p.id ? null : p.id)}
                          className="px-3 py-2 bg-blue-50 active:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
                        >
                          <Eye size={15} />
                          अर्ज बघा
                          {expandedDonationId === p.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                      )}
                      {p.screenshotUrl ? (
                        <button
                          type="button"
                          onClick={() => setViewScreenshotUrl(imageUrl(p.screenshotUrl))}
                          className="flex-1 justify-center px-3 py-1.5 bg-blue-50 active:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors"
                        >
                          {!brokenImages[p.id] ? (
                            <img
                              src={imageUrl(p.screenshotUrl)}
                              alt="पेमेंट स्क्रीनशॉट"
                              onError={() => setBrokenImages((prev) => ({ ...prev, [p.id]: true }))}
                              className="w-8 h-8 object-cover rounded-md border border-blue-200 shrink-0"
                            />
                          ) : (
                            <Eye size={15} />
                          )}
                          <span>स्क्रीनशॉट बघा</span>
                        </button>
                      ) : (
                        <div className="flex-1 text-center py-1.5 text-xs text-charcoal/40 font-medium bg-amber-50/30 rounded-xl">
                          स्क्रीनशॉट उपलब्ध नाही
                        </div>
                      )}
                      {p.status !== 'पडताळलेले' && (
                        <button
                          onClick={() => handleVerifyPayment(p.id)}
                          disabled={actionLoadingId === p.id}
                          className="px-3.5 py-2 bg-emerald-600 active:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-sm flex items-center gap-1 shrink-0"
                        >
                          {actionLoadingId === p.id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={16} />}
                          पडताळणी करा
                        </button>
                      )}
                      {p.status !== 'नाकारलेले' && (
                        <button
                          onClick={() => {
                            setRejectModalPaymentId(p.id);
                            setRejectionReason('');
                          }}
                          disabled={actionLoadingId === p.id}
                          className="px-3.5 py-2 bg-rose-500 active:bg-rose-600 text-white rounded-xl font-bold text-xs shadow-sm flex items-center gap-1 shrink-0"
                        >
                          <XCircle size={16} />
                          नाकारा
                        </button>
                      )}
                    </div>

                    {expandedDonationId === p.id && isDonationPayment(p) && (
                      <div className="mt-3 rounded-xl overflow-hidden border border-amber-200/60">
                        {renderDonorDetails(p)}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* DESKTOP: member module theme table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-gradient-to-r from-amber-100 via-amber-50 to-orange-100/80 border-b-2 border-saffron/30">
                      <th className="px-2.5 py-3 text-amber-950 font-bold text-center w-12 whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>अ. क्र.</th>
                      <th className="px-2.5 py-3 text-amber-950 font-bold whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>नाव</th>
                      <th className="px-2.5 py-3 text-amber-950 font-bold whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>मोबाईल</th>
                      <th className="px-2.5 py-3 text-amber-950 font-bold whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>प्रकार</th>
                      <th className="px-2.5 py-3 text-amber-950 font-bold whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>रक्कम</th>
                      <th className="px-2.5 py-3 text-amber-950 font-bold whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>तारीख</th>
                      <th className="px-2.5 py-3 text-amber-950 font-bold whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>माध्यम</th>
                      <th className="px-2.5 py-3 text-amber-950 font-bold whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>ट्रान्झॅक्शन आयडी</th>
                      <th className="px-2.5 py-3 text-amber-950 font-bold whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>स्थिती</th>
                      <th className="px-2.5 py-3 text-amber-950 font-bold text-center whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>स्क्रीनशॉट</th>
                      <th className="px-2.5 py-3 text-amber-950 font-bold whitespace-nowrap" style={{ fontFamily: "'Baloo 2', sans-serif" }}>कृती</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100/80">
                    {filteredPayments.map((p, index) => (
                      <React.Fragment key={p.id}>
                        <tr className="hover:bg-cream/30 transition-colors font-medium text-charcoal">

                          {/* Marathi S.No */}
                          <td className="px-2.5 py-3 font-bold text-center text-charcoal/70">{convertDigitsToMarathi(index + 1)}</td>

                          {/* Name */}
                          <td className="px-2.5 py-3 font-normal text-charcoal whitespace-nowrap">{p.memberName || 'सदस्य #' + p.memberId}</td>

                          {/* Mobile */}
                          <td className="px-2.5 py-3 whitespace-nowrap">{p.memberMobile || '-'}</td>

                          {/* Type Badge */}
                          <td className="px-2.5 py-3">{getMembershipTypeBadge(p)}</td>

                          {/* Amount */}
                          <td className="px-2.5 py-3 font-bold font-mono text-saffron-dark whitespace-nowrap">₹{p.amount}</td>

                          {/* Date */}
                          <td className="px-2.5 py-3 whitespace-nowrap">{formatDate(p.paymentDate)}</td>

                          {/* Mode */}
                          <td className="px-2.5 py-3 font-bold text-charcoal/80 whitespace-nowrap">{p.paymentMode || '-'}</td>

                          {/* Txn ID */}
                          <td className="px-2.5 py-3 font-mono text-[11px] max-w-[155px] break-all select-all">{p.upiTxnId || '-'}</td>

                          {/* Status Badge */}
                          <td className="px-2.5 py-3 whitespace-nowrap">{getStatusBadge(p.status)}</td>

                          {/* Screenshot */}
                          <td className="px-2.5 py-3 text-center">
                            {p.screenshotUrl ? (
                              <button
                                type="button"
                                onClick={() => setViewScreenshotUrl(imageUrl(p.screenshotUrl))}
                                className="group relative inline-flex items-center justify-center rounded-lg overflow-hidden border border-saffron/30 hover:border-saffron shadow-xs bg-cream/30 cursor-pointer transition-all"
                                title="स्क्रीनशॉट बघा"
                              >
                                {!brokenImages[p.id] ? (
                                  <img
                                    src={imageUrl(p.screenshotUrl)}
                                    alt="पेमेंट स्क्रीनशॉट"
                                    onError={() => setBrokenImages((prev) => ({ ...prev, [p.id]: true }))}
                                    className="w-12 h-12 object-cover group-hover:scale-105 transition-transform"
                                  />
                                ) : (
                                  <span className="px-2.5 py-1.5 bg-blue-50 text-blue-700 text-[10px] font-bold inline-flex items-center gap-1">
                                    <Eye size={12} />
                                    बघा
                                  </span>
                                )}
                              </button>
                            ) : (
                              <span className="text-[10px] text-charcoal/40 font-semibold">-</span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-2.5 py-3">
                            <div className="flex items-center gap-1.5">
                              {isDonationPayment(p) && (
                                <button
                                  type="button"
                                  onClick={() => setExpandedDonationId(expandedDonationId === p.id ? null : p.id)}
                                  className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                                  title="अर्ज बघा"
                                >
                                  <Eye size={12} />
                                  अर्ज बघा
                                  {expandedDonationId === p.id ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                                </button>
                              )}
                              {p.status !== 'पडताळलेले' && (
                                <button
                                  onClick={() => handleVerifyPayment(p.id)}
                                  disabled={actionLoadingId === p.id}
                                  className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors shadow-sm whitespace-nowrap"
                                  title="पडताळणी करा"
                                >
                                  {actionLoadingId === p.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                                  पडताळणी करा
                                </button>
                              )}
                              {p.status !== 'नाकारलेले' && (
                                <button
                                  onClick={() => {
                                    setRejectModalPaymentId(p.id);
                                    setRejectionReason('');
                                  }}
                                  disabled={actionLoadingId === p.id}
                                  className="px-2.5 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors shadow-sm whitespace-nowrap"
                                  title="नाकारा"
                                >
                                  <XCircle size={12} />
                                  नाकारा
                                </button>
                              )}
                            </div>
                          </td>

                        </tr>

                        {expandedDonationId === p.id && isDonationPayment(p) && (
                          <tr>
                            <td colSpan={11} className="p-0">
                              {renderDonorDetails(p)}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Full-size Screenshot Viewer Modal */}
      {viewScreenshotUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          onClick={() => setViewScreenshotUrl(null)}
        >
          <div
            className="relative bg-white rounded-card-lg shadow-2xl max-w-2xl w-full p-4 overflow-hidden space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-charcoal/10 pb-2">
              <h4 className="text-xs font-bold text-saffron-dark" style={{ fontFamily: "'Baloo 2', sans-serif" }}>पेमेंट स्क्रीनशॉट</h4>
              <button
                onClick={() => setViewScreenshotUrl(null)}
                className="p-1 rounded-full hover:bg-cream text-charcoal/60"
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto flex items-center justify-center">
              <img src={viewScreenshotUrl} alt="Full Screenshot" className="max-w-full max-h-full rounded-card object-contain" />
            </div>
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      {rejectModalPaymentId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-card-lg shadow-2xl max-w-md w-full p-6 space-y-4 border border-rose-200">
            <h4 className="text-sm font-extrabold text-rose-700 border-b border-rose-100 pb-2 flex items-center gap-2" style={{ fontFamily: "'Baloo 2', sans-serif" }}>
              <XCircle size={18} />
              पेमेंट नाकारण्याचे कारण
            </h4>

            <div>
              <label className="block text-xs font-bold text-charcoal/70 mb-1">
                कारण प्रविष्ट करा (पर्यायी):
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
                placeholder="उदा. चुकीचा ट्रान्झॅक्शन आयडी किंवा अपूर्ण स्क्रीनशॉट..."
                className="w-full p-3 rounded-card border border-charcoal/20 focus:border-rose-500 text-xs outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-charcoal/10 pt-3">
              <button
                onClick={() => setRejectModalPaymentId(null)}
                className="px-4 py-1.5 bg-cream text-charcoal/70 rounded-full font-bold text-xs hover:bg-cream-dark"
              >
                रद्द करा
              </button>
              <button
                onClick={handleConfirmReject}
                className="px-5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full font-bold text-xs shadow-sm"
              >
                नाकारा (Confirm Reject)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        state={confirmState}
        onClose={closeConfirm}
      />

    </div>
  );
};

export default AdminPaymentsPage;
