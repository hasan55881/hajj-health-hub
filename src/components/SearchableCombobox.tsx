import React, { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ComboboxItem {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableComboboxProps {
  items: ComboboxItem[];
  value: string;
  onChange: (value: string, label?: string) => void;
  placeholder?: string;
  dir?: 'ltr' | 'rtl';
  className?: string;
}

const SearchableCombobox = ({ items, value, onChange, placeholder, dir, className }: SearchableComboboxProps) => {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [displayValue, setDisplayValue] = useState(value);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDisplayValue(value);
  }, [value]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = items.filter(item =>
    item.label.toLowerCase().includes(search.toLowerCase()) ||
    item.value.toLowerCase().includes(search.toLowerCase()) ||
    (item.sublabel && item.sublabel.toLowerCase().includes(search.toLowerCase()))
  ).slice(0, 50);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute top-3 start-2.5 text-muted-foreground" />
        <Input
          value={open ? search : displayValue}
          onChange={e => { setSearch(e.target.value); if (!open) setOpen(true); }}
          onFocus={() => { setOpen(true); setSearch(''); }}
          placeholder={placeholder}
          dir={dir}
          className="ps-8 pe-8 text-sm"
        />
        {displayValue && (
          <button type="button" onClick={() => { onChange(''); setDisplayValue(''); setSearch(''); }} className="absolute top-3 end-2.5 text-muted-foreground hover:text-foreground">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {open && (
        <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-md shadow-lg">
          <ScrollArea className="max-h-60">
            {filtered.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-4">لا توجد نتائج</p>
            ) : (
              filtered.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  className="w-full text-start px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground transition-colors flex flex-col"
                  onClick={() => { onChange(item.value, item.label); setDisplayValue(item.label); setSearch(''); setOpen(false); }}
                >
                  <span className="font-medium">{item.label}</span>
                  {item.sublabel && <span className="text-xs text-muted-foreground">{item.sublabel}</span>}
                </button>
              ))
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  );
};

export default SearchableCombobox;
