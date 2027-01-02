import type React from 'react';
import type { Invitation, RsvpEntry, RsvpReply, ThemeTemplate } from '../../types';

export type CoreThemeId =
  | 'sora-minimal'
  | 'sora-cloud'
  | 'sora-jawa'
  | 'dalkom-sage'
  | 'dalkom-terracotta'
  | 'dalkom-jawa'
  | 'kintsugi-obsidian'
  | 'kintsugi-ivory'
  | 'kintsugi-jawa';

export type ThemeTierKey = 'sora' | 'dalkom' | 'kintsugi';

export interface ThemeComponentProps {
  invitation: Invitation;
  theme: ThemeTemplate;
  guestName: string;
  rsvps: RsvpEntry[];
  onSubmitRsvp: (entry: Omit<RsvpEntry, 'id' | 'createdAt'>) => void;
  onReplyRsvp?: (rsvpId: string, reply: Omit<RsvpReply, 'id' | 'createdAt'>) => void;
  embedded?: boolean;
  externalCoverOpen?: boolean;
  onCoverOpenChange?: (open: boolean) => void;
  externalPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  onNavigateHome?: () => void;
  focusSectionId?: string | null;
  focusTrigger?: number;
}
