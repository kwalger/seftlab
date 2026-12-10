'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Share2,
  Send,
  ArrowRight,
  Award,
  Bookmark,
  Flame,
  FlaskConical,
  Info,
  Layers,
  ShieldCheck,
  UserSearch,
} from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { ACHIEVEMENT_BADGES, LABS_METADATA, STUDENTS_DATA } from '@/data/mock-data';
import { PORTFOLIO_OUTPUT_SHOWCASE } from '@/lib/voluntary-impact-data';
import { findStudentProfileClient } from '@/lib/client-user-sync';
import { normalizeStudentIdentifier } from '@/lib/student-profile';
import {
  generateStudentSkillMetrics,
  generateRadarChartAxes,
  calculateSkillLevelFromXp,
} from '@/lib/labs/skill-calculator';
import { CertificateModal, getCertificateId } from '@/components/shared/certificate-modal';
import { triggerHaptic } from '@/lib/haptics';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { contactStudentSchema, ContactStudentFormValues } from '@/lib/validations';
import { StudentTalent } from '@/types';

interface StudentProfileClientProps {
  initialUsername: string;
  initialStudent?: StudentTalent | null;
  isSimulatedProfile?: boolean;
  /** The server found the profile but its owner made it private. */
  isPrivateProfile?: boolean;
}

export function StudentProfileClient({
  initialUsername,
  initialStudent,
  isSimulatedProfile = false,
  isPrivateProfile = false,
}: StudentProfileClientProps) {
  const {
    allStudents,
    currentStudent,
    shortlistedUsernames,
    toggleShortlistStudent,
    sendCompanyMessage,
  } = useAppStore();

  const { raw, normalized } = useMemo(
    () => normalizeStudentIdentifier(initialUsername),
    [initialUsername]
  );

  const [lookupResult, setLookupResult] = useState<{
    key: string;
    student: StudentTalent | null;
  } | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [failedAvatarSrc, setFailedAvatarSrc] = useState<string | null>(null);

  const isOwnProfile = Boolean(
    raw &&
      currentStudent &&
      currentStudent.id !== 'stu-current' &&
      (currentStudent.username.toLowerCase() === normalized ||
        currentStudent.id === raw)
  );

  const localMatch = useMemo(() => {
    if (!raw) return null;
    if (isOwnProfile && currentStudent) {
      return currentStudent;
    }
    return (
      allStudents.find(
        (s) => s.username.toLowerCase() === normalized || s.id === raw
      ) || null
    );
  }, [allStudents, currentStudent, isOwnProfile, normalized, raw]);

  useEffect(() => {
    if (initialStudent || isPrivateProfile) return;

    let cancelled = false;
    findStudentProfileClient(initialUsername)
      .then((found) => {
        if (!cancelled) {
          setLookupResult({ key: initialUsername, student: found });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLookupResult({ key: initialUsername, student: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialUsername, initialStudent, isPrivateProfile]);

  const firestoreStudent =
    lookupResult?.key === initialUsername ? lookupResult.student : null;
  const student = initialStudent ?? firestoreStudent ?? localMatch ?? null;
  const isLoading = !student && lookupResult?.key !== initialUsername;

  const isDemoProfile =
    Boolean(student) &&
    !firestoreStudent &&
    (isSimulatedProfile ||
      STUDENTS_DATA.some(
        (s) => s.id === student?.id || s.username === student?.username
      ));

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactStudentFormValues>({
    resolver: zodResolver(contactStudentSchema),
    defaultValues: {
      companyName: 'مؤسسة / جهة عمل مهتمة',
      senderRole: 'مسؤول التقييم والتوظيف',
      offeredRoleType: 'فرصة عمل أو تدريب ميداني',
      subject: student ? `دعوة لمقابلة عمل — ${student.fullName}` : '',
      message: student
        ? `مرحباً ${student.fullName}، اطلعنا على نتائجك الموثقة في مختبرات SEFT Lab ونود دعوتك لمقابلة تعارف قصيرة.`
        : '',
    },
  });

  useEffect(() => {
    if (!student) return;
    reset({
      companyName: 'مؤسسة / جهة عمل مهتمة',
      senderRole: 'مسؤول التقييم والتوظيف',
      offeredRoleType: 'فرصة عمل أو تدريب ميداني',
      subject: `دعوة لمقابلة عمل — ${student.fullName}`,
      message: `مرحباً ${student.fullName}، اطلعنا على نتائجك الموثقة في مختبرات SEFT Lab ونود دعوتك لمقابلة تعارف قصيرة.`,
    });
  }, [student, reset]);

  // Only the owner sees a private profile; everyone else gets a short notice.
  const isHiddenProfile =
    !isOwnProfile && (isPrivateProfile || student?.isPublicToCompanies === false);

  if (isHiddenProfile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-[20px] border border-[#E3E8F0] bg-white p-8 text-center dark:border-[#1E325C] dark:bg-[#0A1630]">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#2F6BFF]/10 text-[#2F6BFF]">
            <ShieldCheck className="h-7 w-7 stroke-[1.5]" />
          </div>
          <h1 className="text-xl font-semibold text-[#0A1630] sm:text-2xl dark:text-[#FAFBFC]">
            هذا البروفايل خاص
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#526077] dark:text-[#94A3B8]">
            اختار صاحب البروفايل إخفاءه عن العموم وجهات العمل. يمكنك تصفح لوحة المتصدرين أو الانتقال إلى المختبرات.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/leaderboard">
              <Button size="sm">عرض جدول المتصدرين</Button>
            </Link>
            <Link href="/labs">
              <Button variant="outline" size="sm">
                استكشاف المختبرات
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading && !student) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-[20px] border border-[#E3E8F0] bg-white p-8 text-center dark:border-[#1E325C] dark:bg-[#0A1630]">
          <div className="mx-auto mb-4 h-16 w-16 animate-pulse rounded-[14px] bg-[#E3E8F0] dark:bg-[#1E325C]" />
          <div className="mx-auto mb-3 h-6 w-56 animate-pulse rounded bg-[#E3E8F0] dark:bg-[#1E325C]" />
          <p className="text-sm font-medium text-[#526077] dark:text-[#94A3B8]">
            جارٍ تحميل ملف الطالب من قاعدة البيانات...
          </p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-[20px] border border-[#E3E8F0] bg-white p-8 text-center dark:border-[#1E325C] dark:bg-[#0A1630]">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#2F6BFF]/10 text-[#2F6BFF]">
            <UserSearch className="h-7 w-7 stroke-[1.5]" />
          </div>
          <h1 className="text-xl font-semibold text-[#0A1630] sm:text-2xl dark:text-[#FAFBFC]">
            لم يتم العثور على ملف الطالب
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#526077] dark:text-[#94A3B8]">
            لا يوجد سجل مطابق للمعرف{' '}
            <code
              dir="ltr"
              className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-xs text-[#2F6BFF] dark:bg-[#1E325C]"
            >
              {raw || initialUsername}
            </code>{' '}
            في قاعدة البيانات حالياً. يمكنك تصفح لوحة المتصدرين أو الانتقال إلى المختبرات.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/leaderboard">
              <Button size="sm">عرض جدول المتصدرين</Button>
            </Link>
            <Link href="/labs">
              <Button variant="outline" size="sm">
                استكشاف المختبرات
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isShortlisted = shortlistedUsernames.includes(student.username);
  const skillMetrics = generateStudentSkillMetrics(student.labXp);
  const radarAxes = generateRadarChartAxes(student.labXp);
  const overallLevel = calculateSkillLevelFromXp(Math.round(student.totalXp / 3.5));

  const earnedBadges = ACHIEVEMENT_BADGES.filter((b) =>
    student.earnedBadges.includes(b.id)
  );
  const rawAvatarSrc = student.photoURL || student.avatarUrl;
  // Fall back to initials when the stored photo URL is broken or expired.
  const avatarSrc = rawAvatarSrc && rawAvatarSrc !== failedAvatarSrc ? rawAvatarSrc : null;
  const labsStarted = Object.values(student.labXp).filter((xp) => xp > 0).length;
  const profileUrl = `https://seftlab.com/students/${student.username}`;

  const handleShareProfile = () => {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/students/${student.username}`
        : `https://seftlab.com/students/${student.username}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(url);
    }
    toast.success('تم نسخ رابط البروفايل المهني إلى الحافظة');
  };

  const onSubmitContact = (values: ContactStudentFormValues) => {
    sendCompanyMessage({
      studentUsername: student.username,
      studentName: student.fullName,
      companyName: values.companyName,
      companyInitials: values.companyName.slice(0, 2),
      companyGradient: 'from-blue-600 to-cyan-500',
      senderRole: values.senderRole,
      offeredRoleType: values.offeredRoleType,
      subject: values.subject,
      message: values.message,
    });
    toast.success(`تم إرسال الدعوة مباشرة إلى ${student.fullName}`);
    setContactOpen(false);
    reset();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-14 lg:px-8">
      {/* Breadcrumb Bar */}
      <div className="mb-6 md:mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8F0] pb-4 dark:border-[#1E325C]">
        <Link
          href="/leaderboard"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#0A1630]/70 hover:text-[#2F6BFF] dark:text-[#94A3B8]"
        >
          <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
          <span>العودة إلى جدول المتصدرين</span>
        </Link>
        <span className="text-xs font-semibold text-[#2F6BFF]">
          {isDemoProfile ? (
            'بروفايل أعمال · نموذج محاكاة توضيحي'
          ) : (
            <>
              بروفايل الأعمال العملي ·{' '}
              <bdi dir="ltr" className="font-tabular">
                @{student.username}
              </bdi>
            </>
          )}
        </span>
      </div>

      {isDemoProfile && (
        <div
          role="note"
          aria-label="إشعار نموذج محاكاة توضيحي لبروفايل الأعمال"
          className="mb-6 flex flex-col justify-between gap-3 rounded-[16px] border border-[#F59E0B]/35 bg-[#FFFBEB]/80 p-4 sm:flex-row sm:items-center dark:border-[#F59E0B]/30 dark:bg-[#1E1607]"
        >
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309] dark:text-[#FBBF24]" />
            <p className="text-xs leading-relaxed text-[#475569] sm:text-sm dark:text-[#E2E8F0]">
              <strong className="text-[#0A1630] dark:text-white">
                نموذج محاكاة توضيحي — ليس مستفيداً فعلياً:
              </strong>{' '}
              يُعرض هذا البروفايل لشرح كيفية توثيق مخرجات الطالب العملية (عمليات وقوائم مالية، أكواد ومشاريع، تحليلات وقرارات) أمام أصحاب العمل.
            </p>
          </div>
          <Link
            href="/impact#transparency"
            className="inline-flex shrink-0 items-center rounded-full bg-[#0A1630] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2F6BFF]"
          >
            المؤشرات الحقيقية للمبادرة
          </Link>
        </div>
      )}

      {/* Professional Profile Card */}
      <section aria-label="ملف الطالب التعريفي" className="mb-6 md:mb-10 rounded-[16px] border border-[#E3E8F0] bg-white p-5 sm:p-9 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-1 flex-col items-start gap-4 sm:flex-row sm:gap-6">
            {avatarSrc ? (
              <Image
                src={avatarSrc}
                alt={student.fullName}
                width={80}
                height={80}
                unoptimized
                onError={() => setFailedAvatarSrc(avatarSrc)}
                className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-[14px] border border-[#E3E8F0] object-cover dark:border-[#1E325C]"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-[14px] bg-[#0A1630] text-xl sm:text-2xl font-semibold text-[#FAFBFC] dark:bg-[#2F6BFF]"
              >
                {(student.initials || student.fullName.trim().slice(0, 2)).slice(0, 2)}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight text-[#0A1630] sm:text-4xl dark:text-[#FAFBFC]">
                  {student.fullName}
                </h1>
                <Badge variant="default">المستوى: {overallLevel.level}</Badge>
              </div>

              <p className="mt-1.5 text-sm sm:text-base font-medium text-[#2F6BFF]">
                {student.major} — {student.university}
              </p>

              <p
                dir="auto"
                className="mt-2.5 max-w-2xl text-start text-sm leading-relaxed text-[#526077] [unicode-bidi:plaintext] dark:text-[#94A3B8]"
              >
                {student.bio}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E3E8F0] pt-4 text-xs text-[#526077] dark:border-[#1E325C] dark:text-[#94A3B8]">
                <span>المدينة: {student.city}</span>
                <span>
                  التخرج: <bdi className="font-tabular">{student.graduationYear}</bdi>
                </span>
                <span>
                  الاستمرارية: <bdi className="font-tabular">{student.streakDays}</bdi> يوم
                </span>
                <span className="font-semibold text-[#2F6BFF]">
                  الخبرة الموثقة:{' '}
                  <bdi dir="ltr" className="font-tabular">
                    {student.totalXp.toLocaleString('en-US')} XP
                  </bdi>
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                triggerHaptic('tap');
                handleShareProfile();
              }}
            >
              <Share2 className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>نسخ الرابط</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                triggerHaptic('success');
                toggleShortlistStudent(student.username);
                toast.success(
                  isShortlisted
                    ? 'تمت إزالة المرشح من القائمة المختصرة'
                    : 'تم حفظ المرشح في القائمة المختصرة'
                );
              }}
            >
              <Bookmark
                className={`h-3.5 w-3.5 stroke-[1.5] ${
                  isShortlisted ? 'fill-current text-[#2F6BFF]' : ''
                }`}
              />
              <span>{isShortlisted ? 'بالقائمة المختصرة' : 'حفظ بالقائمة'}</span>
            </Button>

            <Button
              size="sm"
              className="col-span-2 sm:col-span-1"
              onClick={() => {
                triggerHaptic('tap');
                setContactOpen(true);
              }}
            >
              <Send className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>تواصل مع المرشح</span>
            </Button>
          </div>
        </div>
      </section>

      {/* At-a-glance summary */}
      <section
        aria-label="ملخص سريع"
        className="mb-6 grid grid-cols-3 overflow-hidden rounded-[16px] border border-[#E3E8F0] bg-white md:mb-10 dark:border-[#1E325C] dark:bg-[#0A1630]"
      >
        {[
          { icon: FlaskConical, value: `${labsStarted} / 4`, label: 'مختبرات أنجز فيها مهام' },
          { icon: Award, value: student.totalXp.toLocaleString('en-US'), label: 'نقاط خبرة موثقة (XP)' },
          { icon: Flame, value: String(student.streakDays), label: 'يوم استمرارية' },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`px-3 py-5 text-center sm:px-6 ${
                idx > 0 ? 'border-s border-[#E3E8F0] dark:border-[#1E325C]' : ''
              }`}
            >
              <Icon className="mx-auto h-5 w-5 text-[#2F6BFF]" aria-hidden="true" />
              <p className="mt-2 font-tabular text-2xl font-bold text-[#0A1630] sm:text-3xl dark:text-[#FAFBFC]">
                <bdi dir="ltr">{item.value}</bdi>
              </p>
              <p className="mt-1 text-xs text-[#526077] dark:text-[#94A3B8]">{item.label}</p>
            </div>
          );
        })}
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Right Column (7 cols): Thin Skill Meters & Timeline of Achievements */}
        <div className="space-y-8 lg:col-span-7">
          {/* Skill Cards with Thin Meters */}
          <section className="rounded-[20px] border border-[#E3E8F0] bg-white p-4 sm:p-7 dark:border-[#1E325C] dark:bg-[#0F1E3E]">
            <div className="mb-5 sm:mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8F0] pb-4 dark:border-[#1E325C]">
              <div>
                <h2 className="text-xl font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                  مقاييس الأداء العملي المحسوبة من المختبرات
                </h2>
                <p className="mt-1 text-xs text-[#0A1630]/60 dark:text-[#94A3B8]">
                  تُشتق النسب المئوية مباشرة من التجارب العملية التي أتمّها الطالب داخل المنصة.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/12 px-3 py-1 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                تحقق تلقائي
              </span>
            </div>

            <div className="mb-5 flex items-start gap-2.5 rounded-[12px] bg-[#EEF4FF] p-3.5 text-xs leading-relaxed text-[#0A1630] dark:bg-[#0A1630] dark:text-[#E2E8F0]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6BFF]" aria-hidden="true" />
              <p>
                <strong>كيف يتم التحقق؟</strong> تُحسب النقاط والنسب تلقائياً من نتائج المهام التي يحلها الطالب داخل المختبرات، والتصحيح آلي. لا يوجد في المنصة حقل يُدخل فيه الطالب نقاطه بنفسه.
              </p>
            </div>

            <dl className="mb-5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#526077] dark:text-[#94A3B8]">
              <dt className="sr-only">مفتاح المستويات</dt>
              {[
                ['مبتدئ', '0–119 XP'],
                ['متوسط', '120–279 XP'],
                ['متقدم', '280–449 XP'],
                ['خبير', '450+ XP'],
              ].map(([lvl, range]) => (
                <dd key={lvl} className="inline-flex items-center gap-1.5">
                  <span className="font-semibold text-[#0A1630] dark:text-[#FAFBFC]">{lvl}</span>
                  <bdi dir="ltr" className="font-tabular">
                    {range}
                  </bdi>
                </dd>
              ))}
            </dl>

            <div className="space-y-5">
              {skillMetrics.map((metric) => {
                const labMeta = LABS_METADATA.find((l) => l.id === metric.labId);
                const labXp = student.labXp[metric.labId] || 0;
                return (
                  <div
                    key={metric.labId}
                    className="rounded-[12px] border border-[#E3E8F0] bg-[#FAFBFC] p-4 dark:border-[#1E325C] dark:bg-[#0A1630]"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                          {metric.skillName}
                        </span>
                        <Badge variant="default">{metric.level}</Badge>
                      </div>
                      <div className="flex items-center gap-3">
                        <bdi dir="ltr" className="font-tabular text-xs font-semibold text-[#2F6BFF]">
                          {labXp} XP · {metric.score}%
                        </bdi>
                        <CertificateModal
                          studentName={student.fullName}
                          labTitle={labMeta?.title || metric.skillName}
                          skillLevel={metric.level}
                          xpEarned={labXp}
                          certificateId={getCertificateId(student.username, metric.labId)}
                          verifyUrl={profileUrl}
                          triggerLabel="الشهادة"
                        />
                      </div>
                    </div>

                    {/* Thin 4px Architectural Progress Meter */}
                    <div className="my-3 h-1 w-full overflow-hidden rounded-full bg-[#E3E8F0] dark:bg-[#1E325C]">
                      <div
                        className="h-full bg-[#2F6BFF] transition-all duration-500"
                        style={{ width: `${metric.score}%` }}
                      />
                    </div>

                    {labMeta && (
                      <div className="flex flex-wrap gap-1.5">
                        {labMeta.skillsLearned.map((sub) => (
                          <span
                            key={sub}
                            className="rounded-[8px] border border-[#E3E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#0A1630] dark:border-[#1E325C] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]"
                          >
                            {sub}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Timeline of Practical Achievements & Education */}
          <section className="rounded-[20px] border border-[#E3E8F0] bg-white p-4 sm:p-7 dark:border-[#1E325C] dark:bg-[#0F1E3E]">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8F0] pb-4 dark:border-[#1E325C]">
              <div>
                <h2 className="text-lg font-medium text-[#0A1630] sm:text-xl dark:text-[#FAFBFC]">
                  المخرجات العملية في المختبرات الأربعة (بروفايل الأعمال)
                </h2>
                <p className="mt-1 text-xs text-[#526077] dark:text-[#94A3B8]">
                  الأعمال والسيناريوهات المنجزة التي تعرض كفاءة الطالب الفعلية أمام أصحاب العمل.
                </p>
              </div>
              <Layers className="h-5 w-5 text-[#2F6BFF]" />
            </div>

            <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PORTFOLIO_OUTPUT_SHOWCASE.map((output) => {
                const labXp = student.labXp[output.id] || 0;
                return (
                  <div
                    key={output.id}
                    className="rounded-[14px] border border-[#E3E8F0] bg-[#FAFBFC] p-4 dark:border-[#1E325C] dark:bg-[#0A1630]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#2F6BFF]">
                        {output.labTitle}
                      </span>
                      <bdi dir="ltr" className="font-tabular text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                        {labXp} XP
                      </bdi>
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                      {output.outputTitle}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#526077] dark:text-[#94A3B8]">
                      {output.evidenceExample}
                    </p>
                  </div>
                );
              })}
            </div>

            <h3 className="mb-5 border-t border-[#E3E8F0] pt-5 text-base font-medium text-[#0A1630] sm:text-lg dark:border-[#1E325C] dark:text-[#FAFBFC]">
              السجل الزمني للإنجازات العملية والتعليم
            </h3>

            <div className="relative mr-3 border-r border-[#E3E8F0] pr-6 space-y-6 dark:border-[#1E325C]">
              {/* Education node */}
              <div className="relative">
                <span className="absolute -right-[29px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#2F6BFF] bg-white dark:bg-[#0A1630]" />
                <span className="text-xs font-medium text-[#2F6BFF]">
                  السجل الأكاديمي · <bdi className="font-tabular">{student.graduationYear}</bdi>
                </span>
                <h3 className="mt-1 text-base font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                  {student.university} — {student.major}
                </h3>
                <p className="mt-1 text-xs text-[#0A1630]/70 dark:text-[#94A3B8]">
                  {student.educationDetails}
                </p>
              </div>

              {/* Practical Achievement nodes */}
              {student.topAchievements.length > 0 ? (
                student.topAchievements.map((ach, idx) => (
                  <div key={idx} className="relative">
                    <span className="absolute -right-[29px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#2F6BFF]" />
                    <span className="text-xs text-[#0A1630]/60 dark:text-[#94A3B8]">
                      إنجاز مختبري موثّق <bdi className="font-tabular">0{idx + 1}</bdi>
                    </span>
                    <p className="mt-1 text-sm font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                      {ach}
                    </p>
                  </div>
                ))
              ) : (
                <div className="relative">
                  <span className="absolute -right-[29px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#CBD5E1] dark:bg-[#1E325C]" />
                  <p className="text-xs text-[#526077] dark:text-[#94A3B8]">
                    لم تُسجَّل إنجازات مختبرية موثقة بعد.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Left Column (5 cols): Radar Chart & Verified Credentials */}
        <div className="space-y-6 sm:space-y-8 lg:col-span-5">
          <section className="rounded-[20px] border border-[#E3E8F0] bg-white p-4 sm:p-7 dark:border-[#1E325C] dark:bg-[#0F1E3E]">
            <h2 className="text-lg font-medium text-[#0A1630] dark:text-[#FAFBFC]">
              توازن المهارات
            </h2>
            <p className="mt-1 text-xs text-[#0A1630]/60 dark:text-[#94A3B8]">
              مستوى الطالب في كل محور، محسوب من أدائه في المختبرات.
            </p>
            <ul className="mt-5 space-y-4">
              {[...radarAxes]
                .sort((a, b) => b.value - a.value)
                .map((axis) => (
                  <li key={axis.axis}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium text-[#0A1630] dark:text-[#FAFBFC]">{axis.axis}</span>
                      <bdi dir="ltr" className="font-tabular text-sm font-bold text-[#2F6BFF]">
                        {axis.value}%
                      </bdi>
                    </div>
                    <div
                      className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E3E8F0] dark:bg-[#1E325C]"
                      role="progressbar"
                      aria-label={axis.axis}
                      aria-valuenow={axis.value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-full bg-[#2F6BFF]"
                        style={{ width: `${Math.max(0, Math.min(100, axis.value))}%` }}
                      />
                    </div>
                  </li>
                ))}
            </ul>
          </section>

          <section className="rounded-[20px] border border-[#E3E8F0] bg-white p-4 sm:p-7 dark:border-[#1E325C] dark:bg-[#0F1E3E]">
            <div className="mb-4 flex items-center justify-between border-b border-[#E3E8F0] pb-3 dark:border-[#1E325C]">
              <h2 className="text-lg font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                الأوسمة الموثقة
              </h2>
              <span className="font-tabular text-xs font-medium text-[#2F6BFF]">
                {earnedBadges.length} / {ACHIEVEMENT_BADGES.length}
              </span>
            </div>

            <div className="space-y-3">
              {earnedBadges.length > 0 ? (
                earnedBadges.map((badge, idx) => (
                  <div
                    key={badge.id}
                    className="flex items-start justify-between gap-3 rounded-[12px] border border-[#E3E8F0] bg-[#FAFBFC] p-3.5 dark:border-[#1E325C] dark:bg-[#0A1630]"
                  >
                    <div>
                      <h3 className="text-sm font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                        {badge.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#0A1630]/65 dark:text-[#94A3B8]">
                        {badge.description}
                      </p>
                    </div>
                    <span className="font-tabular text-xs font-medium text-[#2F6BFF]">
                      0{idx + 1}
                    </span>
                  </div>
                ))
              ) : (
                <div className="rounded-[12px] border border-dashed border-[#E3E8F0] p-4 text-center text-xs text-[#526077] dark:border-[#1E325C] dark:text-[#94A3B8]">
                  لم يحصل الطالب على أوسمة موثقة حتى الآن.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Contact Dialog */}
      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>مراسلة {student.fullName}</DialogTitle>
            <DialogDescription>
              أرسل دعوة رسمية لإجراء مقابلة عمل أو تدريب بناءً على السجل العملي للطالب.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmitContact)} className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                اسم الشركة
              </label>
              <Input {...register('companyName')} />
              {errors.companyName && (
                <p className="mt-1 text-xs text-[#2F6BFF]">{errors.companyName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                  اسم المسؤول والمسمى
                </label>
                <Input {...register('senderRole')} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                  نوع العرض
                </label>
                <Input {...register('offeredRoleType')} />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                عنوان الرسالة
              </label>
              <Input {...register('subject')} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                تفاصيل الدعوة
              </label>
              <textarea
                {...register('message')}
                rows={4}
                className="w-full rounded-[10px] border border-[#E3E8F0] bg-white p-3.5 text-base sm:text-sm text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setContactOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit">
                <Send className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>إرسال الدعوة</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
