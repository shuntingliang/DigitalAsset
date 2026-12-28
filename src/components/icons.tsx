import {
  Blocks,
  Boxes,
  Braces,
  Database,
  FileCode2,
  GitFork,
  KeyRound,
  Layers,
  ListChecks,
  Network,
  Plug,
  ShieldCheck,
  Sigma,
  Workflow,
  Zap,
} from 'lucide-react';
import type { ContextKey } from '../types';

export function itemIcon(context: ContextKey, typeKey: string) {
  if (context === 'structure') {
    if (typeKey === 'context') return <Boxes size={15} />;
    if (typeKey === 'aggregateRoot') return <Layers size={15} />;
    if (typeKey === 'entity') return <Blocks size={15} />;
    return <Braces size={15} />;
  }
  if (context === 'behavior') {
    return typeKey === 'script' ? <FileCode2 size={15} /> : <Workflow size={15} />;
  }
  if (context === 'rule') {
    if (typeKey === 'validation') return <ListChecks size={15} />;
    if (typeKey === 'calculation') return <Sigma size={15} />;
    if (typeKey === 'constraint') return <ShieldCheck size={15} />;
    return <KeyRound size={15} />;
  }
  if (typeKey === 'api') return <Plug size={15} />;
  if (typeKey === 'event') return <Zap size={15} />;
  return <GitFork size={15} />;
}

export function itemAccent(context: ContextKey, typeKey: string) {
  if (context === 'structure') {
    if (typeKey === 'context') return 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA]';
    if (typeKey === 'aggregateRoot') return 'border-brand/25 bg-brand-soft text-brand';
    if (typeKey === 'entity') return 'border-[#DDD6FE] bg-[#F5F3FF] text-[#7C3AED]';
    return 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]';
  }
  if (context === 'behavior') {
    return typeKey === 'script'
      ? 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA]'
      : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]';
  }
  if (context === 'rule') return 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]';
  return 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]';
}

export const contextIcon = (key: ContextKey) => {
  if (key === 'structure') return <Boxes size={15} />;
  if (key === 'behavior') return <Zap size={15} />;
  if (key === 'rule') return <ShieldCheck size={15} />;
  return <GitFork size={15} />;
};

export const nodeIcon = (kind: string) => {
  if (kind === 'start') return <Zap size={13} />;
  if (kind === 'condition') return <ListChecks size={13} />;
  if (kind === 'branch') return <GitFork size={13} />;
  if (kind === 'end') return <Network size={13} />;
  return <Database size={13} />;
};
