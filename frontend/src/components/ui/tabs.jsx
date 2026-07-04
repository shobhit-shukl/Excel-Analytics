import { cn } from '@/lib/utils';

/**
 * Controlled tab bar. Parent owns the active value:
 * <Tabs tabs={[{value, label, icon}]} value={active} onChange={setActive} />
 */
function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cn('inline-flex flex-wrap items-center gap-1 rounded-lg bg-muted p-1', className)} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          role="tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-all',
            value === tab.value
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {tab.icon && <tab.icon className="h-4 w-4" />}
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export { Tabs };
