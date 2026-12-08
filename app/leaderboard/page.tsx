'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  ArrowUpLeft,
  ArrowUpRight,
  SlidersHorizontal,
  Info,
} from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { UNIVERSITIES, MAJORS, LABS_METADATA } from '@/data/mock-data';
import { calculateSkillLevelFromXp } from '@/lib/labs/skill-calculator';
import { getBreadcrumbJsonLd, safeJsonLdStringify } from '@/lib/seo/json-ld';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { LabId } from '@/types';
import { useI18n } from '@/lib/i18n';
import { UniversityRankingBoard } from '@/components/achievements/university-ranking-board';

/**
 * The student list below uses illustrative sample profiles. It stays hidden
 * until the platform has enough real students; the university ranking above
 * is built from real, verified lab results only.
 */
const SHOW_DEMO_STUDENTS = false;

const LAB_TITLES_EN: Record<LabId, string> = {
  accounting: 'Financial Accounting Lab',
  marketing: 'Digital Marketing Lab',
  management: 'Business Management Lab',
  python: 'Python Coding Lab',
  anatomy: 'Anatomy Lab',
};

const SKILL_LEVEL_EN: Record<string, string> = {
  خبير: 'Expert',
  متقدم: 'Advanced',
  متوسط: 'Intermediate',
  مبتدئ: 'Beginner',
};

export default function LeaderboardPage() {
  const { allStudents } = useAppStore();
  const { isEn, pick } = useI18n();
  const DirectionArrow = isEn ? ArrowUpRight : ArrowUpLeft;

  const [selectedLab, setSelectedLab] = useState<'all' | LabId>('all');
  const [selectedUniversity, setSelectedUniversity] = useState<string>('all');
  const [selectedMajor, setSelectedMajor] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const rankedStudents = useMemo(() => {
    return allStudents
      .filter((s) => s.isPublicToCompanies)
      .filter((s) => {
        if (selectedUniversity !== 'all' && s.university !== selectedUniversity) return false;
        if (selectedMajor !== 'all' && s.major !== selectedMajor) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          return (
            s.fullName.toLowerCase().includes(q) ||
            s.university.toLowerCase().includes(q) ||
            s.major.toLowerCase().includes(q) ||
            s.city.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .map((s) => {
        const displayXp =
          selectedLab === 'all' ? s.totalXp : s.labXp[selectedLab] || 0;
        return {
          ...s,
          displayXp,
          skillInfo: calculateSkillLevelFromXp(
            selectedLab === 'all' ? Math.round(s.totalXp / 3.5) : displayXp
          ),
        };
      })
      .sort((a, b) => b.displayXp - a.displayXp);
  }, [allStudents, selectedLab, selectedUniversity, selectedMajor, searchQuery]);

  const activeFiltersCount =
    (selectedLab !== 'all' ? 1 : 0) +
    (selectedUniversity !== 'all' ? 1 : 0) +
    (selectedMajor !== 'all' ? 1 : 0);

  const topThree = rankedStudents.slice(0, 3);
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: pick('الرئيسية', 'Home'), path: '/' },
    { name: pick('جدول المتصدرين', 'Leaderboard'), path: '/leaderboard' },
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }}
      />

      {/* Editorial Header */}
      <header className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E3E8F0] pb-6 sm:mb-8 sm:flex-row sm:items-end sm:pb-8 dark:border-[#1E325C]">
        <div>
          <span className="font-tabular text-xs font-medium tracking-widest text-[#2F6BFF] uppercase">
            {pick(
              'LIVE RANKING · ترتيب مباشر',
              'LIVE RANKING · VERIFIED RESULTS'
            )}
          </span>
          <h1
            className="mt-2 font-medium tracking-tight text-[#0A1630] dark:text-[#FAFBFC]"
            style={{ fontSize: 'clamp(28px, 4vw, 52px)', lineHeight: 1.15 }}
          >
            {pick(
              'المتصدرون: الجامعات الأكثر إنجازاً عملياً.',
              'Leaderboard: universities by practical results.'
            )}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#526077] sm:text-base dark:text-[#94A3B8]">
            {pick(
              'كل مختبر بيخلّصه طالب بنجاح بيضيف نقاط لجامعته. الترتيب محسوب من نتائج حقيقية محفوظة فقط.',
              'Every lab a student completes adds points to their university, computed from real saved results only.'
            )}
          </p>
        </div>

        <Link href="/labs" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto">
            <span>{pick('انتقل إلى المختبرات', 'Open Labs Catalog')}</span>
            <DirectionArrow className="h-4 w-4 stroke-[1.5]" />
          </Button>
        </Link>
      </header>

      <UniversityRankingBoard />

      {SHOW_DEMO_STUDENTS && (
        <>
      {/* Transparency Notice Banner */}
      <div
        role="note"
        aria-label={pick(
          'إشعار الشفافية للنماذج التوضيحية',
          'Transparency Notice for Sample Profiles'
        )}
        className="mb-8 flex flex-col justify-between gap-3 rounded-[16px] border border-[#F59E0B]/35 bg-[#FFFBEB]/80 p-4 sm:flex-row sm:items-center dark:border-[#F59E0B]/30 dark:bg-[#1E1607]"
      >
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309] dark:text-[#FBBF24]" />
          <div className="text-xs leading-relaxed text-[#475569] sm:text-sm dark:text-[#E2E8F0]">
            <strong className="text-[#0A1630] dark:text-white">
              {pick(
                'نماذج محاكاة توضيحية — ليست بيانات تشغيلية أو مستفيدين فعليين:',
                'Illustrative Simulation Models — Not Live Operational Beneficiary Data:'
              )}
            </strong>{' '}
            {pick(
              'الملفات والنقاط المعروضة في هذه الصفحة أمثلة توضيحية لشرح طريقة عرض المخرجات العملية والتصنيف الآلي، ولا تمثل إحصاءات تشغيلية أو أعداد مستفيدين فعليين.',
              'Profiles and XP scores shown here are demo examples illustrating how verified lab outputs and rankings work, not live registered learner counts.'
            )}
          </div>
        </div>
        <Link
          href="/impact#transparency"
          className="inline-flex shrink-0 items-center gap-1 self-start rounded-full bg-[#0A1630] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2F6BFF] sm:self-center"
        >
          <span>{pick('عرض البيانات الفعلية للمنصة', 'View Verified Real Data')}</span>
          <DirectionArrow className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Mobile Compact Filter Row (< md) + Full Vaul Filter Bottom Sheet */}
      <div className="mb-6 flex items-center gap-2 md:hidden">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#526077] dark:text-[#94A3B8]" />
          <Input
            type="search"
            inputMode="search"
            enterKeyHint="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={pick('ابحث بالاسم أو الجامعة...', 'Search name or university...')}
            className="ps-10 text-start"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setFilterSheetOpen(true)}
          className="min-h-[46px] shrink-0 gap-2 px-3.5"
        >
          <SlidersHorizontal className="h-4 w-4 stroke-[1.5] text-[#2F6BFF]" />
          <span>{pick('تصفية', 'Filter')}</span>
          {activeFiltersCount > 0 && (
            <span className="font-tabular flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2F6BFF] px-1 text-[11px] font-semibold text-white">
              {activeFiltersCount}
            </span>
          )}
        </Button>
      </div>

      {/* Desktop & Tablet Filter Bar (>= md) */}
      <div className="mb-8 hidden rounded-[16px] border border-[#E3E8F0] bg-white p-4 md:block dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="mb-3 flex flex-wrap items-center gap-1.5 border-b border-[#E3E8F0] pb-3 dark:border-[#1E325C]">
          <button
            type="button"
            onClick={() => setSelectedLab('all')}
            className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-[10px] px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selectedLab === 'all'
                ? 'bg-[#2F6BFF] text-[#FAFBFC]'
                : 'text-[#526077] hover:bg-[#F1F4F9] dark:text-[#94A3B8] dark:hover:bg-[#070D1F]'
            }`}
          >
            {pick('الترتيب العام (الكل)', 'Overall Ranking (All)')}
          </button>
          {LABS_METADATA.map((lab) => (
            <button
              key={lab.id}
              type="button"
              onClick={() => setSelectedLab(lab.id)}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-[10px] px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedLab === lab.id
                  ? 'bg-[#2F6BFF] text-[#FAFBFC]'
                  : 'text-[#526077] hover:bg-[#F1F4F9] dark:text-[#94A3B8] dark:hover:bg-[#070D1F]'
              }`}
            >
              {isEn ? LAB_TITLES_EN[lab.id] : lab.title}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#526077] dark:text-[#94A3B8]" />
            <Input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={pick('ابحث بالاسم أو الجامعة...', 'Search name or university...')}
              className="ps-10 text-start"
            />
          </div>

          <select
            value={selectedUniversity}
            onChange={(e) => setSelectedUniversity(e.target.value)}
            aria-label={pick('تصفية حسب الجامعة', 'Filter by University')}
            className="min-h-[46px] rounded-[10px] border border-[#E3E8F0] bg-[#FAFBFC] px-3.5 text-xs font-medium text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]"
          >
            <option value="all">
              {pick(`جميع الجامعات (${UNIVERSITIES.length})`, `All Universities (${UNIVERSITIES.length})`)}
            </option>
            {UNIVERSITIES.map((uni) => (
              <option key={uni} value={uni}>
                {uni}
              </option>
            ))}
          </select>

          <select
            value={selectedMajor}
            onChange={(e) => setSelectedMajor(e.target.value)}
            aria-label={pick('تصفية حسب التخصص', 'Filter by Major')}
            className="min-h-[46px] rounded-[10px] border border-[#E3E8F0] bg-[#FAFBFC] px-3.5 text-xs font-medium text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]"
          >
            <option value="all">
              {pick(`جميع التخصصات (${MAJORS.length})`, `All Majors (${MAJORS.length})`)}
            </option>
            {MAJORS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Vaul Filter Sheet for Mobile */}
      <BottomSheet
        open={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        title={pick('تصفية المتصدرين', 'Filter Leaderboard')}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-medium text-[#0A1630] dark:text-[#FAFBFC]">
              {pick('المختبر', 'Lab')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedLab('all')}
                className={`min-h-[44px] rounded-[10px] border px-3 text-xs font-medium ${
                  selectedLab === 'all'
                    ? 'border-[#2F6BFF] bg-[#2F6BFF] text-white'
                    : 'border-[#E3E8F0] bg-[#FAFBFC] text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]'
                }`}
              >
                {pick('الكل', 'All')}
              </button>
              {LABS_METADATA.map((lab) => (
                <button
                  key={lab.id}
                  type="button"
                  onClick={() => setSelectedLab(lab.id)}
                  className={`min-h-[44px] rounded-[10px] border px-3 text-xs font-medium ${
                    selectedLab === lab.id
                      ? 'border-[#2F6BFF] bg-[#2F6BFF] text-white'
                      : 'border-[#E3E8F0] bg-[#FAFBFC] text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]'
                  }`}
                >
                  {isEn ? LAB_TITLES_EN[lab.id] : lab.title}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#0A1630] dark:text-[#FAFBFC]">
              {pick('الجامعة', 'University')}
            </label>
            <select
              value={selectedUniversity}
              onChange={(e) => setSelectedUniversity(e.target.value)}
              className="min-h-[46px] w-full rounded-[10px] border border-[#E3E8F0] bg-[#FAFBFC] px-3.5 text-base font-medium text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]"
            >
              <option value="all">{pick('جميع الجامعات', 'All Universities')}</option>
              {UNIVERSITIES.map((uni) => (
                <option key={uni} value={uni}>
                  {uni}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#0A1630] dark:text-[#FAFBFC]">
              {pick('التخصص', 'Major')}
            </label>
            <select
              value={selectedMajor}
              onChange={(e) => setSelectedMajor(e.target.value)}
              className="min-h-[46px] w-full rounded-[10px] border border-[#E3E8F0] bg-[#FAFBFC] px-3.5 text-base font-medium text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]"
            >
              <option value="all">{pick('جميع التخصصات', 'All Majors')}</option>
              {MAJORS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSelectedLab('all');
                setSelectedUniversity('all');
                setSelectedMajor('all');
                setSearchQuery('');
              }}
            >
              {pick('إعادة ضبط', 'Reset')}
            </Button>
            <Button type="button" onClick={() => setFilterSheetOpen(false)}>
              {pick(`عرض (${rankedStudents.length})`, `Show (${rankedStudents.length})`)}
            </Button>
          </div>
        </div>
      </BottomSheet>

      {/* Top 3 Highlight Cards */}
      {topThree.length > 0 && (
        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {topThree.map((student, idx) => (
            <div
              key={student.id}
              className="relative flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#E3E8F0] bg-white p-5 sm:p-6 dark:border-[#1E325C] dark:bg-[#0A1630]"
            >
              <div
                className={`absolute inset-x-0 top-0 ${
                  idx === 0 ? 'h-[3px] bg-[#2F6BFF]' : 'h-[1.5px] bg-[#2F6BFF]/55'
                }`}
              />

              <div>
                <div className="flex items-baseline justify-between border-b border-[#E3E8F0] pb-4 dark:border-[#1E325C]">
                  <span className="font-tabular text-3xl font-normal tracking-tight text-[#2F6BFF] sm:text-4xl">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-tabular text-xs text-[#526077] dark:text-[#94A3B8]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                    {student.streakDays} {pick('يوم متواصل', 'day streak')}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#0A1630] text-sm font-semibold text-[#FAFBFC] dark:bg-[#2F6BFF]">
                    {student.initials}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-[#0A1630] sm:text-lg dark:text-[#FAFBFC]">
                      {student.fullName}
                    </h2>
                    <p className="truncate text-xs text-[#526077] dark:text-[#94A3B8]">
                      {student.major} · {student.university}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E3E8F0] pt-4 dark:border-[#1E325C]">
                <div>
                  <span className="block text-[11px] text-[#526077] dark:text-[#94A3B8]">
                    {selectedLab === 'all'
                      ? pick('إجمالي الخبرة', 'Total XP')
                      : pick('نقاط المختبر', 'Lab XP')}
                  </span>
                  <span className="font-tabular text-lg font-semibold text-[#0A1630] sm:text-xl dark:text-[#FAFBFC]">
                    {student.displayXp.toLocaleString('en-US')} XP
                  </span>
                </div>
                <Link href={`/students/${student.username}`}>
                  <Button variant="outline" size="sm">
                    <span>{pick('البروفايل', 'Portfolio')}</span>
                    <DirectionArrow className="h-3.5 w-3.5 stroke-[1.5]" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Mobile App Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {rankedStudents.map((student, index) => (
          <Link
            key={student.id}
            href={`/students/${student.username}`}
            className="block rounded-[16px] border border-[#E3E8F0] bg-white p-4 transition-transform active:scale-[0.98] dark:border-[#1E325C] dark:bg-[#0A1630]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E3E8F0] pb-3 dark:border-[#1E325C]">
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-tabular shrink-0 text-xl font-normal text-[#2F6BFF]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#E3E8F0] bg-[#F1F4F9] text-xs font-semibold text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]">
                  {student.initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                    {student.fullName}
                  </p>
                  <p className="truncate text-xs text-[#526077] dark:text-[#94A3B8]">
                    {student.major} · {student.university}
                  </p>
                </div>
              </div>
              <span className="font-tabular shrink-0 text-sm font-semibold text-[#2F6BFF]">
                {student.displayXp.toLocaleString('en-US')} XP
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <Badge
                variant={
                  student.skillInfo.level === 'خبير' ||
                  student.skillInfo.level === 'متقدم'
                    ? 'default'
                    : 'secondary'
                }
              >
                {isEn
                  ? SKILL_LEVEL_EN[student.skillInfo.level] || student.skillInfo.level
                  : student.skillInfo.level}{' '}
                · {student.skillInfo.score}%
              </Badge>
              <span className="font-tabular text-[#526077] dark:text-[#94A3B8]">
                {student.earnedBadges.length}/5 {pick('أوسمة', 'badges')} · {student.streakDays}{' '}
                {pick('يوم', 'd')}
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Tablet & Desktop Leaderboard Table (>= md) */}
      <div className="hidden overflow-hidden rounded-[16px] border border-[#E3E8F0] bg-white md:block dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-[#E3E8F0] bg-[#FAFBFC] text-xs font-medium text-[#526077] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#94A3B8]">
              <tr>
                <th className="px-5 py-3.5">{pick('الترتيب', 'Rank')}</th>
                <th className="px-5 py-3.5">{pick('الطالب', 'Student')}</th>
                <th className="px-5 py-3.5">{pick('الجامعة والتخصص', 'University & Major')}</th>
                <th className="px-5 py-3.5">{pick('المستوى', 'Level')}</th>
                <th className="px-5 py-3.5">{pick('الأوسمة', 'Badges')}</th>
                <th className="px-5 py-3.5">{pick('الاستمرارية', 'Streak')}</th>
                <th className="px-5 py-3.5">{pick('الخبرة (XP)', 'Experience (XP)')}</th>
                <th className="px-5 py-3.5 text-end">{pick('الملف المهني', 'Portfolio')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8F0] dark:divide-[#1E325C]">
              {rankedStudents.map((student, index) => (
                <tr
                  key={student.id}
                  className="transition-colors hover:bg-[#F1F4F9]/60 dark:hover:bg-[#070D1F]/60"
                >
                  <td className="px-5 py-4 font-tabular text-base font-normal text-[#526077] dark:text-[#94A3B8]">
                    {String(index + 1).padStart(2, '0')}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E3E8F0] bg-[#F1F4F9] text-xs font-semibold text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]">
                        {student.initials}
                      </div>
                      <div>
                        <Link
                          href={`/students/${student.username}`}
                          className="font-medium text-[#0A1630] hover:text-[#2F6BFF] dark:text-[#FAFBFC]"
                        >
                          {student.fullName}
                        </Link>
                        <span className="block text-xs text-[#526077] dark:text-[#94A3B8]">
                          {student.city}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                      {student.major}
                    </p>
                    <p className="text-xs text-[#526077] dark:text-[#94A3B8]">
                      {student.university}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <Badge
                      variant={
                        student.skillInfo.level === 'خبير' ||
                        student.skillInfo.level === 'متقدم'
                          ? 'default'
                          : 'secondary'
                      }
                    >
                      {isEn
                        ? SKILL_LEVEL_EN[student.skillInfo.level] || student.skillInfo.level
                        : student.skillInfo.level}{' '}
                      · {student.skillInfo.score}%
                    </Badge>
                  </td>

                  <td className="px-5 py-4 font-tabular text-xs text-[#526077] dark:text-[#94A3B8]">
                    {student.earnedBadges.length} / 5
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1.5 font-tabular text-xs text-[#0A1630]/80 dark:text-[#94A3B8]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                      {student.streakDays} {pick('يوم', 'days')}
                    </span>
                  </td>

                  <td className="px-5 py-4 font-tabular text-sm font-semibold text-[#2F6BFF]">
                    {student.displayXp.toLocaleString('en-US')} XP
                  </td>

                  <td className="px-5 py-4 text-end">
                    <Link href={`/students/${student.username}`}>
                      <Button variant="ghost" size="sm" className="text-[#2F6BFF]">
                        <span>{pick('استعراض', 'Inspect')}</span>
                        <DirectionArrow className="h-3.5 w-3.5 stroke-[1.5]" />
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
