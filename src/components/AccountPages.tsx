import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  FileCheck2,
  FileText,
  Headphones,
  IdCard,
  ImageUp,
  Info,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Shield,
  ShieldCheck,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { readAndCompressImage } from '../lib/imageUtils';
import {
  APP_NAME,
  CURRENCY_NAME,
  UserIdentityProfile,
  VerificationDocumentType,
  WalletAccount,
  formatDateTime,
  normalizeLocalizedDigits,
} from '../lib/walletState';
import { VerifiedBadge } from './VerifiedBadge';
import { WalletLogo } from './WalletLogo';

const SubPageHeader: React.FC<{ title: string; onBack: () => void }> = ({
  title,
  onBack,
}) => (
  <div className="flex items-center justify-between gap-3">
    <button
      type="button"
      onClick={onBack}
      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E1EAE4] bg-white px-4 py-2 text-sm font-bold text-[#003D28] hover:bg-[#F0F7F4] whitespace-nowrap shrink-0"
    >
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
      <span>رجوع</span>
    </button>
    <h2 className="font-display text-lg font-extrabold text-[#003D28] lg:hidden">
      {title}
    </h2>
  </div>
);

/* ================================================================
   1. Account Details Page (البيانات الشخصية — البريد الإلكتروني والوثائق فقط)
   ================================================================ */
export const AccountDetailsView: React.FC<{
  user: WalletAccount;
  onBack: () => void;
  onOpenIdentity: () => void;
}> = ({ user, onBack, onOpenIdentity }) => {
  const roleLabel =
    user.role === 'owner' ? 'مالك' : user.role === 'admin' ? 'إداري' : 'مستخدم';

  const profile = user.profile ?? {};
  const savedPhotos = [
    { label: 'الهوية — الجهة الأمامية', src: profile.idFrontImage },
    { label: 'الهوية — الجهة الخلفية', src: profile.idBackImage },
    { label: 'إخراج القيد — الجهة الأمامية', src: profile.civilExtractFrontImage },
    { label: 'إخراج القيد — الجهة الخلفية', src: profile.civilExtractBackImage },
    { label: 'الوثيقة مع الوجه — أمامي', src: profile.selfieIdFrontImage },
    { label: 'الوثيقة مع الوجه — خلفي', src: profile.selfieIdBackImage },
  ].filter((item): item is { label: string; src: string } => Boolean(item.src));

  const rows: Array<{
    label: string;
    value: string;
    icon: React.ReactNode;
    ltr?: boolean;
  }> = [
    { label: 'الاسم الكامل', value: user.displayName, icon: <User className="h-4 w-4" /> },
  ];

  if (profile.firstName) {
    rows.push({ label: 'الاسم مفرداً', value: profile.firstName, icon: <User className="h-4 w-4" /> });
  }
  if (profile.fatherName) {
    rows.push({ label: 'اسم الأب مفرداً', value: profile.fatherName, icon: <User className="h-4 w-4" /> });
  }
  if (profile.surname) {
    rows.push({ label: 'الكنية مفرداً', value: profile.surname, icon: <User className="h-4 w-4" /> });
  }
  if (profile.motherName) {
    rows.push({ label: 'اسم الأم مفرداً', value: profile.motherName, icon: <User className="h-4 w-4" /> });
  }
  if (profile.birthDate) {
    rows.push({
      label: 'المواليد',
      value: profile.birthDate,
      icon: <Calendar className="h-4 w-4" />,
      ltr: true,
    });
  }
  if (profile.gender) {
    rows.push({ label: 'الجنس', value: profile.gender, icon: <Info className="h-4 w-4" /> });
  }
  if (profile.city || profile.birthPlace) {
    rows.push({
      label: 'المدينة',
      value: profile.city || profile.birthPlace || '',
      icon: <MapPin className="h-4 w-4" />,
    });
  }
  if (profile.nationalNumber) {
    rows.push({
      label: 'الرقم الوطني',
      value: profile.nationalNumber,
      icon: <FileCheck2 className="h-4 w-4" />,
      ltr: true,
    });
  }

  rows.push(
    { label: 'البريد الإلكتروني', value: user.email, icon: <Mail className="h-4 w-4" />, ltr: true },
    { label: 'رقم المحفظة', value: user.walletNumber, icon: <Wallet className="h-4 w-4" />, ltr: true },
    { label: 'نوع الحساب', value: roleLabel, icon: <Shield className="h-4 w-4" /> },
    {
      label: 'حالة التوثيق',
      value: user.verified ? 'حساب موثّق' : user.identityStatus,
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      label: 'تاريخ إنشاء الحساب',
      value: formatDateTime(user.createdAt),
      icon: <Calendar className="h-4 w-4" />,
    }
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <SubPageHeader title="البيانات الشخصية" onBack={onBack} />

      <div className="flex flex-col items-center rounded-3xl border border-[#E1EAE4] bg-white p-6 text-center">
        <WalletLogo size={76} />
        <h3 className="mt-3 flex items-center justify-center gap-1.5 font-display text-xl font-extrabold text-[#003D28]">
          <span>{user.displayName}</span>
          {user.verified && <VerifiedBadge size={22} />}
        </h3>
        <p className="font-mono text-xs text-[#546B62]" dir="ltr">
          {user.walletNumber}
        </p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#E1EAE4] bg-white divide-y divide-[#EEF3F1]">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-3.5 px-5 py-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF7F0] text-[#008B45]">
              {row.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[#546B62]">{row.label}</p>
              <p
                dir={row.ltr ? 'ltr' : 'rtl'}
                className={`mt-0.5 text-sm font-bold text-[#13241D] ${
                  row.ltr ? 'text-right font-mono' : ''
                }`}
              >
                {row.value}
              </p>
            </div>
          </div>
        ))}
      </section>

      {savedPhotos.length > 0 && (
        <section className="rounded-2xl border border-[#E1EAE4] bg-white p-5">
          <h4 className="font-display text-sm font-extrabold text-[#003D28]">
            الوثائق الرسمية المحفوظة في حسابك
          </h4>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {savedPhotos.map((photo) => (
              <div
                key={photo.label}
                className="overflow-hidden rounded-xl border border-[#E1EAE4] bg-[#FAFDFC] p-2"
              >
                <img
                  src={photo.src}
                  alt={photo.label}
                  className="h-28 w-full rounded-lg object-cover"
                />
                <p className="mt-1.5 text-center text-[11px] font-bold text-[#334A42]">
                  {photo.label}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={onOpenIdentity}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#008B45] px-5 py-3 text-sm font-bold text-white hover:bg-[#007339]"
      >
        <FileCheck2 className="h-4 w-4" aria-hidden="true" />
        <span>توثيق الحساب ومراجعة الوثائق</span>
      </button>
    </div>
  );
};

/* ================================================================
   2. Account Verification Form (إرسال الوثائق لمراجعة الإدارة اليدوية)
   ================================================================ */
export const IdentityFormView: React.FC<{
  user: WalletAccount;
  onBack: () => void;
  onSaveIdentity: (
    profile: UserIdentityProfile
  ) => { ok: boolean; message: string };
}> = ({ user, onBack, onSaveIdentity }) => {
  const existing = user.profile ?? {};
  const [firstName, setFirstName] = useState(
    existing.firstName || user.displayName.split(' ')[0] || ''
  );
  const [fatherName, setFatherName] = useState(existing.fatherName || '');
  const [surname, setSurname] = useState(existing.surname || '');
  const [motherName, setMotherName] = useState(existing.motherName || '');
  const [motherSurname, setMotherSurname] = useState(existing.motherSurname || '');
  const [nationalNumber, setNationalNumber] = useState(existing.nationalNumber || '');
  const [gender, setGender] = useState(existing.gender || 'ذكر');
  const [marital, setMarital] = useState(existing.marital || 'أعزب');
  const [health, setHealth] = useState(existing.health || 'لا توجد حالة محددة');
  const [birthDate, setBirthDate] = useState(existing.birthDate || '');
  const [birthPlace, setBirthPlace] = useState(existing.city || existing.birthPlace || '');
  const [documentType, setDocumentType] = useState<VerificationDocumentType>(
    existing.documentType || 'id_card'
  );
  const [idFrontImage, setIdFrontImage] = useState(existing.idFrontImage || '');
  const [idBackImage, setIdBackImage] = useState(existing.idBackImage || '');
  const [civilExtractFrontImage, setCivilExtractFrontImage] = useState(
    existing.civilExtractFrontImage || ''
  );
  const [civilExtractBackImage, setCivilExtractBackImage] = useState(
    existing.civilExtractBackImage || ''
  );
  const [selfieIdFrontImage, setSelfieIdFrontImage] = useState(
    existing.selfieIdFrontImage || ''
  );
  const [selfieIdBackImage, setSelfieIdBackImage] = useState(
    existing.selfieIdBackImage || ''
  );
  const [error, setError] = useState<string | null>(null);

  const docFrontRef = useRef<HTMLInputElement | null>(null);
  const docBackRef = useRef<HTMLInputElement | null>(null);
  const selfieFrontRef = useRef<HTMLInputElement | null>(null);
  const selfieBackRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoUpload = async (
    target: 'doc-front' | 'doc-back' | 'selfie-front' | 'selfie-back',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await readAndCompressImage(file);
      if (target === 'doc-front') {
        if (documentType === 'civil_extract') setCivilExtractFrontImage(dataUrl);
        else setIdFrontImage(dataUrl);
      } else if (target === 'doc-back') {
        if (documentType === 'civil_extract') setCivilExtractBackImage(dataUrl);
        else setIdBackImage(dataUrl);
      } else if (target === 'selfie-front') setSelfieIdFrontImage(dataUrl);
      else setSelfieIdBackImage(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر قراءة الصورة.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !firstName.trim() ||
      !fatherName.trim() ||
      !surname.trim() ||
      !motherName.trim() ||
      !nationalNumber.trim() ||
      !birthDate ||
      !birthPlace.trim()
    ) {
      setError('أكمل جميع الحقول الشخصية (الاسم، الأب، الكنية، الأم، الرقم الوطني، المواليد، المدينة)');
      return;
    }

    const frontDoc = documentType === 'civil_extract' ? civilExtractFrontImage : idFrontImage;
    const backDoc = documentType === 'civil_extract' ? civilExtractBackImage : idBackImage;
    const docLabel = documentType === 'civil_extract' ? 'إخراج القيد' : 'الهوية الشخصية';

    if (!frontDoc || !backDoc) {
      setError(`يجب إرفاق صورة واضحة لـ ${docLabel} من الجهتين الأمامية والخلفية لمراجعة الإدارة.`);
      return;
    }

    const fullName = [firstName.trim(), fatherName.trim(), surname.trim()].join(' ');
    const profilePayload: UserIdentityProfile = {
      firstName: firstName.trim(),
      fullName,
      fatherName: fatherName.trim(),
      surname: surname.trim(),
      motherName: motherName.trim(),
      motherSurname: motherSurname.trim() || undefined,
      nationalNumber: nationalNumber.replace(/\D/g, ''),
      gender,
      marital,
      health,
      birthDate,
      city: birthPlace.trim(),
      birthPlace: birthPlace.trim(),
      documentType,
      idFrontImage: idFrontImage || undefined,
      idBackImage: idBackImage || undefined,
      civilExtractFrontImage: civilExtractFrontImage || undefined,
      civilExtractBackImage: civilExtractBackImage || undefined,
      selfieIdFrontImage: selfieIdFrontImage || undefined,
      selfieIdBackImage: selfieIdBackImage || undefined,
    };

    const saveRes = onSaveIdentity(profilePayload);
    if (!saveRes.ok) {
      setError(saveRes.message);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <SubPageHeader title="توثيق الحساب" onBack={onBack} />

      <section className="flex items-center gap-4 rounded-3xl bg-gradient-to-l from-[#003D28] to-[#008B45] p-5 text-white">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#9DF64A]">
          <FileCheck2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h3 className="flex items-center gap-2 font-display text-lg font-extrabold">
            <span>توثيق الحساب ومراجعة الوثائق</span>
            {user.verified && <VerifiedBadge size={20} />}
          </h3>
          <p className="mt-0.5 text-xs text-emerald-100/85">
            أرفق صور الهوية الشخصية أو إخراج القيد مع بياناتك ليتم التحقق منها يدوياً من قبل الإدارة.
          </p>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-[#E1EAE4] bg-white p-6"
        noValidate
      >
        {error && (
          <div
            role="alert"
            data-testid="identity-verification-error"
            className="rounded-xl border border-[#E53935]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
          >
            <p>{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormInput id="id-first-name" label="الاسم مفرداً" value={firstName} onChange={setFirstName} />
          <FormInput id="id-father" label="اسم الأب مفرداً" value={fatherName} onChange={setFatherName} />
          <FormInput id="id-surname" label="الكنية مفرداً" value={surname} onChange={setSurname} />
          <FormInput id="id-mother" label="اسم الأم مفرداً" value={motherName} onChange={setMotherName} />
          <FormInput
            id="id-mother-surname"
            label="كنية الأم (اختياري)"
            value={motherSurname}
            onChange={setMotherSurname}
          />
          <FormInput
            id="id-national"
            label="الرقم الوطني"
            value={nationalNumber}
            onChange={(v) => setNationalNumber(v.replace(/\D/g, ''))}
            ltr
          />

          <div>
            <label htmlFor="id-gender" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
              الجنس (ذكر / أنثى)
            </label>
            <select
              id="id-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
            >
              <option value="ذكر">ذكر</option>
              <option value="أنثى">أنثى</option>
            </select>
          </div>

          <div>
            <label htmlFor="id-birthdate" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
              المواليد
            </label>
            <input
              id="id-birthdate"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="id-marital" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
              الحالة الاجتماعية
            </label>
            <select
              id="id-marital"
              value={marital}
              onChange={(e) => setMarital(e.target.value)}
              className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
            >
              <option value="أعزب">أعزب</option>
              <option value="متزوج">متزوج</option>
              <option value="مطلق">مطلق</option>
              <option value="أرمل">أرمل</option>
            </select>
          </div>

          <div>
            <label htmlFor="id-health" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
              الحالة الصحية
            </label>
            <select
              id="id-health"
              value={health}
              onChange={(e) => setHealth(e.target.value)}
              className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none"
            >
              <option value="لا توجد حالة محددة">لا توجد حالة محددة</option>
              <option value="ذوو احتياجات خاصة">ذوو احتياجات خاصة</option>
              <option value="أخرى">أخرى</option>
            </select>
          </div>
        </div>

        <FormInput
          id="id-birthplace"
          label="المدينة / المحافظة"
          value={birthPlace}
          onChange={setBirthPlace}
        />

        {/* Real National ID Card OR Civil Registry Extract Photos (Front & Back) */}
        <div className="rounded-2xl border border-[#CDE8D6] bg-[#F5FBF7] p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#003D28]">
            <IdCard className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
            <span>الوثيقة الرسمية (أمامي وخلفي — لمراجعة الإدارة)</span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDocumentType('id_card')}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                documentType === 'id_card'
                  ? 'border-[#008B45] bg-[#008B45] text-white'
                  : 'border-[#D4E2DC] bg-white text-[#13241D]'
              }`}
            >
              <IdCard className="h-4 w-4" aria-hidden="true" />
              <span>البطاقة الشخصية (الهوية)</span>
            </button>
            <button
              type="button"
              onClick={() => setDocumentType('civil_extract')}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                documentType === 'civil_extract'
                  ? 'border-[#008B45] bg-[#008B45] text-white'
                  : 'border-[#D4E2DC] bg-white text-[#13241D]'
              }`}
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>إخراج القيد</span>
            </button>
          </div>

          <p className="mt-2 text-[11px] text-[#546B62]">
            أرفق صورة واضحة للجهة الأمامية والخلفية ليتم مراجعتها ومطابقتها يدوياً من قبل الإدارة.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <PhotoUploadBox
              inputId="verify-doc-front"
              inputRef={docFrontRef}
              label={
                documentType === 'civil_extract'
                  ? 'إخراج القيد (الجهة الأمامية)'
                  : 'صورة الهوية (الجهة الأمامية)'
              }
              ariaLabel={
                documentType === 'civil_extract'
                  ? 'إخراج القيد — الجهة الأمامية'
                  : 'صورة الهوية الشخصية — الجهة الأمامية'
              }
              image={documentType === 'civil_extract' ? civilExtractFrontImage : idFrontImage}
              onChange={(e) => handlePhotoUpload('doc-front', e)}
              onClear={() =>
                documentType === 'civil_extract'
                  ? setCivilExtractFrontImage('')
                  : setIdFrontImage('')
              }
            />
            <PhotoUploadBox
              inputId="verify-doc-back"
              inputRef={docBackRef}
              label={
                documentType === 'civil_extract'
                  ? 'إخراج القيد (الجهة الخلفية)'
                  : 'صورة الهوية (الجهة الخلفية)'
              }
              ariaLabel={
                documentType === 'civil_extract'
                  ? 'إخراج القيد — الجهة الخلفية'
                  : 'صورة الهوية الشخصية — الجهة الخلفية'
              }
              image={documentType === 'civil_extract' ? civilExtractBackImage : idBackImage}
              onChange={(e) => handlePhotoUpload('doc-back', e)}
              onClear={() =>
                documentType === 'civil_extract'
                  ? setCivilExtractBackImage('')
                  : setIdBackImage('')
              }
            />
          </div>
        </div>

        {/* Optional Selfie + Document Front & Back Upload */}
        <div className="rounded-2xl border border-[#CDE8D6] bg-[#F5FBF7] p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#003D28]">
            <Camera className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
            <span>صورة الوثيقة مع الوجه (اختياري لتعزيز التوثيق)</span>
          </div>
          <p className="mt-1 text-[11px] text-[#546B62]">
            يمكنك إرفاق صورة لك حاملاً الوثيقة من الجهة الأمامية والخلفية.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <PhotoUploadBox
              inputId="selfie-id-front"
              inputRef={selfieFrontRef}
              label="الهوية مع الوجه (أمامي)"
              ariaLabel="صورة الهوية مع الوجه — الجهة الأمامية"
              image={selfieIdFrontImage}
              onChange={(e) => handlePhotoUpload('selfie-front', e)}
              onClear={() => setSelfieIdFrontImage('')}
            />
            <PhotoUploadBox
              inputId="selfie-id-back"
              inputRef={selfieBackRef}
              label="الهوية مع الوجه (خلفي)"
              ariaLabel="صورة الهوية مع الوجه — الجهة الخلفية"
              image={selfieIdBackImage}
              onChange={(e) => handlePhotoUpload('selfie-back', e)}
              onClear={() => setSelfieIdBackImage('')}
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#008B45] px-5 py-3 text-sm font-bold text-white hover:bg-[#007339]"
        >
          <span>حفظ بيانات التوثيق وإرسالها لمراجعة الإدارة</span>
        </button>
      </form>
    </div>
  );
};

const PhotoUploadBox: React.FC<{
  inputId: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  label: string;
  ariaLabel: string;
  image: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
}> = ({ inputId, inputRef, label, ariaLabel, image, onChange, onClear }) => (
  <div className="rounded-xl border border-dashed border-[#B7D5C4] bg-white p-3 text-center">
    <input
      ref={inputRef}
      id={inputId}
      type="file"
      accept="image/*"
      onChange={onChange}
      className="sr-only"
      aria-label={ariaLabel}
    />
    {image ? (
      <div className="space-y-2">
        <img src={image} alt={label} className="mx-auto h-28 w-full rounded-lg object-cover" />
        <div className="flex items-center justify-between text-[11px] font-bold text-[#008B45]">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </span>
          <button
            type="button"
            onClick={onClear}
            aria-label={`إزالة ${label}`}
            className="rounded p-1 text-[#E53935] hover:bg-[#FEF2F2]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    ) : (
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex min-h-[92px] w-full flex-col items-center justify-center gap-1.5 text-xs font-bold text-[#003D28] hover:text-[#008B45]"
      >
        <ImageUp className="h-6 w-6 text-[#008B45]" aria-hidden="true" />
        <span>{label}</span>
      </button>
    )}
  </div>
);

const FormInput: React.FC<{
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  ltr?: boolean;
}> = ({ id, label, value, onChange, ltr }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-[#13241D]">
      {label}
    </label>
    <input
      id={id}
      type="text"
      dir={ltr ? 'ltr' : 'rtl'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-sm text-[#13241D] focus:border-[#008B45] focus:bg-white focus:outline-none ${
        ltr ? 'text-right font-mono' : ''
      }`}
    />
  </div>
);

/* ================================================================
   3. Security Page (تغيير كلمة السر ورمز الأمان لاستعادة الحساب)
   ================================================================ */
export const SecurityView: React.FC<{
  user: WalletAccount;
  onBack: () => void;
  onChangePassword: (current: string, next: string) => { ok: boolean; message: string };
  onUpdateRecoveryCode: (params: {
    currentPassword: string;
    newSecurityCode: string;
  }) => { ok: boolean; message: string };
}> = ({ user, onBack, onChangePassword, onUpdateRecoveryCode }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [codePassword, setCodePassword] = useState('');
  const [newRecoveryCode, setNewRecoveryCode] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (next.length < 8 || next !== confirm) {
      setFeedback({
        ok: false,
        text: 'تأكد من تطابق كلمة السر الجديدة وأنها 8 أحرف على الأقل',
      });
      return;
    }

    const res = onChangePassword(current, next);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setCurrent('');
      setNext('');
      setConfirm('');
    }
  };

  const handleUpdateCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCodeFeedback(null);
    const res = onUpdateRecoveryCode({
      currentPassword: codePassword,
      newSecurityCode: newRecoveryCode,
    });
    setCodeFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setCodePassword('');
      setNewRecoveryCode('');
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <SubPageHeader title="الأمان والحماية" onBack={onBack} />

      <section className="flex items-center gap-4 rounded-3xl bg-gradient-to-l from-[#003D28] to-[#008B45] p-5 text-white">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#9DF64A]">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h3 className="font-display text-lg font-extrabold">حماية الحساب</h3>
          <p className="mt-0.5 text-xs text-emerald-100/85">
            إدارة كلمة السر ورمز الأمان الخاص باستعادة الحساب عند نسيان كلمة السر.
          </p>
        </div>
      </section>

      {/* Change Password Card */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-[#E1EAE4] bg-white p-6"
        noValidate
      >
        <h4 className="font-display text-base font-extrabold text-[#003D28]">تغيير كلمة السر</h4>

        {feedback && (
          <div
            role="alert"
            className={`rounded-xl px-4 py-3 text-sm font-semibold ${
              feedback.ok
                ? 'bg-[#EAF7F0] text-[#003D28]'
                : 'bg-[#FEF2F2] text-[#B91C1C]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="flex items-center justify-between rounded-xl border border-[#CDE8D6] bg-[#F5FBF7] px-4 py-3 text-xs">
          <span className="font-semibold text-[#003D28]">البريد الإلكتروني للحساب:</span>
          <span className="font-mono font-bold text-[#008B45]" dir="ltr">
            {user.email}
          </span>
        </div>

        <div>
          <label htmlFor="sec-current" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
            كلمة السر الحالية
          </label>
          <input
            id="sec-current"
            type="password"
            dir="ltr"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-right text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="sec-next" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
            كلمة السر الجديدة (8 أحرف على الأقل)
          </label>
          <input
            id="sec-next"
            type="password"
            dir="ltr"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-right text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="sec-confirm" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
            تأكيد كلمة السر الجديدة
          </label>
          <input
            id="sec-confirm"
            type="password"
            dir="ltr"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-right text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#008B45] px-5 py-3 text-sm font-bold text-white hover:bg-[#007339]"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
          <span>حفظ كلمة السر الجديدة</span>
        </button>
      </form>

      {/* Account Recovery Security Code Card */}
      <form
        onSubmit={handleUpdateCodeSubmit}
        className="space-y-4 rounded-3xl border border-[#E1EAE4] bg-white p-6"
        noValidate
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#008B45]" aria-hidden="true" />
          <h4 className="font-display text-base font-extrabold text-[#003D28]">
            رمز الأمان لاستعادة الحساب (6 أرقام)
          </h4>
        </div>
        <p className="text-xs leading-relaxed text-[#546B62]">
          يُعامل هذا الرمز تماماً مثل كلمة السر ويُحفظ مشفراً لدى فريق الإدارة. عند نسيان كلمة السر
          يتم إدخاله يدوياً ليقوم فريق الإدارة بمطابقته واستعادة الحساب.
        </p>

        {codeFeedback && (
          <div
            role="alert"
            className={`rounded-xl px-4 py-3 text-sm font-semibold ${
              codeFeedback.ok
                ? 'bg-[#EAF7F0] text-[#003D28]'
                : 'bg-[#FEF2F2] text-[#B91C1C]'
            }`}
          >
            {codeFeedback.text}
          </div>
        )}

        <div>
          <label htmlFor="sec-code-pass" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
            كلمة السر الحالية للتأكيد
          </label>
          <input
            id="sec-code-pass"
            type="password"
            dir="ltr"
            value={codePassword}
            onChange={(e) => setCodePassword(e.target.value)}
            className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-right text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="sec-new-code" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
            رمز الأمان الجديد (6 أرقام — يُعامل مثل كلمة السر)
          </label>
          <input
            id="sec-new-code"
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={6}
            dir="ltr"
            value={newRecoveryCode}
            onChange={(e) =>
              setNewRecoveryCode(normalizeLocalizedDigits(e.target.value).replace(/\D/g, ''))
            }
            placeholder="••••••"
            className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-right font-mono text-sm tracking-widest focus:border-[#008B45] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#003D28] px-5 py-3 text-sm font-bold text-white hover:bg-[#005437]"
        >
          <KeyRound className="h-4 w-4 text-[#9DF64A]" aria-hidden="true" />
          <span>تحديث رمز الأمان لاستعادة الحساب</span>
        </button>
      </form>
    </div>
  );
};

/* ================================================================
   4. Support Page (المساعدة والدعم — تصل للمالك والإداريين مع صورة)
   ================================================================ */
export const SupportView: React.FC<{
  onBack: () => void;
  onSubmitSupport: (params: {
    subject: string;
    message: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
  }) => string | null;
}> = ({ onBack, onSubmitSupport }) => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleAttachImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const compressed = await readAndCompressImage(file);
      setAttachmentDataUrl(compressed);
      setAttachmentName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرفاق الصورة.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!subject.trim() || !message.trim()) {
      setError('أدخل موضوع الرسالة وتفاصيلها');
      return;
    }
    const err = onSubmitSupport({
      subject: subject.trim(),
      message: message.trim(),
      attachmentDataUrl: attachmentDataUrl || undefined,
      attachmentName: attachmentName || undefined,
    });
    if (err) {
      setError(err);
      return;
    }
    setSubject('');
    setMessage('');
    setAttachmentDataUrl('');
    setAttachmentName('');
    setSubmittedNotice(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <SubPageHeader title="المساعدة والدعم" onBack={onBack} />

      <section className="flex items-center gap-4 rounded-3xl bg-gradient-to-l from-[#003D28] to-[#008B45] p-5 text-white">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#9DF64A]">
          <Headphones className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h3 className="font-display text-lg font-extrabold">الدعم الفني</h3>
          <p className="mt-0.5 text-xs text-emerald-100/85">
            تصل جميع رسائلك وصورك المرفقة مباشرة إلى الإدارة وفريق الإشراف لمتابعتها.
          </p>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-[#E1EAE4] bg-white p-6"
        noValidate
      >
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#E53935]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="sup-subject" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
            موضوع الرسالة
          </label>
          <input
            id="sup-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="مثال: استفسار حول الإرسال أو الفاتورة"
            className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="sup-message" className="mb-1.5 block text-xs font-semibold text-[#13241D]">
            تفاصيل الرسالة
          </label>
          <textarea
            id="sup-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="اشرح مشكلتك أو استفسارك بالتفصيل..."
            className="w-full rounded-xl border border-[#D4E2DC] bg-[#FAFDFC] px-3.5 py-3 text-sm focus:border-[#008B45] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="rounded-2xl border border-dashed border-[#B7D5C4] bg-[#F7FBF9] p-4">
          <input
            ref={fileRef}
            id="support-image-upload"
            type="file"
            accept="image/*"
            onChange={handleAttachImage}
            className="sr-only"
            aria-label="إرفاق صورة ضمن رسالة الدعم الفني"
          />
          {attachmentDataUrl ? (
            <div className="flex items-center gap-3">
              <img
                src={attachmentDataUrl}
                alt="الصورة المرفقة"
                className="h-16 w-16 rounded-xl object-cover border border-[#D4E2DC]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#003D28]">
                  {attachmentName || 'صورة مرفقة'}
                </p>
                <p className="text-[11px] text-[#008B45]">جاهزة للإرسال مع الرسالة</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAttachmentDataUrl('');
                  setAttachmentName('');
                }}
                aria-label="إزالة الصورة المرفقة"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#E53935] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 text-xs font-bold text-[#003D28] hover:text-[#008B45]"
            >
              <ImageUp className="h-4 w-4 text-[#008B45]" aria-hidden="true" />
              <span>إرفاق صورة مع رسالة الدعم الفني (اختياري)</span>
            </button>
          )}
        </div>

        {submittedNotice && (
          <div
            role="status"
            data-testid="support-submitted-confirmation"
            className="rounded-xl border border-[#16A34A]/35 bg-[#ECFDF3] px-4 py-3 text-xs font-bold text-[#15803D]"
          >
            تم تسليم رسالتك بسرية تامة إلى فريق الإدارة فقط. حرصاً على الخصوصية، لا تُعرض رسائل
            الدعم المرسلة داخل حسابات المستخدمين.
          </div>
        )}

        <button
          type="submit"
          data-testid="support-submit-btn"
          className="min-h-[48px] w-full rounded-xl bg-[#008B45] px-5 py-3 text-sm font-bold text-white hover:bg-[#007339]"
        >
          إرسال الرسالة إلى الإدارة والدعم
        </button>
      </form>

      {/* Strict Privacy Notice (Rules 8-10): Sent support tickets NEVER appear to users */}
      <div
        data-testid="support-privacy-notice"
        className="flex items-start gap-2.5 rounded-2xl border border-[#CDE8D6] bg-[#F2FBF6] p-4 text-xs leading-relaxed text-[#003D28]"
      >
        <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#008B45]" aria-hidden="true" />
        <p>
          <strong>خصوصية رسائل الدعم:</strong> تصل رسائلك ومرفقاتك إلى حسابات الإداريين والمالك
          فقط، ولا تظهر رسائل الدعم المرسلة لدى المستخدمين بعد إرسالها.
        </p>
      </div>
    </div>
  );
};

/* ================================================================
   5. About Page (حول التطبيق)
   ================================================================ */
export const AboutView: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="mx-auto max-w-2xl space-y-5">
    <SubPageHeader title="حول التطبيق" onBack={onBack} />

    <div className="flex flex-col items-center rounded-3xl border border-[#E1EAE4] bg-white p-7 text-center">
      <WalletLogo size={96} />
      <h3 className="mt-4 font-display text-2xl font-black text-[#003D28]">
        {APP_NAME}
      </h3>
      <p className="text-sm text-[#546B62]">محفظتك المالية بكل أمان</p>
    </div>

    <div className="rounded-2xl border border-[#E1EAE4] bg-white p-5 text-sm leading-relaxed text-[#13241D]">
      تطبيق سوريا كاش يوفر لك إدارة آمنة وسريعة لرصيدك والإرسال والاستلام عبر رقم المحفظة أو
      صورة رمز QR بالليرة السورية الجديدة، مع تسجيل دخول عبر البريد الإلكتروني وكلمة السر فقط،
      ومراجعة يدوية من الإدارة وحماية كاملة للبيانات.
    </div>

    <div className="overflow-hidden rounded-2xl border border-[#E1EAE4] bg-white divide-y divide-[#EEF3F1]">
      <div className="flex items-center gap-3.5 px-5 py-4">
        <Info className="h-5 w-5 shrink-0 text-[#008B45]" aria-hidden="true" />
        <div>
          <p className="text-xs text-[#546B62]">العملة المعتمدة</p>
          <p className="text-sm font-bold text-[#13241D]">{CURRENCY_NAME}</p>
        </div>
      </div>
      <div className="flex items-center gap-3.5 px-5 py-4">
        <Info className="h-5 w-5 shrink-0 text-[#008B45]" aria-hidden="true" />
        <div>
          <p className="text-xs text-[#546B62]">الإصدار</p>
          <p className="font-mono text-sm font-bold text-[#13241D]" dir="ltr">
            1.0.0
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3.5 px-5 py-4">
        <Shield className="h-5 w-5 shrink-0 text-[#008B45]" aria-hidden="true" />
        <div>
          <p className="text-xs text-[#546B62]">الخصوصية والأمان</p>
          <p className="text-sm font-semibold text-[#13241D]">
            تُحفظ جميع بياناتك ومستندات التوثيق داخل حسابك الخاص مع حماية كاملة ضد انتحال الشخصيات.
          </p>
        </div>
      </div>
    </div>
  </div>
);
