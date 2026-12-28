import {
  Boxes,
  Box,
  Layers,
  GitBranch,
  Workflow,
  ShieldCheck,
  Radio,
  Plug,
  Route,
  Link2,
  ScrollText,
  Cog,
  Gauge,
  ArrowLeftRight,
  Database,
  Braces,
  Building2,
  ListChecks,
  Split,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { CollabKind, DomainObject, FlowNodeKind } from '../types';

export function objectIcon(type: DomainObject['objectType']): ReactNode {
  if (type === 'value') return <Layers size={14} />;
  if (type === 'enum') return <Braces size={14} />;
  return <Box size={14} />;
}

export function kindIcon(kind: CollabKind): ReactNode {
  switch (kind) {
    case 'service':
      return <Cog size={14} />;
    case 'event':
      return <Radio size={14} />;
    case 'api':
      return <Plug size={14} />;
    default:
      return <Route size={14} />;
  }
}

export function kindAccent(kind: CollabKind): string {
  switch (kind) {
    case 'service':
      return 'bg-[#EEF2FF] text-[#4F46E5] border-[#DDE2FF]';
    case 'event':
      return 'bg-[#FFF7ED] text-[#C2410C] border-[#FDE3BF]';
    case 'api':
      return 'bg-[#ECFDF5] text-[#047857] border-[#CBEFDD]';
    default:
      return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#D7E6FF]';
  }
}

export type TabIcon = 'structure' | 'behavior' | 'rule' | 'collab' | 'version';

export function tabIcon(tab: TabIcon): ReactNode {
  switch (tab) {
    case 'structure':
      return <Boxes size={15} />;
    case 'behavior':
      return <Workflow size={15} />;
    case 'rule':
      return <ShieldCheck size={15} />;
    case 'collab':
      return <Link2 size={15} />;
    default:
      return <ScrollText size={15} />;
  }
}

export function flowNodeIcon(kind: FlowNodeKind): ReactNode {
  switch (kind) {
    case 'start':
      return <Gauge size={13} />;
    case 'call':
      return <ArrowLeftRight size={13} />;
    case 'script':
      return <Database size={13} />;
    case 'decision':
      return <Split size={13} />;
    default:
      return <ListChecks size={13} />;
  }
}

export function contextIcon(): ReactNode {
  return <Building2 size={14} />;
}

export function aggregateIcon(): ReactNode {
  return <GitBranch size={14} />;
}
