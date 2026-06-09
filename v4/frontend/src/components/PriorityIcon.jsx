import { ArrowUp, Minus, ArrowDown } from 'lucide-react';

export default function PriorityIcon({ p }) {
  if (p === 'high')   return <span className="pri-h"><ArrowUp   size={12}/>High</span>;
  if (p === 'medium') return <span className="pri-m"><Minus     size={12}/>Medium</span>;
  if (p === 'low')    return <span className="pri-l"><ArrowDown size={12}/>Low</span>;
  return <span className="t3 tsm">{p}</span>;
}
