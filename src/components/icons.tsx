import type { ReactNode } from 'react';
import {
  ArrowLeftRight,
  Box,
  Boxes,
  Cog,
  FileCode2,
  Gem,
  GitFork,
  ListChecks,
  Plug,
  Radio,
  Scale,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import type { ContextKey } from '../types';
import { OBJECT_KIND_META } from '../types';

export function entityIcon(context: ContextKey, typeKey: string): ReactNode {
  if (context === 'structure') {
    if (typeKey === 'aggregateRoot') return <Boxes size={15} />;
    if (typeKey === 'entity') return <Box size={15} />;
    return <Gem size={15} />;
  }
  if (context === 'behavior') {
    if (typeKey === 'service') return <Cog size={15} />;
    if (typeKey === 'event') return <Radio size={15} />;
    return <Zap size={15} />;
  }
  if (context === 'rule') {
    if (typeKey === 'ruleSet') return <ListChecks size={15} />;
    if (typeKey === 'constraint') return <ShieldAlert size={15} />;
    return <Scale size={15} />;
  }
  if (typeKey === 'contextRelation') return <GitFork size={15} />;
  if (typeKey === 'eventContract') return <FileCode2 size={15} />;
  if (typeKey === 'dataMapping') return <ArrowLeftRight size={15} />;
  return <Plug size={15} />;
}

export function entityAccent(context: ContextKey, typeKey: string) {
  if (context === 'structure')
    return OBJECT_KIND_META[typeKey as keyof typeof OBJECT_KIND_META]?.className ?? 'bg-[#F1F5F9] text-sub border-line';
  if (context === 'behavior')
    return typeKey === 'service'
      ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
      : typeKey === 'event'
        ? 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]'
        : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
  if (context === 'rule')
    return typeKey === 'ruleSet'
      ? 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]'
      : typeKey === 'constraint'
        ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
        : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
  if (typeKey === 'contextRelation') return 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]';
  if (typeKey === 'eventContract') return 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]';
  if (typeKey === 'dataMapping') return 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]';
  return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
}
