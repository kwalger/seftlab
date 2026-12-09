'use client';

import React, { useEffect, useId, useState } from 'react';
import { usePathname } from 'next/navigation';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { GraduationCap } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { UNIVERSITIES, MAJORS } from '@/data/mock-data';
import { useAppStore } from '@/store/use-app-store';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

const SKIP_KEY = 'seft-profile-step-skipped';
const HIDDEN_ON = ['/login', '/register', '/admin', '/teacher', '/company', '/unauthorized'];

/**
 * One quick step after the first sign-in (Google or email): the student
 * confirms name, university and major. `profileCompletedAt` marks the profile
 * as confirmed by the student, which is what the university ranking and the
 * initiative's statistics rely on (sign-in alone fills a default university).
 */
export function ProfileCompletionGate() {
  const pathname = usePathname() || '/';
  const updateStudentProfile = useAppStore((s) => s.updateStudentProfile);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uniListId = useId();
  const majorListId = useId();

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setOpen(false);
    });
  }, []);

  useEffect(() => {
    if (!user || !db) return;
    if (HIDDEN_ON.some((p) => pathname.startsWith(p))) return;
    if (typeof window !== 'undefined' && sessionStorage.getItem(SKIP_KEY) === user.uid) return;
    let alive = true;
    getDoc(doc(db, 'users', user.uid))
      .then((snap) => {
        if (!alive) return;
        const d = (snap.exists() ? snap.data() : {}) as Record<string, unknown>;
        const role = typeof d.role === 'string' ? d.role.toLowerCase() : 'student';
        if (role !== 'student' || d.profileCompletedAt) return;
        const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
        setName(str(d.fullName) || str(d.displayName) || str(d.name) || user.displayName || '');
        setUniversity(str(d.university) || str(d.organizationOrUniversity));
        setMajor(str(d.major));
        setOpen(true);
      })
      .catch(() => {
        // offline or rules: try again on the next page view
      });
    return () => {
      alive = false;
    };
  }, [user, pathname]);

  const skip = () => {
    if (user) sessionStorage.setItem(SKIP_KEY, user.uid);
    setOpen(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !db) return;
    const n = name.trim();
    const u = university.trim();
    const m = major.trim();
    if (n.length < 3 || u.length < 3 || m.length < 2) {
      setError('عبّي الاسم والجامعة والتخصص.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const now = new Date().toISOString();
      await setDoc(
        doc(db, 'users', user.uid),
        {
          fullName: n,
          name: n,
          displayName: n,
          university: u,
          organizationOrUniversity: u,
          major: m,
          profileCompletedAt: now,
          updatedAt: now,
        },
        { merge: true }
      );
      updateStudentProfile({ fullName: n, university: u, major: m });
      setOpen(false);
    } catch {
      setError('ما قدرنا نحفظ هلّق. جرّب كمان مرة.');
    } finally {
      setSaving(false);
    }
  };

  const field =
    'h-12 w-full rounded-[12px] border border-[#E2E8F0] bg-white px-3.5 text-base text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white';

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : skip())}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogTitle className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-[#2F6BFF]" aria-hidden="true" />
          خطوة وحدة وبتخلص
        </DialogTitle>
        <DialogDescription>
          اسمك وجامعتك وتخصصك بيظهروا على بطاقات إنجازك، وكل مختبر بتخلّصه بيرفع ترتيبك بقائمة المتصدرين.
        </DialogDescription>
        <form onSubmit={save} className="mt-4 space-y-3">
          <label className="block text-sm font-semibold text-[#0A1630] dark:text-white">
            الاسم الكامل
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={`${field} mt-1.5`} />
          </label>
          <label className="block text-sm font-semibold text-[#0A1630] dark:text-white">
            الجامعة
            <input
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              list={uniListId}
              placeholder="اختر أو اكتب اسم جامعتك"
              className={`${field} mt-1.5`}
            />
            <datalist id={uniListId}>
              {UNIVERSITIES.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </label>
          <label className="block text-sm font-semibold text-[#0A1630] dark:text-white">
            التخصص
            <input
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              list={majorListId}
              placeholder="مثلاً: المحاسبة"
              className={`${field} mt-1.5`}
            />
            <datalist id={majorListId}>
              {MAJORS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </label>
          {error && (
            <p role="alert" className="text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[50px] w-full items-center justify-center rounded-full bg-[#2F6BFF] px-6 text-base font-bold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {saving ? 'جاري الحفظ…' : 'حفظ والمتابعة'}
          </button>
          <button
            type="button"
            onClick={skip}
            className="w-full text-center text-xs font-semibold text-[#64748B] hover:text-[#2F6BFF]"
          >
            لاحقاً
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
