'use client';
/* eslint-disable @next/next/no-img-element */

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import {
  FOUNDER_IMAGE_PATH,
  FOUNDER_NAME_AR,
  FOUNDER_NAME_EN,
  FOUNDER_TITLE_AR,
} from '@/lib/founder-profile';

export const FOUNDER_NAME = FOUNDER_NAME_AR;
export { FOUNDER_NAME_EN };
export const FOUNDER_TITLE = FOUNDER_TITLE_AR;
export const FOUNDER_ENGLISH_TITLE = 'Founder — SEFT Lab Voluntary Initiative (seftlab.com)';
export const FOUNDER_LOCAL_IMAGE = FOUNDER_IMAGE_PATH;
export const FOUNDER_REMOTE_IMAGE =
  'https://i.ibb.co/N2pBntzv/722975271-122170246562717412-6612209852802560187-n-4.jpg';

interface FounderPortraitProps {
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export function FounderPortrait({
  className,
  priority = false,
}: FounderPortraitProps) {
  const [src, setSrc] = useState<string>(FOUNDER_LOCAL_IMAGE);

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-[#0A1630]',
        className
      )}
    >
      <img
        src={src}
        alt={`${FOUNDER_NAME} — ${FOUNDER_TITLE}`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className="h-full w-full object-cover object-top"
        onError={() => {
          if (src !== FOUNDER_REMOTE_IMAGE) {
            setSrc(FOUNDER_REMOTE_IMAGE);
          }
        }}
      />
    </div>
  );
}
